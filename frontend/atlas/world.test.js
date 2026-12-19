import test from 'node:test'
import assert from 'node:assert/strict'
import {
  reset,
  grow,
  steer,
  total,
  genesis,
  limit,
  frontier,
  explored,
  inside,
  N,
  id,
} from './world.js'
test('108 initial plots, contiguous frontier, full genesis gate, hard cap', () => {
  reset()
  assert.equal(total, 108)
  assert.equal(frontier.size, 144)
  const verify = (i) => {
    assert.ok([1, -1, N, -N].some((d) => explored[i + d]))
    if (total <= genesis) assert.ok(inside(i))
  }
  steer(id(150, 0), 1000, verify)
  assert.equal(total, 108)
  grow(genesis - total, verify)
  assert.equal(frontier.size, 1024)
  steer(id(175, 0), 2048, verify)
  assert.equal(total, genesis + 2048)
  assert.equal(explored[id(132, 0)], 1)
  assert.equal(explored[id(-132, 0)], 0)
  grow(limit, verify)
  assert.equal(total, limit)
  assert.equal(frontier.size, 0)
  assert.equal(
    explored.reduce((a, b) => a + b),
    limit,
  )
})
