import { N, explored, elevation, type, hash } from './world.js'
const canvas = document.querySelector('#model'),
  ctx = canvas.getContext('2d')
const colors = ['#228db7', '#49ced4', '#f8dc91', '#a6d966', '#63b77a', '#99ae90', '#e2f5ff']
let angle = 0.56,
  tiles = []
const cache = new Map()
export function clear() {
  cache.clear()
}
export function build(i) {
  if (!cache.has(i)) {
    const area = []
    for (let z = -4; z <= 4; z++)
      for (let x = -4; x <= 4; x++) {
        const k = i + z * N + x
        if (x * x + z * z > 20 || !explored[k]) continue
        const h = elevation[k],
          t = type(h)
        area.push({ x, z, k, t, y: t < 2 ? 0 : 0.12 + Math.round((h - 0.39) * 14) * 0.24 })
      }
    if (cache.size >= 24) cache.delete(cache.keys().next().value)
    cache.set(i, area)
  }
  tiles = cache.get(i)
  draw()
  return tiles.length
}
// Orthographic projection of local solid columns, with back faces culled.
function draw() {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const depth = (x, z) => x * s + z * c
  const span = Math.max(...tiles.map(({ x, z }) => Math.hypot(x, z)))
  const unit = 300 / (span + 1.15)
  const project = ([x, y, z]) => [
    (x * c - z * s) * unit + 360,
    (depth(x, z) * 0.51 - y * 0.86) * unit + 269,
  ]
  const polygon = (points, color) => {
    ctx.beginPath()
    points.forEach((p, i) => (i ? ctx.lineTo(...project(p)) : ctx.moveTo(...project(p))))
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
  }
  ctx.clearRect(0, 0, 720, 510)
  const ring = (x, y, z, r) => [
    [x - r, y, z - r],
    [x + r, y, z - r],
    [x + r, y, z + r],
    [x - r, y, z + r],
  ]
  const cone = (x, y, z, r, h, a, b) => {
    const base = ring(x, y, z, r)
    for (const j of [c > 0 ? 2 : 0, s > 0 ? 1 : 3])
      polygon([base[j], base[(j + 1) % 4], [x, y + h, z]], j % 2 ? a : b)
  }
  for (const { x, z, y, k, t } of [...tiles].sort((a, b) => depth(a.x, a.z) - depth(b.x, b.z))) {
    const top = ring(x, y, z, 0.502)
    for (const j of [c > 0 ? 2 : 0, s > 0 ? 1 : 3]) {
      const next = (j + 1) % 4
      for (const [lift, palette] of [
        [-1.05, ['#234056', '#152c43']],
        [-0.72, ['#926452', '#664a47']],
        [y - 0.14, ['#638453', '#456950']],
      ]) {
        const bottom = ring(x, lift, z, 0.502)
        polygon(
          [top[j], top[next], bottom[next], bottom[j]],
          t < 2 ? (j % 2 ? '#105481' : '#197999') : palette[j % 2],
        )
      }
    }
    polygon(top, colors[t])
    polygon([top[0], top[1], top[2]], hash(k, 3) > 0.5 ? '#ffffff15' : '#10334812')
    if (t === 4 || (t === 3 && hash(k, 4) > 0.65)) {
      const u = 0.6 + hash(k, 1) * 0.51
      polygon(
        [
          [x - 0.24, y, z],
          [x + 0.19, y, z - 0.2],
          [x + 0.42, y, z + 0.28],
        ],
        '#103b4660',
      )
      cone(x, y, z, 0.31, u * 0.74, '#135349', '#227354')
      cone(x, y + u * 0.29, z, 0.235, u * 0.64, '#238361', '#50a662')
    } else if (t >= 5) {
      cone(x, y, z, 0.47, 0.85, '#667c88', '#a8b4b2')
      cone(x, y + 0.45, z, 0.23, 0.41, '#cde6ef', '#fff')
    } else if (t < 2)
      polygon(
        ring(x, y + 0.01, z, 0.14).map(([a, b, d]) => [a, b, z + (d - z) * 0.14]),
        '#d7ffff9c',
      )
    if (!x && !z) {
      polygon(ring(x, y + 0.01, z, 0.49), '#ffc75866')
      ctx.strokeStyle = '#ffe898'
      ctx.lineWidth = 4
      ctx.stroke()
      const start = project([0, y, 0]),
        end = project([0, y + 1.75, 0])
      ctx.beginPath()
      ctx.moveTo(...start)
      ctx.lineTo(...end)
      ctx.strokeStyle = '#ffefc6'
      ctx.stroke()
      ctx.fillStyle = '#ff6844'
      ctx.beginPath()
      ctx.moveTo(...end)
      ctx.lineTo(end[0] + unit * 0.72, end[1] + unit * 0.2)
      ctx.lineTo(end[0], end[1] + unit * 0.46)
      ctx.fill()
    }
  }
}
let last
canvas.onpointerdown = (e) => {
  last = e.clientX
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) {
    angle += (e.clientX - last) * 0.014
    last = e.clientX
    draw()
  }
}
