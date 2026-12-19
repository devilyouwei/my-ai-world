// Finite scratch space for the browser experiment only. Never allocate the chain's cap.
export const N = 1024,
  origin = N / 2,
  genesis = 256 ** 2,
  limit = genesis * 2
export const id = (x, y) => x + origin + (y + origin) * N,
  X = (i) => (i % N) - origin,
  Y = (i) => (i >> 10) - origin
export const centers = Array.from({ length: 12 }, (_, i) =>
  id(
    -96 + 64 * (i % 4) + Math.round(5 * Math.sin(8 * i)),
    -85 + 85 * Math.floor(i / 4) + Math.round(5 * Math.cos(i * 3)),
  ),
)
const corners = [1, -1, N, -N]
export const inside = (i) => Math.max(Math.abs(X(i) + 0.5), Math.abs(Y(i) + 0.5)) < 128
export const explored = new Uint8Array(N * N),
  elevation = new Float32Array(N * N),
  frontier = new Set()
const candidates = [],
  positions = new Int32Array(N * N),
  rank = new Float32Array(N * N)
export let total = 0
let seed
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
export function hash(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const mix = (a, b, t) => a + (b - a) * t * t * (3 - 2 * t)
export function noise(x, y, w) {
  x = x / w + 409
  y = y / w + 291
  const a = Math.floor(x),
    b = Math.floor(y)
  return mix(
    mix(hash(a, b), hash(a + 1, b), x - a),
    mix(hash(a, b + 1), hash(a + 1, b + 1), x - a),
    y - b,
  )
}
export function height(x, y) {
  return (
    0.54 * noise(x, y, 47) + 0.24 * noise(x, y, 17) + 0.15 * noise(x, y, 7) + 0.07 * noise(x, y, 3)
  )
}
function enqueue(i) {
  if (
    explored[i] ||
    frontier.has(i) ||
    (total < genesis && !inside(i)) ||
    Math.max(Math.abs(X(i)), Math.abs(Y(i))) >= origin - 1
  )
    return
  positions[i] = candidates.length
  candidates.push(i)
  frontier.add(i)
  const x = X(i),
    y = Y(i)
  rank[i] = Math.hypot(x * 0.83, y) + noise(x, y, 58) * 86 + noise(x, y, 15) * 20
}
function add(i) {
  if (frontier.delete(i)) {
    const end = candidates.pop()
    if (end !== i) {
      candidates[positions[i]] = end
      positions[end] = positions[i]
    }
  }
  explored[i] = 1
  total++
  const x = X(i),
    y = Y(i)
  elevation[i] = height(x, y)
  if (total === genesis) {
    for (let j = -128; j < 128; j++)
      for (const k of [id(j, -129), id(j, 128), id(-129, j), id(128, j)]) enqueue(k)
  } else if (total === limit) {
    frontier.clear()
    candidates.length = 0
  } else for (const d of corners) enqueue(i + d)
}
export function reset() {
  seed = 132
  total = 0
  frontier.clear()
  candidates.length = 0
  explored.fill(0)
  elevation.fill(0)
  for (const c of centers)
    for (let y = -1; y <= 1; y++)
      for (let x = -1; x <= 1; x++) {
        const k = c + x + y * N
        add(k)
        elevation[k] = 0.47 + 0.13 * hash(x + c, y)
      }
}
export function grow(amount, visit) {
  const pick = () => candidates[Math.floor(random() * candidates.length)]
  while (amount-- > 0 && total < limit) {
    let k = pick()
    if (total >= genesis)
      for (let t = 0; t < 6; t++) {
        const j = pick()
        if (rank[j] < rank[k]) k = j
      }
    add(k)
    visit(k)
  }
}
// Accelerate many adjacent moves towards the selected point. Each added cell touches the last frontier.
export function steer(goal, amount, visit) {
  if (total === limit || explored[goal] || (total < genesis && !inside(goal))) return
  let start,
    dist = Infinity
  for (const i of frontier) {
    const d = (X(i) - X(goal)) ** 2 + (Y(i) - Y(goal)) ** 2
    if (d < dist) {
      start = i
      dist = d
    }
  }
  const q = [start],
    seen = new Set(q)
  for (let j = 0; j < q.length && amount > 0 && total < limit; j++) {
    const k = q[j]
    if (frontier.has(k)) {
      add(k)
      visit(k)
      amount--
    }
    for (const d of corners)
      if (frontier.has(k + d) && !seen.has(k + d)) {
        seen.add(k + d)
        q.push(k + d)
      }
  }
}
export const names = ['深海', '浅湾', '沙洲', '草原', '森林', '高地', '雪峰']
export const type = (h) =>
  h < 0.32 ? 0 : h < 0.389 ? 1 : h < 0.41 ? 2 : h < 0.5 ? 3 : h < 0.606 ? 4 : h < 0.684 ? 5 : 6
