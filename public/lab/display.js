// No 3D dependency on this path. Keep playback usable if WebGL or the vendor bundle is absent.
export async function display(canvas, caption) {
  try {
    const { rig } = await import('./rig.js')
    const scene = await rig(canvas)
    document.getElementById('engine').textContent = caption
    return scene
  } catch {
    return plan(canvas)
  }
}
function plan(original) {
  const viewport = original.closest('.viewport')
  viewport.querySelector('.camera').hidden = true
  document.getElementById('engine').textContent = '2D plan · 3D unavailable'
  // A canvas previously initialized by WebGL cannot also take a 2D context.
  const canvas = original.cloneNode(false)
  canvas.setAttribute('aria-label', 'Schematic of eight carriers and two inspection stations')
  original.replaceWith(canvas)
  canvas.width = 1520
  canvas.height = 850
  canvas.style.objectFit = 'contain'
  canvas.style.touchAction = 'auto'
  const ctx = canvas.getContext('2d')
  ctx.scale(2, 2)
  const box = (x, y, w, h, fill, border) => {
    ctx.fillStyle = fill
    ctx.fillRect(x, y, w, h)
    if (border) {
      ctx.strokeStyle = border
      ctx.strokeRect(x, y, w, h)
    }
  }
  const label = (str, x, y, color, size = 14) => {
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.font = size + 'px monospace'
    ctx.fillText(str, x, y)
  }
  const ink = '#264053',
    blue = '#125fbd',
    edge = '#acbecb'
  let previous
  function draw(event, t, blocked = []) {
    const id = [event?.plate, event?.station, t, ...blocked].join('/')
    if (id === previous) return
    previous = id
    ctx.clearRect(0, 0, 760, 425)
    for (let k = 0; k < 36; k++) box(28 + 20 * k, 60, 1, 300, '#dfe7eb')
    for (let k = 0; k < 16; k++) box(28, 60 + k * 20, 700, 1, '#dfe7eb')
    const x = event?.station === 'A' ? 410 : 618
    const index = Number(event?.plate?.slice(1)) - 1
    const station = event?.station === 'A' ? 0 : 1
    const length = event ? event.end - event.start : 10
    const p = Math.max(0, Math.min(1, t / length))
    const u = Math.max(0, Math.min(1, (p - 0.1) / 0.4, (1 - p) / 0.3))
    const a = u * u * (3 - 2 * u)
    const moving = event && u > 0
    box(56, 83, 184, 248, '#f6fafc', edge)
    label('PLATE ARCHIVE', 148, 111, ink)
    box(223, 267, 480, 56, '#d4e0e7', edge)
    box(240, 292, 451, 4, 'white')
    for (let s = 0; s < 2; s++) {
      const cx = 410 + s * 208
      const active = event && s === station
      const state = active ? 'IN USE' : blocked[s] ? 'WAIT' : 'READY'
      box(cx - 72, 83, 144, 151, active ? '#e5eeff' : '#f6fafc', active ? blue : edge)
      label('SCANNER ' + (s ? 'B' : 'A'), cx, 113, ink)
      label(state, cx, 137, active ? blue : blocked[s] ? '#9c4c21' : '#18385e', 12)
      box(cx - 42, 157, 84, 51, '#e0e9ee', edge)
      box(cx - 3, 208, 6, 85, active ? blue : edge)
    }
    if (event) {
      box(229, 292, x - 226, 4, blue)
      box(x - 3, 182, 6, 110, blue)
    }
    const carrier = (cx, cy, i, chosen) => {
      box(cx - 31, cy - 16, 62, 32, chosen ? blue : 'white', chosen ? blue : edge)
      label('N0' + (i + 1), cx, cy + 5, chosen ? 'white' : ink)
    }
    for (let i = 0; i < 8; i++) {
      const cx = 110 + (i % 2) * 76
      const cy = 151 + Math.floor(i / 2) * 46
      box(cx - 31, cy - 16, 62, 32, '#e1ebf1', edge)
      if (!(moving && index === i)) carrier(cx, cy, i, index === i)
    }
    if (moving) {
      const sx = 110 + (index % 2) * 76,
        sy = 151 + Math.floor(index / 2) * 46
      const mix = (b, c, v) => b + Math.max(0, Math.min(1, v)) * (c - b)
      const cx = mix(sx, x, (a - 0.19) / 0.58)
      const cy = a < 0.77 ? mix(sy, 294, a / 0.19) : mix(294, 182, (a - 0.77) / 0.23)
      carrier(cx, cy, index, true)
    }
    label('SCHEMATIC  /  SIMULATED TRANSPORT', 480, 350, ink, 12)
  }
  return { draw, reset() {}, focus() {}, zoom() {} }
}
