// Single-process simulation. The map stands in for finalized chain state.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

const digest = (data) => createHash('sha256').update(data).digest('hex')
const chain = new Map()
function node(x, z, radius) {
  return { x, z, radius, online: true, own: new Map(), neighbors: new Map(), transient: new Map() }
}
function publish(owner, code) {
  const key = [owner.x, owner.z].join(',')
  const hash = digest(code)
  owner.own.set(hash, code)
  chain.set(key, { version: (chain.get(key)?.version ?? 0) + 1, hash })
}
function read(reader, x, z, peers) {
  const head = chain.get([x, z].join(','))
  if (!head) return 'unknown'
  const near = Math.max(Math.abs(x - reader.x), Math.abs(z - reader.z)) <= reader.radius
  for (const peer of [reader, ...peers]) {
    if (!peer.online) continue
    const code =
      peer.own.get(head.hash) ?? peer.neighbors.get(head.hash) ?? peer.transient.get(head.hash)
    if (code === undefined || digest(code) !== head.hash) continue
    if (!reader.own.has(head.hash))
      (near ? reader.neighbors : reader.transient).set(head.hash, code)
    return code
  }
  return 'unavailable'
}
const owner = node(0, 0, 1),
  neighbor = node(1, 1, 1),
  visitor = node(9, 9, 1)
publish(owner, 'fountain-v1')
assert.equal(read(neighbor, 0, 0, [owner]), 'fountain-v1')
owner.online = false
assert.equal(read(visitor, 0, 0, [owner, neighbor]), 'fountain-v1')
assert.equal(visitor.neighbors.size, 0)
assert.equal(visitor.transient.size, 1)
owner.online = true
publish(owner, 'fountain-v2')
const bad = node(2, 0, 2)
bad.neighbors.set(chain.get('0,0').hash, 'tampered')
assert.equal(read(visitor, 0, 0, [bad, neighbor]), 'unavailable')
assert.equal(read(neighbor, 0, 0, [bad, owner]), 'fountain-v2')
owner.online = false
assert.equal(read(visitor, 0, 0, [bad, neighbor]), 'fountain-v2')
assert.equal(read(visitor, 3, 4, [neighbor]), 'unknown')
console.log('OK: offline owner, radius, stale cache, tampering, recovery, unknown plot')
