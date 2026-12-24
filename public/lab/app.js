import { display as createDisplay } from './display.js'
const $ = (id) => document.getElementById(id)
const safe = (x) => String(x).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const pct = (x) => (x == null ? '—' : (100 * x).toFixed(1) + '%')
const num = (x) => (x == null ? '—' : x.toFixed(2))
const sign = (x) => (x > 0 ? '+' + num(x) : num(x))
// Translate recorded values only at the display boundary. Replays and submissions use the originals.
function label(value) {
  switch (value) {
    case 'Probe selection': return 'Scan selection'
    case 'Abstain': return 'Withhold answer'
    case 'Dispatch': return 'Start scan'
    case 'Gantry': return 'Overhead lift'
    case 'Dock': return 'Move into position'
    case 'Commit': return 'Submit answer'
    default: return value
  }
}
// Keep the trial record intact. Only translate the simulator's stock notes for display.
function explainNote(value) {
  return String(value)
    .replace(/^(N\d+)-([AB]) maximizes expected bits per credit among these options\.$/, 'Scan $1 on $2 for the most information per credit.')
    .replace(/^(\d+) options within time, availability and budget\.$/, '$1 scans fit the time and budget.')
    .replace('No repeat conflict.', 'No conflicting readings so far.')
    .replace('No veto under the stability rule.', 'The stability check allowed this choice.')
    .replace('Separate remaining explanations.', 'Find a scan that tells the remaining rules apart.')
    .replace('Replicate the initial reading.', 'Check the first reading again.')
    .replace('Withhold the claim. It depends on one reading.', 'Wait for more evidence. One reading could change the answer.')
    .replace('Stop at the confidence threshold.', 'Stop once confidence is high enough.')
    .replace('Close the episode.', 'End the trial.')
    .replace('Uniform random decision.', 'Choose at random.')
    .replace('Preset sequence with robust inference.', 'Scan in a fixed order and allow for faulty readings.')
    .replace('Unvisited plate first, narrow error model.', 'Try a new plate first and assume little measurement error.')
    .replace('Robust inference and information per credit.', 'Allow for faulty readings and look for the most information per credit.')
}

function showDecision(decision, done) {
  const notes = Object.entries(decision?.notes || {})
  $('reasoning').hidden = !notes.length
  $('notes').innerHTML = notes
    .map(([k, v]) => '<p><b>' + safe(k) + '</b>' + safe(explainNote(v)) + '</p>')
    .join('')
  if (!decision) {
    $('decisionBrief').textContent = 'Choose a plate and scanner, or submit your answer.'
    return
  }
  const lead = decision.notes?.['Evidence reviewer']?.match(/^(.+) leads at ([0-9.]+%)/)
  const pick = decision.notes?.['Experiment selector']?.match(/^(N\d+)-([AB]) /)
  const brief = []
  if (!done && pick) brief.push(['Next scan', pick[1] + ' on scanner ' + pick[2]])
  if (!done && lead) brief.push(['Most likely rule', label(lead[1]) + ' · ' + lead[2]])
  if (!done && !brief.length && notes.length) brief.push(['Next choice', explainNote(notes[0][1])])
  $('decisionBrief').innerHTML = brief
    .map(([label, value]) => '<p><span>' + label + '</span>' + safe(value) + '</p>')
    .join('')
}
function options(id, items, value) {
  $(id).replaceChildren(...items.map((x) => new Option(label(x), x)))
  if (items.includes(value)) $(id).value = value
}
const err = (e) => {
  $('message').hidden = false
  $('message').textContent = e.message
}
const fetchJSON = async (url, init) => {
  const response = await fetch(url, init)
  if (!response.ok) throw Error('Request failed. Check the trial or restart practice.')
  return response.json()
}
const api = async (route, data) => {
  if (!['localhost', '127.0.0.1'].includes(location.hostname))
    throw Error('Live practice requires a local installation.')
  try {
    return await fetchJSON('http://127.0.0.1:8766/' + route, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
  } catch {
    throw Error(
      'Practice is unavailable. Choose Recorded trial to watch a replay.',
    )
  }
}
const [db, ablation, intervention, team, calibration] = await Promise.all(
  ['index', 'ablation', 'branch', 'panel', 'calibration'].map((file) =>
    fetchJSON('/lab/data/' + file + '.json'),
  ),
)
const archiveModes = [...db.modes, 'Single', 'Panel']
const cells = { Base: 'Neither rule', R: 'Repeat first scan', V: 'Withhold if unsure', RV: 'Both checks' }
$('factor').innerHTML =
  '<table><tr><th>Configuration</th><th>Solved / 420</th><th>Accuracy</th><th>Withheld answers</th><th>Wrong claims</th></tr>' +
  Object.entries(cells)
    .map(([k, name]) => {
      const r = ablation[k]
      return (
        '<tr><td>' +
        name +
        '</td><td>' +
        r.correct +
        '</td><td>' +
        pct(r.correct / 420) +
        '</td><td>' +
        r.abstained +
        '</td><td>' +
        r.wrong +
        '</td></tr>'
      )
    })
    .join('') +
  '</table>'
const points = ([v, l, h]) =>
  sign(v * 100) + ' points (95% confidence range ' + sign(l * 100) + ' to ' + sign(h * 100) + ')'
$('contrast').textContent =
  'Withholding uncertain answers changed accuracy by ' +
  points(ablation.veto) +
  '. Repeating the first scan changed it by ' +
  points(ablation.replicate) +
  '. For repeat scans, the range includes zero.'
$('paired').textContent =
  'Council minus Solo across all tasks, ' +
  points(db.paired) +
  '. Conflicts count trials where repeat scans disagreed more than expected. A dash means there were no cases to score.'
$('effects').innerHTML =
  '<table><tr><th>Strategy</th><th>Information gained</th><th>Accuracy change</th><th>Helped / 280</th><th>Hurt / 280</th></tr>' +
  Object.entries(intervention.results)
    .map(
      ([m, r]) =>
        '<tr><td>' +
        m +
        '</td><td>' +
        sign(r.bits) +
        ' bits</td><td>' +
        points(r.paired) +
        '</td><td>' +
        r.helped +
        '</td><td>' +
        r.hurt +
        '</td></tr>',
    )
    .join('') +
  '</table>'
$('team').innerHTML =
  '<table><tr><th>Strategy</th><th>Accuracy</th><th>Solved</th><th>Wrong / claims</th><th>Confidence error</th><th>Credits</th><th>Calls</th><th>Trial</th></tr>' +
  Object.entries(team.results)
    .map(
      ([m, r]) =>
        '<tr><td>' +
        m +
        '</td><td>' +
        pct(r.correct) +
        '</td><td>' +
        r.wins +
        '/' +
        r.n +
        '</td><td>' +
        r.wrong +
        '/' +
        r.claims +
        '</td><td>' +
        r.brier.toFixed(4) +
        '</td><td>' +
        num(r.cost) +
        '</td><td>' +
        r.calls +
        '</td><td><button data-mode="' +
        m +
        '" data-arrow="out">Replay</button></td></tr>',
    )
    .join('') +
  '</table>'
$('teamEffect').textContent =
  'Panel minus Single, ' +
  points(team.paired) +
  '. The teams also used different ways of sharing information and voting, so team size alone cannot explain the difference.'
$('team').onclick = (e) => {
  if (!e.target.dataset.mode) return
  options('mode', archiveModes, e.target.dataset.mode)
  switchMode(false)
  $('facility').scrollIntoView()
}
function bin(rows) {
  if (!rows.length) return '—'
  const avg = (i) => pct(rows.reduce((s, v) => s + v[i], 0) / rows.length)
  return avg(0) + ' / ' + avg(1) + ' (' + rows.length + ')'
}
$('calibration').innerHTML =
  '<table><tr><th>Strategy</th><th>0–20%</th><th>20–40%</th><th>40–60%</th><th>60–80%</th><th>80–100%</th></tr>' +
  db.modes
    .map(
      (m) =>
        '<tr><td>' +
        m +
        '</td>' +
        calibration[m].map((rows) => '<td>' + bin(rows) + '</td>').join('') +
        '</tr>',
    )
    .join('') +
  '</table>'
let fork,
  initialReady = {},
  alternate = false
function showFork(change, fromStart = false) {
  if (!fork || busy || live) return
  alternate = change
  const { record: rec, score: s } = change ? fork.alt : fork.base
  bind(rec, s)
  $('original').setAttribute('aria-pressed', !change)
  $('alternate').setAttribute('aria-pressed', change)
  $('forkLabel').textContent =
    'Scan 2 · ' +
    fork.base.score.branches[1].selected +
    ' → ' +
    fork.base.score.branches[1].alternative +
    ' · ' +
    fork.alt.wins +
    ' of ' +
    fork.alt.total +
    ' substitutes solved this case. Showing one fixed alternative.'
  $('permalink').href = '?' + new URLSearchParams({
    mode: $('mode').value, task: $('task').value, block: $('block').value,
    ...(change ? { alternate: '1' } : {}),
  })
  seek(fromStart ? 0 : rec.history[1].start)
  if (!reduced) play(true)
}
$('original').onclick = () => showFork(false)
$('alternate').onclick = () => showFork(true)
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
let lab,
  record,
  score,
  session,
  live = false,
  playing = false,
  clock = 0,
  busy = false,
  serial = 0,
  last = '',
  url
const length = () => record?.events.at(-1)?.at ?? 0
const active = () => record?.history.find((r) => r.start <= clock && clock < r.end)
function play(b) {
  playing = b
  last = ''
  $('play').textContent = b ? 'Pause' : clock >= length() && record?.final ? 'Restart' : 'Play'
}
function go(t) {
  clock = Math.max(0, Math.min(t, length()))
  $('seek').value = clock
  last = ''
  refresh()
}
function bind(rec, s) {
  record = rec
  score = s
  $('seek').max = length()
  if (url) URL.revokeObjectURL(url)
  url = URL.createObjectURL(
    new Blob([JSON.stringify({ record, score }, null, 2)], { type: 'application/json' }),
  )
  $('download').href = url
  last = ''
}
async function load(auto = false) {
  const version = ++serial
  play(false)
  busy = true
  $('message').hidden = true
  $('manual').hidden = true
  $('play').disabled = true
  $('reasoning').open = false
  $('download').removeAttribute('href')
  const mode = $('mode').value,
    task = $('task').value
  $('permalink').hidden = live
  if (!live) $('permalink').href = '?' + new URLSearchParams({ mode, task, block: $('block').value })
  fork = null
  alternate = false
  initialReady = {}
  $('fork').hidden = true
  $('availability').textContent = ''
  record = null
  score = null
  session = null
  try {
    if (live) {
      const r = await api('start', { mode, task })
      if (version !== serial) return
      session = r
      initialReady = r.view.ready
      bind(r.record, null)
      $('claim').value = 'Abstain'
      $('contradiction').checked = false
      $('belief').value = '.5'
      $('send').disabled = false
    } else {
      const block = Number($('block').value) - 1
      const [data, branches] = await Promise.all([
        fetchJSON('/lab/data/' + (team.results[mode] ? 'panel-' : '') + block + '.json'),
        intervention.results[mode] ? fetchJSON('/lab/data/branch-' + block + '.json') : null,
      ])
      if (version !== serial) return
      const item = data.find((e) => e.score.mode === mode && e.score.task === task)
      const { score: s, initialReady: ready, ...rec } = item
      initialReady = ready
      bind(rec, s)
      if (branches) {
        fork = { base: { record: rec, score: s }, alt: branches[db.tasks.indexOf(task)][mode] }
        $('fork').hidden = false
        $('original').setAttribute('aria-pressed', true)
        $('alternate').setAttribute('aria-pressed', false)
        $('forkLabel').textContent =
          'Change scan 2 from ' +
          s.branches[1].selected +
          ' to ' +
          s.branches[1].alternative +
          ' and watch the same program continue.'
      }
    }
    go(0)
    play(auto && mode !== 'Manual')
  } catch (e) {
    if (version === serial) {
      err(e)
      record = null
      score = null
      session = null
      $('phase').textContent = 'Offline'
      $('reasoning').hidden = true
      for (const id of ['metrics', 'decisionBrief', 'notes', 'verdict', 'events', 'timeline', 'evidence', 'action', 'branch'])
        $(id).replaceChildren()
      $('seek').max = 0
    }
  } finally {
    if (version === serial) {
      busy = false
      $('play').disabled = !record || !lab
      last = ''
    }
  }
}
async function step(action) {
  if (!live || !session || busy || record.final) return
  const version = serial
  busy = true
  $('send').disabled = true
  try {
    const r = await api('step', { token: session.token, turn: record.history.length, action })
    if (version !== serial) return
    session = r
    bind(r.record, r.score)
    if (action && length() > clock) play(true)
    if (record.final) play(false)
  } catch (e) {
    if (version === serial) {
      err(e)
      play(false)
    }
  } finally {
    if (version === serial) {
      busy = false
      $('send').disabled = false
      last = ''
    }
  }
}
function switchMode(b) {
  live = b
  $('live').setAttribute('aria-pressed', b)
  $('replay').setAttribute('aria-pressed', !b)
  $('start').hidden = !b
  $('blockLabel').hidden = b
  const current = $('mode').value
  const fallback = b ? { Single: 'Solo', Panel: 'Council' }[current] : current === 'Manual' ? 'Council' : null
  options('mode', b ? [...db.modes, 'Manual'] : archiveModes, fallback || current)
  load(b && !reduced)
}
function blocked() {
  return ['A', 'B'].map(
    (s) =>
      initialReady[s] > clock ||
      record?.events.some((v) => v.station === s && v.at <= clock && v.ready > clock),
  )
}
function refresh() {
  if (!record) return
  const events = record.events.filter((e) => e.at <= clock)
  const e = events.at(-1),
    end = clock >= length(),
    done = record.final && end
  const h = record.history.filter((r) => r.start <= clock)
  const r = h.at(-1),
    decision = done ? record.final : r?.decision
  const manual = live && $('mode').value === 'Manual'
  $('stamp').textContent =
    (live ? 'Practice' : alternate ? 'Alternate ' : 'Replay ' + $('block').value) +
    ' / T ' +
    clock.toFixed(1).padStart(4, '0')
  const key = [events.length, done, Math.floor(clock), busy, playing].join('-')
  if (last === key) return
  last = key
  $('phase').textContent = done
    ? 'Decision locked'
    : manual
      ? 'Manual practice'
      : $('mode').value +
        ' / ' +
        (live
          ? 'Live'
          : alternate
            ? 'Changed scan 2'
            : team.results[$('mode').value]
              ? 'Panel study'
              : 'Recorded')
  $('action').textContent = e
    ? [e.plate, label(e.kind), label(e.location || e.station)].filter(Boolean).join('  ·  ')
    : 'Ready to scan'
  $('metrics').innerHTML =
    '<div><strong>' +
    (12 - h.reduce((v, r) => v + r.cost, 0)) +
    ' / 12</strong><span class="num">Credits left</span></div><div><strong>' +
    Math.floor(clock) +
    ' / 64</strong><span class="num">Time used</span></div>'
  $('availability').textContent = ['A', 'B']
    .map(
      (s, i) =>
        s +
        ' · ' +
        (active()?.station === s
          ? 'busy'
          : initialReady[s] > clock
            ? 'delayed'
            : blocked()[i]
              ? 'cooling'
              : 'ready'),
    )
    .join('    /    ')
  showDecision(decision, done)
  $('verdict').textContent = done
    ? (score.correct ? 'Correct' : 'Missed') +
      ' · ' +
      (decision.claim === 'Abstain' ? 'Answer withheld' : decision.claim) +
      ' / Target ' +
      label(score.target) +
      (score.recovery ? ' · Recovered' : '') +
      (score.complete ? '' : ' · No experiments')
    : ''
  $('manual').hidden = !(manual && end && !done)
  if (!$('manual').hidden) {
    options('order', [...session.view.legal, 'Finish'], $('order').value)
  }
  $('play').disabled = !lab || busy || !!(manual && end && !done)
  $('timeline').innerHTML =
    h
      .map(
        (v) =>
          '<button data-t="' +
          v.start +
          '" class="' +
          (active() === v ? 'current' : '') +
          '"><span class="num">T ' +
          v.start +
          '</span><span>' +
          v.plate +
          ' → Scanner ' +
          v.station +
          '</span><span>' +
          v.cost +
          ' cr</span></button>',
      )
      .join('') +
    (done
      ? '<button data-t="' +
        length() +
        '">Final · ' +
        safe(label(decision.claim)) +
        '<span>' +
        pct(decision.confidence) +
        '</span></button>'
      : '')
  $('evidence').innerHTML =
    '<table><tr><th>Plate</th><th>Before scan</th><th>Confidence</th><th>Reading</th></tr>' +
    h
      .map(
        (v) =>
          '<tr><td>' +
          v.plate +
          '</td><td>' +
          safe(label(v.decision.claim)) +
          '</td><td>' +
          pct(v.decision.confidence) +
          '</td><td>' +
          (clock < v.end - 4 ? '…' : (v.value ?? 'Fault')) +
          '</td></tr>',
      )
      .join('') +
    '</table>'
  $('branch').innerHTML = done
    ? '<b>Alternative scans</b> · same scanner and noise, different plate' +
      score.branches
        .map(
          (b) =>
            '<div class="num">' +
            b.selected +
            ' ' +
            sign(b.bits) +
            ' bits &nbsp; / &nbsp; ' +
            b.alternative +
            ' ' +
            sign(b.other) +
            ' bits</div>',
        )
        .join('')
    : 'Finish the trial to compare other scans.'
  $('events').innerHTML = events
    .map(
      (v) =>
        '<div class="num">T ' +
        v.at +
        ' &nbsp; ' +
        [v.plate, label(v.kind), label(v.location), v.ready ? 'Available T ' + v.ready : ''].filter(Boolean).join(' · ') +
        '</div>',
    )
    .join('')
}
function frame(now) {
  const dt = Math.min(0.15, (now - (frame.prev || now)) / 1000)
  frame.prev = now
  if (!playing && !busy && last) {
    lab.draw(active(), active() ? clock - active().start : 0, blocked())
    requestAnimationFrame(frame)
    return
  }
  if (playing && record && !busy) {
    clock = Math.min(length(), clock + dt * Number($('rate').value))
    if (clock >= length()) {
      if (live && !record.final && $('mode').value !== 'Manual') step()
      else play(false)
    }
    $('seek').value = clock
  }
  refresh()
  const e = active()
  lab.draw(e, e ? clock - e.start : 0, blocked())
  requestAnimationFrame(frame)
}
function seek(t) {
  play(false)
  go(t)
  play(false)
}
$('seek').oninput = (e) => seek(Number(e.target.value))
$('play').onclick = () => {
  if (clock >= length() && record.final) go(0)
  play(!playing)
}
$('timeline').onclick = (e) => {
  const b = e.target.closest('button')
  if (b) seek(+b.dataset.t)
}
$('next').onclick = () => {
  if (record) seek(record.history.find((e) => e.start > clock + 0.01)?.start ?? length())
}
$('back').onclick = () => {
  if (record) seek(record.history.filter((e) => e.start < clock - 0.01).at(-1)?.start ?? 0)
}
$('live').onclick = () => switchMode(true)
$('replay').onclick = () => switchMode(false)
$('start').onclick = () => load(!reduced)
$('send').onclick = () => {
  if (!session || !$('belief').reportValidity() || !$('belief').value) return
  step({
    order: $('order').value === 'Finish' ? null : $('order').value,
    claim: $('claim').value,
    confidence: +$('belief').value,
    conflict: $('contradiction').checked,
    notes: { Operator: 'Manual choice' },
  })
}
for (const id of ['block', 'task', 'mode']) $(id).onchange = () => load(!reduced)
$('plus').onclick = () => lab?.zoom(1.2)
$('minus').onclick = () => lab?.zoom(1 / 1.2)
$('focus').onchange = () => lab?.focus($('focus').value)
$('reset').onclick = () => {
  $('focus').value = 'Overview'
  lab?.reset()
}
options(
  'block',
  Array.from({ length: 40 }, (_, i) => String(i + 1).padStart(2, '0')),
)
options('mode', archiveModes, 'Council')
options('claim', db.choices, 'Abstain')
options('task', db.tasks, 'Contradiction')
const query = new URLSearchParams(location.search)
for (const id of ['mode', 'task', 'block']) {
  const value = query.get(id)
  if ([...$(id).options].some((o) => o.value === value)) $(id).value = value
}
options('slice', ['All tasks', ...db.tasks])
function board() {
  const k = $('sort').value,
    t = $('slice').value
  const list = db.modes.map((m) => [m, t === 'All tasks' ? db.results[m].overall : db.results[m].tasks[t]])
  list.sort((a, b) =>
    a[1][k] == null
      ? 1
      : b[1][k] == null
        ? -1
        : (['cost', 'brier'].includes(k) ? 1 : -1) * (a[1][k] - b[1][k]),
  )
  const labels = [
    'Strategy',
    'Accuracy',
    '95% confidence range',
    'Solved',
    'Complete',
    'Correct per credit',
    'Wrong / claims',
    'Confidence error',
    'Mistakes corrected',
    'Conflict accuracy',
    'Flagged / conflicts',
    'Information gained (bits)',
    'Negative / cases',
    'Credits',
    'Time',
  ]
  const expanded = $('allScores').getAttribute('aria-expanded') === 'true'
  const rankColumn = { correct: 1, efficiency: 5, gain: 11, brier: 7, cost: 13 }[k]
  const columns = expanded ? labels.map((_, i) => i) : [...new Set([0, 1, rankColumn, 3, 13, 14])]
  const cells = (row, tag) => columns.map((i) => '<' + tag + '>' + row[i] + '</' + tag + '>').join('')
  $('allScores').textContent = expanded ? 'Show fewer columns' : 'Show all ' + labels.length + ' columns'
  $('board').innerHTML =
    '<table><tr>' +
    cells(labels, 'th') +
    '</tr>' +
    list
      .map(
        ([m, s]) =>
          '<tr>' +
          cells([
            m,
            pct(s.correct) + '<i style="width:' + pct(s.correct) + '"></i>',
            s.ci.map(pct).join(' – '),
            s.wins + '/' + s.n,
            pct(s.complete),
            num(s.efficiency),
            s.wrong + '/' + s.claims,
            s.brier == null ? '—' : s.brier.toFixed(4),
            pct(s.recovery) + ' (' + s.recoveryN + ')',
            pct(s.detected),
            s.conflicts ? s.conflicts - s.missed + '/' + s.conflicts : '—',
            num(s.gain),
            s.negative + '/' + s.gainN,
            num(s.cost),
            num(s.elapsed),
          ], 'td') +
          '</tr>',
      )
      .join('') +
    '</table>'
  $('board').scrollLeft = 0
  $('failures').innerHTML = list
    .map(([m, s]) => {
      const fail = db.directory.find(
        ([id, mode, ok]) => mode === m && !ok && (t === 'All tasks' || t === db.tasks[id % 7]),
      )
      return (
        '<button ' +
        (fail ? 'data-id="' + fail[0] + '" data-m="' + m + '"' : 'disabled') +
        '>' +
        m +
        '<span>' +
        s.wrong +
        ' wrong claims · ' +
        (s.n - s.wins - s.wrong) +
        ' missed by withholding an answer</span>' +
        (fail ? '<span data-arrow="out">Replay first miss</span>' : '<span>No misses</span>') +
        '</button>'
      )
    })
    .join('')
}
$('example').onclick = () => {
  $('task').value = 'Noise discrimination'
  $('block').value = '28'
  options('mode', archiveModes, 'Council')
  switchMode(false)
  $('facility').scrollIntoView()
}
$('allScores').onclick = () => {
  const button = $('allScores')
  button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true'))
  board()
}
$('sort').onchange = $('slice').onchange = board
$('failures').onclick = (e) => {
  const b = e.target.closest('button[data-id]')
  if (!b) return
  const id = Number(b.dataset.id)
  $('task').value = db.tasks[id % 7]
  $('block').value = String(1 + Math.floor(id / 7)).padStart(2, '0')
  options('mode', archiveModes, b.dataset.m)
  switchMode(false)
  $('facility').scrollIntoView()
}
function formula(a) {
  if (!Array.isArray(a)) return String(a)
  const [op, ...args] = a,
    vs = args.map(formula)
  return ['add', 'mul', 'sub'].includes(op)
    ? '(' + vs.join({ add: ' + ', mul: ' × ', sub: ' − ' }[op]) + ')'
    : op + '(' + vs.join(', ') + ')'
}
$('guide').innerHTML =
  '<p>Each plate resets s and r to zero. Apply the two input pairs [x,u] in order. Output and both updates use the old states. Read the second output. Independent noise instead draws uniformly from −6 to 6. Flag a conflict when the gap between readings is too large for normal scanner error to explain.</p>' +
  Object.entries(db.plates)
    .map(([p, v]) => '<code>' + p + ' ' + JSON.stringify(v) + '</code>')
    .join(' &nbsp; ') +
  Object.entries(db.rules)
    .map(
      ([k, v]) =>
        '<p>' +
        k +
        ' &nbsp; <code>y = ' +
        formula(v.output) +
        ' &nbsp; s′ = ' +
        formula(v.next_s) +
        ' &nbsp; r′ = ' +
        formula(v.next_r) +
        '</code></p>',
    )
    .join('')
$('version').textContent =
  '1,400 trials across 40 groups of seven cases. Solo and Council had the same scan budget but used different amounts of computation.'
$('hash').textContent = 'Source fingerprint ' + db.source + ' · Trial fingerprint ' + db.seal
board()
lab = await createDisplay($('room'), '3D simulation')
await load(!reduced)
if (query.get('alternate') === '1') showFork(true, true)
requestAnimationFrame(frame)
