import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { loginMessage, type LoginChallenge, type PlayerSession } from '@myaiworld/protocol'
import { createServer } from '../src/server.js'
import { activeNetwork } from '../src/network.js'

test('a sign-in binds the wallet, site, browser and network and can only be used once', async (t) => {
  let clock = Date.now()
  const directory = await mkdtemp(join(tmpdir(), 'myaiworld-auth-'))
  const network = activeNetwork()
  // Deterministic test double. Real wallet proof formats are tested by the chain workspace.
  network.identity.verify = async (a, m, s) => s === a + '|' + m
  const options = { network, directory, now: () => clock }
  let app = await createServer(options)
  t.after(async () => {
    await app.close()
    await rm(directory, { recursive: true, force: true })
  })
  const headers = { host: '127.0.0.1:5173', origin: 'http://127.0.0.1:5173' }
  const address = '0x' + '11'.repeat(32)
  const post = (path: string, payload: object, cookies: Record<string, string> = {}) =>
    app.inject({ method: 'POST', url: '/api/auth/' + path, headers, payload, cookies })
  const session = async (value: string) =>
    (
      await app.inject({ url: '/api/auth/session', headers, cookies: { maiw_session: value } })
    ).json().player
  async function issue(account = address) {
    const res = await post('challenge', { address: account })
    assert.equal(res.statusCode, 200)
    const challenge = res.json<LoginChallenge>()
    const { nonce } = challenge
    const message = loginMessage(
      challenge,
      headers.origin,
      network.identity.network,
      network.identity.genesis,
      account,
    )
    assert.ok(message.includes(headers.origin) && message.includes(network.identity.genesis))
    const cookies = { maiw_login: res.cookies[0]!.value }
    const signature = network.identity.normalize(account) + '|' + message
    return { payload: { nonce, signature }, cookies }
  }
  assert.equal((await post('challenge', { address: 'bad' })).statusCode, 400)
  assert.equal(
    (
      await app.inject({
        method: 'POST',
        url: '/api/auth/challenge',
        headers: { ...headers, origin: 'https://another.example' },
        payload: { address },
      })
    ).statusCode,
    403,
  )
  const expired = await issue()
  clock += 301000
  assert.equal((await post('login', expired.payload, expired.cookies)).statusCode, 401)
  const bad = await issue()
  assert.equal(
    (await post('login', { ...bad.payload, signature: 'bad' }, bad.cookies)).statusCode,
    401,
  )
  const valid = await issue()
  assert.equal((await post('login', valid.payload)).statusCode, 401)
  const [first, repeat] = await Promise.all([
    post('login', valid.payload, valid.cookies),
    post('login', valid.payload, valid.cookies),
  ])
  assert.deepEqual([first.statusCode, repeat.statusCode].sort(), [200, 401])
  const login = first.statusCode === 200 ? first : repeat
  const cookie = login.cookies.find((c) => c.name === 'maiw_session')!
  assert.ok(cookie.httpOnly)
  assert.equal(cookie.sameSite, 'Strict')
  const player = login.json<PlayerSession>()
  assert.match(player.worldId, /^\d{8}$/)
  assert.deepEqual(await session(cookie.value), player)
  await app.close()
  app = await createServer(options)
  assert.deepEqual(await session(cookie.value), player)
  const original = network.identity.genesis
  network.identity = { ...network.identity, genesis: 'other-chain' }
  await app.close()
  app = await createServer(options)
  assert.equal(await session(cookie.value), null)
  network.identity = { ...network.identity, genesis: original }
  await app.close()
  app = await createServer(options)
  const again = await issue(player.address)
  const second = await post('login', again.payload, {
    ...again.cookies,
    maiw_session: cookie.value,
  })
  assert.equal(second.json().worldId, player.worldId)
  assert.equal(await session(cookie.value), null)
  const token = second.cookies.find((c) => c.name === 'maiw_session')!.value
  assert.equal((await post('logout', {}, { maiw_session: token })).statusCode, 204)
  assert.equal(await session(token), null)
  const other = await issue('0x' + '22'.repeat(32))
  const another = await post('login', other.payload, other.cookies)
  assert.notEqual(another.json().worldId, player.worldId)
  clock += 86400001
  assert.equal(await session(another.cookies.find((c) => c.name === 'maiw_session')!.value), null)
})
