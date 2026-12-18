import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { mkdtemp, rm, writeFile, readFile, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseBlueprint } from '@myaiworld/game-core'
import { originals } from '../src/accounts/originals.js'
import { publicCache } from '../src/public/cache.js'

test('private drafts survive public eviction, are encrypted and isolated across accounts and chains', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'world-node-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const owner = { network: 'vara', genesis: 'devnet', address: 'alice' } as const
  const key = randomBytes(32)
  const plan = parseBlueprint('{"format":"tiers/1","parts":[["core:oak",0,0,0,50,100,40,50]]}')
  const store = originals(root, 'dev', owner, key)
  await store.save('house', plan)
  const [scope] = await readdir(join(root, 'accounts'))
  const dir = join(root, 'accounts', scope!)
  const [name] = await readdir(dir)
  assert.equal((await readFile(join(dir, name!))).includes('core:oak'), false)
  await assert.rejects(store.save('../public', plan))
  await assert.rejects(originals(root, 'dev', { ...owner, address: 'bob' }, key).load('house'), {
    code: 'ENOENT',
  })
  await assert.rejects(originals(root, 'dev', { ...owner, genesis: 'other' }, key).load('house'), {
    code: 'ENOENT',
  })
  await assert.rejects(originals(root, 'dev', owner, randomBytes(32)).load('house'))
  const cache = publicCache(root)
  const text = JSON.stringify(plan)
  const hash = createHash('sha256').update(text).digest('hex')
  await assert.rejects(cache.get(hash), { code: 'ENOENT' })
  await assert.rejects(cache.put(hash, text + ' '), /Digest/)
  await cache.put(hash, text)
  assert.deepEqual(await cache.get(hash), plan)
  await writeFile(join(root, 'public', 'blueprints', hash), 'damaged')
  await assert.rejects(cache.get(hash), /Digest/)
  await cache.evict(hash)
  assert.deepEqual(await originals(root, 'dev', owner, key).load('house'), plan)
})
