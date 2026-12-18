import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from '../src/server.js'
import type { World } from '@myaiworld/protocol'
import { frontierOf } from '@myaiworld/game-core'
test('chain failure is isolated and cached; map contains the shared frontier', async (t) => {
  let calls = 0
  const app = await createServer({
    reader: {
      network: 'vara',
      async status() {
        calls++
        throw Error('do not leak this endpoint')
      },
    },
  })
  t.after(() => app.close())
  for (let i = 0; i < 2; i++) {
    const res = await app.inject('/api/networks/vara')
    assert.equal(res.statusCode, 503)
    assert.deepEqual(res.json(), { error: 'NETWORK_UNAVAILABLE' })
  }
  assert.equal(calls, 1)
  assert.equal((await app.inject('/api/networks/bsc')).statusCode, 404)
  assert.equal((await app.inject('/api/health')).statusCode, 200)
  const world = (await app.inject('/api/world')).json<World>()
  assert.equal(world.mode, 'preview')
  assert.deepEqual(world.frontier, frontierOf(world.explored))
  const solara = (await app.inject('/api/world?country=solara')).json<World>()
  assert.equal(solara.country.token, 'SOLA')
  assert.notDeepEqual(world.explored, solara.explored)
  assert.deepEqual(solara.frontier, frontierOf(solara.explored))
  assert.equal((await app.inject('/api/world?country=unknown')).statusCode, 404)
})
test('WS broadcasts the number of sessions on join and leave', { timeout: 5000 }, async (t) => {
  const app = await createServer()
  const address = await app.listen({ host: '127.0.0.1', port: 0 })
  const url = address.replace('http:', 'ws:') + '/ws'
  function next(socket: WebSocket) {
    return new Promise<number>((resolve, reject) => {
      socket.addEventListener('message', (e) => resolve(JSON.parse(e.data).sessions), {
        once: true,
      })
      socket.addEventListener('error', reject, { once: true })
    })
  }
  const one = new WebSocket(url)
  t.after(() => {
    one.close()
    return app.close()
  })
  assert.equal(await next(one), 1)
  const joined = next(one)
  const two = new WebSocket(url)
  const counts = await Promise.all([joined, next(two)])
  const left = next(one)
  two.close()
  assert.deepEqual(counts, [2, 2])
  assert.equal(await left, 1)
})

test('sandbox shows the selected network and currency even before RPC responds', async (t) => {
  const previous = process.env.VARA_NETWORK
  t.after(() => {
    if (previous === undefined) delete process.env.VARA_NETWORK
    else process.env.VARA_NETWORK = previous
  })
  for (const network of ['dev', 'test', 'main']) {
    process.env.VARA_NETWORK = network
    const app = await createServer()
    t.after(() => app.close())
    const snapshot = (await app.inject('/api/world')).json<World>()
    assert.equal(snapshot.environment, network)
    assert.equal(snapshot.fees.symbol, network === 'main' ? 'VARA' : 'TVARA')
    assert.equal(snapshot.mode, 'preview')
  }
})
