import {
  N,
  origin,
  id,
  X,
  Y,
  genesis,
  limit,
  centers,
  explored,
  elevation,
  frontier,
  total,
  reset,
  grow,
  steer,
  noise,
  hash,
  type,
  names,
  inside,
} from './world.js'
import { build, clear } from './relief.js'
const $ = (s) => document.querySelector(s),
  map = $('#map'),
  g = map.getContext('2d'),
  detail = $('#detail')
function surface(n) {
  const a = document.createElement('canvas')
  a.width = a.height = n
  return a.getContext('2d')
}
const fog = surface(N),
  land = surface(N * 2)
const clouds = fog.createImageData(N, N)
const charts = surface(N),
  ink = charts.createImageData(N, N)
for (let i = 0; i < N * N; i++) {
  const x = X(i),
    y = Y(i),
    d = Math.max(Math.abs(x), Math.abs(y))
  const n =
    noise(x, y, 81) * 0.36 +
    noise(x, y, 32) * 0.26 +
    noise(x, y, 13) * 0.18 +
    noise(x, y, 5) * 0.12 +
    hash(x, y) * 0.08
  const r = Math.min(1, Math.max(0, (160 - d + 110 * (n - 0.5)) / 47))
  const a = n * n * (1.1 - r * 0.75),
    j = i * 4
  // Feather cartography into the same noise field as the cloud bank.
  if (d < 159) {
    const fade = Math.min(1, Math.max(0, (143 + 100 * (n - 0.5) - d) / 42))
    const line = x % 16 === 0 || y % 16 === 0
    const contour = ((noise(x, y, 45) + 0.23 * noise(x, y, 11)) * 17) % 1
    ink.data[j] = 103
    ink.data[j + 1] = 211
    ink.data[j + 2] = 213
    ink.data[j + 3] = fade * (line ? 26 : contour < 0.076 ? 19 : 6)
  }
  clouds.data[j] = 6 + 100 * a
  clouds.data[j + 1] = 20 + 10 * r + 145 * a
  clouds.data[j + 2] = 37 + 9 * r + 165 * a
  clouds.data[j + 3] = 255
}
fog.putImageData(clouds, 0, 0)
charts.putImageData(ink, 0, 0)
const tones = [
  [18, 87, 135],
  [35, 180, 187],
  [247, 220, 147],
  [153, 198, 99],
  [53, 145, 102],
  [144, 152, 118],
  [212, 231, 237],
]
let extent = 260
function paint(k) {
  extent = Math.max(extent, Math.abs(X(k)) + 12, Math.abs(Y(k)) + 12)
  const x = X(k),
    y = Y(k),
    h = elevation[k],
    t = type(h),
    base = tones[t]
  const neighbor = elevation[k - 1] || h,
    north = elevation[k - N] || h
  const shade = Math.max(
    0.56,
    Math.min(1.35, 0.97 + (2 * h - neighbor - north) * 3.3 + hash(x, y) * 0.13),
  )
  land.fillStyle = 'rgb(' + base.map((v) => Math.floor(v * shade)).join(',') + ')'
  land.fillRect((x + origin) * 2, (y + origin) * 2, 2, 2)
  if (t === 4 || t === 6 || t === 1) {
    land.fillStyle = t === 4 ? '#00383150' : '#f3ffff48'
    land.fillRect((x + origin) * 2 + (k % 2), (y + origin) * 2, 1, 1)
  }
}
let W,
  H,
  zoom = 1,
  minZoom,
  px = 0,
  py = 0,
  chosen,
  hover,
  playing = false,
  dirty = true,
  motion,
  frame = 0
const steps = [108, 38000, 107000, limit],
  reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
function resize() {
  W = innerWidth
  H = innerHeight
  const d = Math.min(devicePixelRatio, 2)
  map.width = W * d
  map.height = H * d
  g.setTransform(d, 0, 0, d, 0, 0)
  minZoom = Math.min(W, H) / 820
  fit()
}
function fit() {
  zoom = Math.min(W / (total > genesis ? 570 : 330), H / (total > genesis ? 515 : 355))
  px = py = 0
  dirty = true
}
function close() {
  chosen = undefined
  detail.hidden = true
  dirty = true
}
function stats() {
  $('#count').textContent = total.toLocaleString('en-US')
  $('#ratio').textContent = ((100 * total) / limit).toFixed(2) + '%  /  131,072'
  $('#progress').style.width = (total / limit) * 100 + '%'
  document
    .querySelectorAll('[data-step]')
    .forEach((b, i) =>
      b.classList.toggle('active', total >= steps[i] && total < (steps[i + 1] || Infinity)),
    )
  $('#tip').textContent =
    total === limit
      ? '已达到模拟上限 · 点击地块查看局部地形'
      : total < genesis
        ? '点亮区看地形 · 点创世区内暗格模拟开拓'
        : '点击迷雾选择开拓方向 · 点击地形查看 3D'
  dirty = true
}
function pause() {
  playing = false
  $('#play').textContent = '▶'
}
function stage(i) {
  pause()
  close()
  clear()
  reset()
  extent = 260
  land.clearRect(0, 0, N * 2, N * 2)
  for (const c of centers)
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) paint(c + y * N + x)
  grow(steps[i] - total, paint)
  fit()
  stats()
}
function inspect(k, x, y) {
  const first = detail.hidden
  chosen = k
  $('#known').textContent = build(k) + ' 格已探索'
  $('#coord').textContent = 'X ' + X(k) + '　Z ' + Y(k)
  $('#biome').textContent = names[type(elevation[k])]
  detail.hidden = false
  if (first && !reduced) {
    const r = detail.getBoundingClientRect(),
      dx = x - r.left - r.width / 2,
      dy = y - r.top - r.height / 2
    motion?.cancel()
    motion = detail.animate(
      [
        {
          transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.045) rotate(-9deg)',
          opacity: 0.25,
        },
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
      ],
      { duration: 535, easing: 'cubic-bezier(.19,.75,.18,1)' },
    )
  }
  dirty = true
}
const screenX = (x) => W / 2 + (x - px) * zoom,
  screenY = (y) => H / 2 + (y - py) * zoom
function at(x, y) {
  const a = Math.floor(px + (x - W / 2) / zoom),
    b = Math.floor(py + (y - H / 2) / zoom)
  if (Math.max(Math.abs(a), Math.abs(b)) < origin - 1) return id(a, b)
}
function marker(k, r, active) {
  const x = screenX(X(k) + 0.5),
    y = screenY(Y(k) + 0.5)
  g.save()
  g.translate(x, y)
  g.rotate(Math.PI / 4)
  g.shadowColor = active ? '#ffbe42' : '#46ffe3'
  g.shadowBlur = 14
  g.strokeStyle = active ? '#ffdc80' : '#bdfff2'
  g.lineWidth = 1.4
  g.fillStyle = '#082738cf'
  g.fillRect(-r, -r, 2 * r, 2 * r)
  g.strokeRect(-r, -r, 2 * r, 2 * r)
  g.fillStyle = active ? '#ffde7c' : '#74ffdb'
  g.fillRect(-r * 0.4, -r * 0.4, r * 0.8, r * 0.8)
  g.restore()
}
function draw() {
  dirty = false
  const l = screenX(-origin),
    t = screenY(-origin),
    size = N * zoom
  g.fillStyle = '#0b1b30'
  g.fillRect(0, 0, W, H)
  g.drawImage(fog.canvas, l, t, size, size)
  if (total < genesis) {
    g.drawImage(charts.canvas, l, t, size, size)
    for (const k of centers) {
      const x = screenX(X(k) + 0.5),
        y = screenY(Y(k) + 0.5),
        radius = Math.min(120, zoom * 23)
      const glow = g.createRadialGradient(x, y, 0, x, y, radius)
      glow.addColorStop(0, '#66ffdf4d')
      glow.addColorStop(1, '#2cb6ca00')
      g.fillStyle = glow
      g.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
    }
  }
  g.imageSmoothingEnabled = zoom < 3
  g.drawImage(land.canvas, l, t, size, size)
  g.imageSmoothingEnabled = true
  if (zoom >= 9) {
    g.strokeStyle = '#0d34423a'
    g.lineWidth = 0.8
    g.beginPath()
    for (let x = Math.floor(px - W / 2 / zoom); x < px + W / 2 / zoom; x++)
      for (let y = Math.floor(py - H / 2 / zoom); y < py + H / 2 / zoom; y++) {
        const k = id(x, y)
        if (explored[k]) g.rect(screenX(x), screenY(y), zoom, zoom)
        else if (frontier.has(k)) {
          g.fillStyle = '#67ffe130'
          g.fillRect(screenX(x) + 1, screenY(y) + 1, zoom - 2, zoom - 2)
        }
      }
    g.stroke()
  }
  if (zoom < 8)
    for (const k of centers) {
      marker(k, zoom < 1 ? 4 : 6, false)
      if (total === 108 && zoom > 1) {
        g.fillStyle = '#cef6ef'
        g.font = 'bold 11px monospace'
        g.textAlign = 'center'
        g.fillText(
          String(centers.indexOf(k) + 1).padStart(2, '0'),
          screenX(X(k) + 0.5),
          screenY(Y(k) + 0.5) + 25,
        )
      }
    }
  if (chosen !== undefined) {
    if (zoom < 13) marker(chosen, 8, true)
    else {
      g.strokeStyle = '#fff09d'
      g.lineWidth = 2.5
      g.strokeRect(screenX(X(chosen)), screenY(Y(chosen)), zoom, zoom)
    }
  }
  if (hover !== undefined && zoom > 6) {
    g.strokeStyle = '#fff9'
    g.lineWidth = 1
    g.strokeRect(screenX(X(hover)), screenY(Y(hover)), zoom, zoom)
  }
  const shade = g.createRadialGradient(
    W * 0.5,
    H * 0.5,
    Math.min(W, H) * 0.22,
    W * 0.5,
    H * 0.5,
    Math.hypot(W, H) * 0.55,
  )
  shade.addColorStop(0, '#020e1a00')
  shade.addColorStop(1, '#010c1de8')
  g.fillStyle = shade
  g.fillRect(0, 0, W, H)
  const tick = 2 ** Math.max(0, Math.floor(Math.log2(110 / zoom)))
  $('#scale').textContent = tick + ' 格'
  $('#scale').style.width = tick * zoom + 'px'
}
let goal
function pick(x, y) {
  pause()
  stats()
  goal = undefined
  const k = at(x, y)
  if (k !== undefined && explored[k]) return inspect(k, x, y)
  close()
  if (total === limit) return
  if (k === undefined || (total < genesis && !inside(k))) {
    $('#tip').textContent = total < genesis ? '创世区探索完成后，才能向外开拓' : '已到模拟视野边缘'
    return
  }
  goal = k
  const go = document.createElement('button')
  go.textContent = '向这里开拓 ↗'
  go.className = 'active'
  go.onclick = () => {
    const before = total
    steer(
      goal,
      zoom >= 9 ? 1 : Math.min(2048, total < genesis ? genesis - total : limit - total),
      paint,
    )
    clear()
    goal = undefined
    stats()
    if (before === total) $('#tip').textContent = '请从当前边界向外探索'
  }
  $('#tip').replaceChildren('目标 ' + X(k) + ', ' + Y(k) + '　', go)
}
function magnify(f, x = W / 2, y = H / 2) {
  const next = Math.max(minZoom, Math.min(54, zoom * f))
  px += (x - W / 2) * (1 / zoom - 1 / next)
  py += (y - H / 2) * (1 / zoom - 1 / next)
  zoom = next
  dirty = true
}
map.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    magnify(Math.exp(-e.deltaY * (e.ctrlKey ? 0.008 : 0.0016)), e.clientX, e.clientY)
  },
  { passive: false },
)
const fingers = new Map()
let drag = false,
  down
const span = () => {
  const [a, b] = fingers.values()
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
}
const bound = (size) => Math.max(0, (total < genesis ? 145 : extent) - (size * 0.26) / zoom)
function resist(pos, delta, max) {
  return pos + delta / (1 + (Math.max(0, Math.abs(pos) - max) * zoom) / 35)
}
map.onpointerdown = (e) => {
  map.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId, e)
  drag = fingers.size > 1
  down = e
}
map.onpointermove = (e) => {
  const prev = fingers.get(e.pointerId)
  if (!prev) {
    hover = at(e.clientX, e.clientY)
    dirty = zoom > 6 || dirty
    return
  }
  if (fingers.size === 2) {
    const before = span()
    fingers.set(e.pointerId, e)
    const [a, b] = fingers.values()
    if (before) magnify(span() / before, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2)
    return
  }
  if (!drag && Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < 5) return
  drag = true
  hover = undefined
  fingers.set(e.pointerId, e)
  px = resist(px, (prev.clientX - e.clientX) / zoom, bound(W))
  py = resist(py, (prev.clientY - e.clientY) / zoom, bound(H))
  dirty = true
}
map.onpointerup = (e) => {
  fingers.delete(e.pointerId)
  if (!drag) pick(e.clientX, e.clientY)
}
map.onpointercancel = (e) => {
  fingers.delete(e.pointerId)
  drag = true
}
function spring(v, b) {
  if (Math.abs(v) <= b) return v
  const edge = Math.sign(v) * b
  return Math.abs(v - edge) * zoom < 0.25 ? edge : edge + (v - edge) * 0.78
}
function loop(time) {
  if (playing && time - frame > 45) {
    frame = time
    grow(900, paint)
    stats()
    if (total === limit) pause()
  }
  if (!fingers.size) {
    const x = spring(px, bound(W)),
      y = spring(py, bound(H))
    if (x !== px || y !== py) {
      px = x
      py = y
      dirty = true
    }
  }
  if (dirty) {
    draw()
    if (goal !== undefined) marker(goal, 7, true)
  }
  requestAnimationFrame(loop)
}
document.querySelectorAll('[data-step]').forEach(
  (b, i) =>
    (b.onclick = () => {
      goal = undefined
      stage(i)
    }),
)
$('#play').onclick = () => {
  if (playing) return pause()
  if (total === limit) stage(0)
  goal = undefined
  close()
  clear()
  playing = true
  $('#play').textContent = 'Ⅱ'
  zoom = Math.min(W, H) / 520
  px = py = 0
}
$('#close').onclick = close
$('#home').onclick = fit
$('#plus').onclick = () => magnify(1.6)
$('#minus').onclick = () => magnify(1 / 1.6)
window.onresize = resize
window.onkeydown = (e) => {
  if (e.key === 'Escape') {
    close()
    goal = undefined
    stats()
  }
}
resize()
stage(2)
requestAnimationFrame(loop)
