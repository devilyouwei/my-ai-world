// Offline sizing and recovery experiment. This is not the Vara wire format.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
const box = (x, y, z, width, height, depth, material) => [
  0,
  x,
  y,
  z,
  width,
  height,
  depth,
  material,
]
const place = (id, x, y, z) => [id, x, y, z, 0, 0, 0, 0]

// v1: version, module count, then one byte count per module and 14 bytes per instruction.
// Modules are 1-based, references only point backwards. Last module is the root.
function encode(modules) {
  assert(modules.length > 0 && modules.length <= 255)
  const bytes = Buffer.alloc(2 + modules.length + modules.flat().length * 14)
  let cursor = 0
  bytes[cursor++] = 1
  bytes[cursor++] = modules.length
  for (const rows of modules) {
    assert(rows.length > 0 && rows.length <= 255)
    bytes[cursor++] = rows.length
    for (const row of rows) {
      assert(row.length === 8 && row.every(Number.isInteger))
      bytes.writeUInt8(row[0], cursor++)
      for (const value of row.slice(1, 7)) cursor = bytes.writeUInt16LE(value, cursor)
      bytes.writeUInt8(row[7], cursor++)
    }
  }
  return bytes
}

function recover(bytes, expected) {
  assert(bytes.length <= 16384 && digest(bytes) === expected, 'integrity')
  assert(bytes[0] === 1 && bytes[1] > 0, 'header')
  let cursor = 2
  const modules = [[]]
  for (let id = 1; id <= bytes[1]; id++) {
    const count = bytes.readUInt8(cursor++)
    assert(count > 0)
    const rows = []
    for (let i = 0; i < count; i++) {
      const ref = bytes.readUInt8(cursor++)
      const fields = Array.from({ length: 6 }, () => {
        const value = bytes.readUInt16LE(cursor)
        cursor += 2
        return value
      })
      const material = bytes.readUInt8(cursor++)
      assert(ref < id, 'forward reference')
      assert(
        ref
          ? fields.slice(3).every((v) => v === 0) && material === 0
          : fields.slice(3).every((v) => v > 0) && [1, 2, 3].includes(material),
      )
      rows.push([ref, ...fields, material])
    }
    modules.push(rows)
  }
  assert.equal(cursor, bytes.length)
  const parts = []
  let visits = 0
  function expand(id, x, y, z, depth) {
    assert(depth <= 8, 'depth')
    for (const [ref, dx, dy, dz, w, h, d, mat] of modules[id]) {
      assert(++visits <= 4096, 'budget')
      if (ref) expand(ref, x + dx, y + dy, z + dz, depth + 1)
      else parts.push(box(x + dx, y + dy, z + dz, w, h, d, mat))
    }
  }
  expand(bytes[1], 0, 0, 0, 1)
  return parts
}

// Millimetres. Stone shell with a south doorway, two identical oak tables.
const table = [
  box(0, 710, 0, 1200, 40, 700, 2),
  ...[50, 1090].flatMap((x) => [50, 590].map((z) => box(x, 0, z, 60, 710, 60, 2))),
]
const room = [
  box(0, 0, 0, 6000, 150, 5000, 1),
  box(0, 150, 0, 6000, 3000, 150, 1),
  box(0, 150, 150, 150, 3000, 4700, 1),
  box(5850, 150, 150, 150, 3000, 4700, 1),
  box(0, 150, 4850, 2400, 3000, 150, 1),
  box(3600, 150, 4850, 2400, 3000, 150, 1),
  box(2400, 2350, 4850, 1200, 800, 150, 1),
  box(0, 3150, 0, 6000, 150, 5000, 3),
  place(1, 600, 150, 900),
  place(1, 4000, 150, 900),
]
const bytes = encode([table, room])
const hash = digest(bytes)
const parts = recover(bytes, hash)
assert.equal(parts.length, 18)
assert.deepEqual(parts[13], box(4000, 860, 900, 1200, 40, 700, 2))
const modified = Buffer.from(bytes)
modified[5] ^= 1
assert.throws(() => recover(modified, hash), /integrity/)
function reject(modules, reason) {
  const data = encode(modules)
  assert.throws(() => recover(data, digest(data)), reason)
}
reject([[place(1, 0, 0, 0)]], /forward reference/)
reject([table, Array(100).fill(place(1, 0, 0, 0)), Array(10).fill(place(2, 0, 0, 0))], /budget/)
console.log({ bytes: bytes.length, expandedBoxes: parts.length, sha256: hash })
