import { display } from './display.js'

const el = id => document.getElementById(id)
const motion = matchMedia('(prefers-reduced-motion: reduce)')

async function replay() {
  const [scene, branches, catalog] = await Promise.all([
    display(el('room'), 'N04 · Simulation'),
    fetch('./data/branch-27.json').then(response => response.json()),
    fetch('./data/index.json').then(response => response.json()),
  ])
  const trial = branches[catalog.tasks.indexOf('Noise discrimination')].Council.record
  const scans = trial.history.slice(-3)
  const readings = trial.events.filter(e => e.kind === 'Read' && e.at >= scans[0].start)
  const start = scans[0].start
  const end = scans.at(-1).end
  let clock = start
  let paused = motion.matches
  let visible = false
  let frame, previous, lastStage, lastCount

  function render() {
    const scan = scans.find(s => s.start <= clock && clock < s.end)
    const blocked = ['A', 'B'].map(station =>
      trial.events.some(e => e.station === station && e.at <= clock && e.ready > clock))
    scene.draw(scan, scan ? clock - scan.start : 0, blocked)
    const stage = scan ? 'Scanner ' + scan.station : 'Scans complete'
    if (stage !== lastStage) el('stage').textContent = lastStage = stage
    const count = readings.filter(e => e.at <= clock).length
    if (count !== lastCount) {
      lastCount = count
      el('readings').replaceChildren(...readings.map((e, i) => {
        const reading = document.createElement('span')
        const value = document.createElement('b')
        value.textContent = i < count ? e.value : '–'
        reading.append(e.station + ' ', value)
        return reading
      }))
    }
  }

  function tick(now) {
    const elapsed = Math.min(100, now - previous)
    previous = now
    clock += elapsed / 1000 * Number(el('speed').value)
    if (clock >= end + 5) clock = start
    render()
    frame = requestAnimationFrame(tick)
  }

  function sync() {
    cancelAnimationFrame(frame)
    el('play').textContent = paused ? 'Play' : 'Pause'
    if (!visible || paused || document.hidden) return
    previous = performance.now()
    frame = requestAnimationFrame(tick)
  }

  el('play').disabled = el('reset').disabled = false
  el('play').onclick = () => { paused = !paused; sync() }
  el('reset').onclick = () => { clock = start; render() }
  motion.addEventListener('change', () => { paused = motion.matches; sync() })
  document.addEventListener('visibilitychange', sync)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  }).observe(el('room'))
  new ResizeObserver(render).observe(el('room'))
  render()
  sync()
}

replay().catch(() => {
  el('engine').textContent = 'Replay unavailable'
})
