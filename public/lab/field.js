import { display as createDisplay } from './display.js'
const $ = (id) => document.getElementById(id)
const stateName = (n) => (n === 0 ? 'Unchanged' : 'Setting ' + n)
const tile = (j) => 'ABC'[Math.floor(j / 8)] + String((j % 8) + 1).padStart(2, '0')
const pct = (p) => (p >= 0.9995 ? '>99.9%' : p < 0.0005 ? '<0.1%' : (p * 100).toFixed(1) + '%')
const fmt = (n) => n.toFixed(3)
const best = (p) => p.indexOf(Math.max(...p))
const local = location.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(location.hostname)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let state,
  example,
  recorded,
  selected = 0,
  busy = false,
  lab,
  move
const timeline = []
function text(tag, value) {
  const el = document.createElement(tag)
  el.textContent = value
  return el
}
function table(id, labels, rows, em = -1) {
  const head = document.createElement('tr')
  labels.forEach((k) => head.append(text('th', k)))
  const body = document.createElement('tbody')
  rows.forEach((values, i) => {
    const tr = document.createElement('tr')
    values.forEach((v) => tr.append(text('td', v)))
    if (i === em) tr.className = 'em'
    body.append(tr)
  })
  const h = document.createElement('thead')
  h.append(head)
  $(id).replaceChildren(h, body)
}
for (let i = 0; i <= 8; i++) {
  if (i) $('preview').add(new Option('Setting ' + i + ' reversed', i))
  $('choice').add(new Option(stateName(i), i))
  const row = document.createElement('div')
  const track = document.createElement('div')
  track.className = 'track'
  track.append(document.createElement('i'))
  row.append(text('span', stateName(i)), track, text('span', '—'))
  $('belief').append(row)
}
for (let i = 0; i < 24; i++) {
  const b = text('button', tile(i))
  b.addEventListener('click', () => {
    selected = i
    draw()
  })
  $('tray').append(b)
}
function preview() {
  if (!state) return
  const data = state.hypotheses[selected]
  const k = Number($('preview').value)
  table(
    'expected',
    [tile(selected), 'Reading 1', '2', '3'],
    [
      ['Unchanged', ...data[0].map(fmt)],
      [stateName(k), ...data[k].map(fmt)],
      ['Typical noise', ...state.scale.map(fmt)],
    ],
  )
}
$('preview').onchange = preview
function controls() {
  $('live').disabled = busy || !local
  $('recorded').disabled = busy
  $('again').disabled = busy || !state
  $('send').disabled = busy || !state || state.turn === 4
  $('suggest').disabled = busy || !state || recorded || state.suggested === selected || state.turn === 4
  $('choice').disabled = busy || recorded
  $('commit').disabled = busy || !state || state.turn !== 4 || !!state.result
  Array.from($('tray').children).forEach((b, j) => {
    const used = state?.observations.some(([k]) => k === j)
    b.disabled = busy || !state || recorded || used || state.turn === 4
    b.dataset.used = String(!!used)
    b.dataset.best = String(state?.suggested === j)
    b.setAttribute('aria-pressed', String(j === selected))
    b.setAttribute('aria-label', tile(j) + (used ? ' scanned' : state?.suggested === j ? ' suggested' : ''))
  })
}
function draw() {
  controls()
  if (!state) return
  const { observations, turn, belief, suggested, result } = state
  $('live').setAttribute('aria-pressed', String(!recorded))
  $('recorded').setAttribute('aria-pressed', String(recorded))
  $('mode').textContent = recorded
    ? 'Recorded sequence of scans'
    : 'Local session · excluded from study'
  $('again').textContent = recorded ? 'Restart replay' : 'New test'
  $('count').textContent = turn + ' / 4 scans'
  $('remaining').textContent = 24 - turn + ' unscanned'
  $('leader').textContent = stateName(best(belief)) + ' · ' + pct(Math.max(...belief))
  Array.from($('belief').children).forEach((r, i) => {
    r.lastChild.textContent = turn === 0 && i > 0 ? '6.25%' : pct(belief[i])
    r.querySelector('i').style.width = belief[i] * 100 + '%'
    r.classList.toggle('best', i === best(belief))
  })
  $('activity').textContent = turn ? 'Last scan · ' + tile(observations.at(-1)[0]) : 'Ready for inspection'
  $('observe').hidden = turn === 4
  $('judge').hidden = turn < 4 || !!result
  $('suggest').hidden = recorded
  $('jump').hidden = !result
  $('outcome').hidden = !result
  $('tileLink').textContent = recorded || turn === 4 ? 'View 24 tiles' : 'Choose from 24 tiles'
  $('trayTitle').textContent = recorded || turn === 4 ? 'Scanner tiles' : 'Choose a tile'
  $('trayHelp').hidden = turn === 4
  $('trayHelp').textContent = recorded
    ? 'The replay follows a fixed sequence of tiles.'
    : 'Pick an unused tile, then press Scan. Blue marks the suggestion.'
  $('send').textContent = turn < 4 ? (recorded ? 'Replay ' : 'Scan ') + tile(selected) : 'Finished'
  $('commit').textContent = recorded ? 'Reveal outcome' : 'Submit diagnosis'
  $('advice').textContent = result
    ? 'True state · ' + stateName(result.target)
    : turn < 4
      ? (recorded ? 'Next tile ' : 'Try ') +
        tile(suggested) +
        '. Its readings should tell the possible faults apart.'
      : recorded
        ? 'The replay picks the most likely diagnosis.'
        : 'Confirm the most likely diagnosis or pick another.'
  if (turn === 4) $('choice').value = String(best(belief))
  preview()
  table(
    'history',
    ['Scan', 'Tile', 'Reading 1', '2', '3', 'Top diagnosis', 'Probability'],
    observations.map(([j, y], i) => [
      i + 1,
      tile(j),
      ...y.map(fmt),
      stateName(best(timeline[i])),
      pct(Math.max(...timeline[i])),
    ]),
  )
  $('empty').hidden = !!turn
  if (result) {
    $('result').textContent =
      (result.policies.Manual.correct ? 'Correct' : 'Incorrect') +
      ' · True state is ' +
      stateName(result.target)
    table(
      'comparison',
      ['Strategy', 'Scans', 'Final diagnosis', 'Average error', 'Top 10 matches', 'Inside 90% range'],
      ['Manual', 'Adaptive', 'Static', 'Uniform', 'Blind']
        .map((name) => [name, result.policies[name]])
        .map(([name, row]) => [
          name === 'Manual' ? (recorded ? 'Replay' : 'You') : name,
          row.probes.map(tile).join(' · ') || 'None',
          stateName(row.choice),
          fmt(row.mae),
          row.hits,
          pct(row.coverage),
        ]),
      0,
    )
  }
}
async function post(path, payload) {
  const response = await fetch('http://127.0.0.1:8768/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(6000),
  })
  if (!response.ok) throw Error('Session unavailable')
  return response.json()
}
function offlineNotice(message) {
  $('warning').textContent = message
  $('warning').hidden = false
}
async function start(replay) {
  if (busy) return
  busy = true
  controls()
  $('warning').hidden = true
  try {
    let next
    if (!replay && local) {
      try {
        next = await post('start', { domain: 'optical-tiles' })
      } catch {
        offlineNotice(
          'Practice is offline. Showing a replay. Select Choose tiles to retry.',
        )
      }
    }
    if (!next) {
      if (!example) {
        const response = await fetch('./training/practice.json')
        if (!response.ok) throw Error('Unavailable')
        example = await response.json()
      }
      next = frame(0)
    }
    recorded = !next.token
    timeline.length = 0
    state = next
    selected = state.suggested
    $('preview').value = '1'
  } catch {
    offlineNotice('Could not load the example. Check the local site and retry.')
  } finally {
    busy = false
    draw()
  }
}
function frame(n) {
  return { hypotheses: example.hypotheses, scale: example.scale, ...example.frames[n] }
}
function animate(j) {
  if (!lab || reduced.matches) return Promise.resolve()
  const station = j % 2 ? 'B' : 'A'
  $('activity').textContent = 'Inspecting ' + tile(j) + ' · Scanner ' + station
  return new Promise((resolve) => {
    move = {
      event: { plate: 'N' + tile(j).slice(1), station, start: 0, end: 10, value: 1 },
      t: performance.now(),
      resolve,
    }
  })
}
async function step() {
  if (!state || busy || state.result) return
  busy = true
  controls()
  const { turn, token } = state
  const checking = turn < 4
  try {
    const next = recorded
      ? frame(turn + 1)
      : await post(
          checking ? 'check' : 'commit',
          checking ? { token, turn, probe: selected } : { token, turn, choice: Number($('choice').value) },
        )
    if (checking) {
      await animate(selected)
      timeline.push(next.belief)
    }
    state = next
    selected = state.suggested ?? selected
    if (!recorded) $('warning').hidden = true
  } catch {
    offlineNotice(
      'Practice disconnected. Select New test to restart.',
    )
  } finally {
    busy = false
    draw()
  }
  if (state.result) $('outcome').scrollIntoView({ block: 'nearest' })
}
$('live').onclick = () => start(false)
$('recorded').onclick = () => start(true)
$('again').onclick = () => start(recorded)
$('send').onclick = $('commit').onclick = step
$('suggest').onclick = () => {
  selected = state.suggested
  draw()
}
$('focus').onchange = () => lab?.focus($('focus').value)
$('reset').onclick = () => {
  lab?.reset()
  $('focus').value = 'Overview'
}
function tick(t) {
  const elapsed = move ? (t - move.t) / 330 : 0
  lab.draw(move?.event ?? null, elapsed)
  if (move && elapsed >= 10) {
    move.resolve()
    move = null
  }
  requestAnimationFrame(tick)
}
start(!local)
createDisplay($('room'), '3D simulation')
  .then((scene) => {
    lab = scene
    requestAnimationFrame(tick)
  })
  .catch(() => {
    $('engine').textContent = '3D unavailable · use tray below'
    $('focus').disabled = $('reset').disabled = true
  })
