import { display as createDisplay } from './display.js'
import { research } from './research.js'
const $ = (id) => document.getElementById(id)
const fmt = (n) => n.toFixed(3)
const sign = (n) => (n > 0 ? '+' : '') + fmt(n)
const plate = (i) => 'N0' + (i + 1)
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const names = ['Alignment', 'Glow', 'Echo']
async function json(path, body) {
  const response = await fetch(
    path,
    body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : {},
  )
  if (!response.ok) throw Error('Request failed')
  return response.json()
}
const study = await json('/lab/training/index.json')
study.events.forEach((_, i) => $('world').add(new Option(String(i + 1).padStart(2, '0'), i)))
let lab,
  block,
  live = false,
  busy = false,
  playing = false,
  generation = 0,
  serial = 0,
  session,
  results = [],
  event,
  elapsed = 0,
  prior,
  url
const arm = () => $('policy').value
const history = () => block.frames[arm()]
const current = () => history()[generation]
const table = (heads, rows) =>
  '<table><tr>' +
  heads.map((h) => '<th>' + h + '</th>').join('') +
  '</tr>' +
  rows.map((r) => '<tr>' + r.map((v) => '<td>' + v + '</td>').join('') + '</tr>').join('') +
  '</table>'
const chartColors = { Guided: '#195dcc', Shuffle: '#a3682b' }
function chart() {
  const max =
    Math.max(
      0.01,
      ...Object.values(block.frames).flatMap((h) => h.slice(0, generation + 1).map((r) => r.validation)),
    ) * 1.05
  const px = (i) => 48 + 55 * i,
    py = (value) => 109 - (92 * value) / max
  let svg =
    '<svg viewBox="0 0 282 135" role="img" aria-label="Average prediction error by round">'
  for (const ratio of [0, 0.5, 1]) {
    const v = max * ratio,
      y = py(v)
    svg +=
      '<path d="M42 ' +
      y +
      'H275" stroke="#d9e0e5"/><text x="2" y="' +
      (y + 3) +
      '" fill="#677581" font-size="10">' +
      v.toFixed(2) +
      '</text>'
  }
  for (let i = 0; i < 5; i++)
    svg +=
      '<text x="' + px(i) + '" y="126" fill="#677581" font-size="10" text-anchor="middle">' + (i === 0 ? 'Start' : 'Round ' + i) + '</text>'
  for (const m of ['Shuffle', 'Guided']) {
    const line = block.frames[m].slice(0, generation + 1)
    svg +=
      '<polyline fill="none" stroke="' +
      chartColors[m] +
      '" stroke-width="2" points="' +
      line.map((r, i) => px(i) + ',' + py(r.validation)).join(' ') +
      '"/>'
    line.forEach(
      (r, i) =>
        (svg +=
          '<circle cx="' +
          px(i) +
          '" cy="' +
          py(r.validation) +
          '" r="' +
          (m === arm() ? 4 : 2.6) +
          '" fill="' +
          chartColors[m] +
          '"><title>' +
          m +
          ' · Round ' +
          i +
          ' · ' +
          fmt(r.validation) +
          '</title></circle>'),
    )
  }
  $('curve').innerHTML =
    svg +
    '</svg><div class="linekey">' +
    Object.entries(chartColors)
      .map(([k, c]) => '<span style="color:' + c + '">' + k + '</span>')
      .join('') +
    '</div>'
}
function controls() {
  const has = !!block
  const done = generation === 4 && elapsed >= 10
  $('play').textContent = playing ? 'Pause' : done ? 'Replay' : 'Play'
  $('play').disabled = busy || !has
  $('next').disabled = busy || !has || generation >= 4
  $('next').textContent =
    live && has && generation === history().length - 1 && generation < 4
      ? 'Train next →'
      : 'Next round →'
  $('generations').innerHTML = Array.from(
    { length: 5 },
    (_, i) =>
      '<button data-g="' +
      i +
      '" aria-pressed="' +
      (has && generation === i) +
      '" ' +
      (!has || i >= history().length || busy ? 'disabled' : '') +
      '>' +
      (i === 0 ? 'Start' : 'Round ' + i) +
      '</button>',
  ).join('')
  for (const id of ['policy', 'group', 'new', 'world', 'practice', 'archive']) $(id).disabled = busy
}
function display() {
  const r = current()
  $('version').textContent =
    (live ? 'Practice' : 'Case ' + (1 + Number($('world').value))) + ' / Round ' + generation + ' / ' + arm()
  $('error').textContent = fmt(r.validation)
  chart()
  const verdict = generation === 0 ? 'Start' : r.accepted ? 'Kept' : 'Discarded'
  const why =
    generation === 0
      ? 'The first model uses eight measurements per tile.'
      : (arm() === 'Guided' ? 'Chosen from past errors. ' : 'Chosen at random. ') +
        'New error ' +
        fmt(r.trial) +
        ' against ' +
        fmt(history()[generation - 1].validation) +
        '. ' +
        (r.accepted ? 'Error fell by at least 1%.' : 'Kept the previous model.')
  $('review').innerHTML = '<strong>' + verdict + ' · ' + r.proposed + '</strong><p>' + why + '</p>'
  const w = study.events[$('world').value]
  $('timing').textContent = live
    ? 'Fit ' +
      results[generation].cpuWallMs[arm()].toFixed(2) +
      ' ms · batch ' +
      results[generation].elapsedMs.toFixed(2) +
      ' ms'
    : 'Training time · ' + (w.end - w.start).toFixed(1) + ' ms for this case'
  $('history').innerHTML = history()
    .map(
      (v, i) =>
        '<button class="' +
        (generation === i ? 'chosen' : '') +
        '" data-g="' +
        i +
        '"><span>' +
        (i === 0 ? 'Start' : 'Round ' + i) +
        '</span><span>' +
        v.proposed +
        '</span><span>' +
        (i ? (v.accepted ? 'Kept' : 'Discarded') : 'Start') +
        '</span><span>' +
        fmt(v.trial) +
        '</span></button>',
    )
    .join('')
  $('card').innerHTML =
    '<p>Active model · ' +
    r.parameters +
    ' learned values · ' +
    ['Linear', ...r.groups].join(' + ') +
    '</p><code>Active ' +
    r.incumbent +
    '</code><code>Trial ' +
    r.id +
    '</code>' +
    (generation
      ? '<p>How closely each change matched earlier training errors</p>' +
        table(
          ['Pattern type', 'Match strength'],
          Object.entries(r.diagnosis)
            .sort((a, b) => b[1] - a[1])
            .map(([k, v]) => [k, fmt(v)]),
        )
      : '')
  $('download').hidden = !live
  if (url) URL.revokeObjectURL(url)
  if (live) {
    const models = results.slice(0, generation + 1).map((s) => s.models[arm()])
    url = URL.createObjectURL(
      new Blob([JSON.stringify({ domain: 'optical-tiles', arm: arm(), run: session.run, models }, null, 2)], {
        type: 'application/json',
      }),
    )
    $('download').href = url
  }
  $('explain').textContent = live
    ? 'Each round trains both strategies locally. The chart shows average error on check tiles.'
    : 'Play follows the top-ranked tile each round. Select any tile to pause and inspect it.'
  inspect(r.order[0], false)
  controls()
}
function inspect(i, manual) {
  if (!block || busy) return
  if (manual) playing = false
  elapsed = manual && reduced ? 10 : 0
  event = {
    plate: plate(i),
    station: arm() === 'Guided' ? 'A' : 'B',
    start: 0,
    end: 10,
    value: block.tiles[i][8],
    index: i,
  }
  $('probe').textContent = event.plate + ' / Scanner ' + event.station
  $('tray').innerHTML = block.tiles
    .map(
      (row, k) =>
        '<button data-tile="' +
        k +
        '" aria-pressed="' +
        (i === k) +
        '" title="Rank ' +
        (1 + current().order.indexOf(k)) +
        '"><svg viewBox="0 0 42 30" aria-hidden="true">' +
        row
          .slice(0, 8)
          .map(
            (v, j) =>
              '<rect fill="currentColor" x="' +
              (2 + 5 * j) +
              '" y="' +
              (14 - 11 * v) +
              '" width="3" height="' +
              (15 + 11 * v) +
              '"/>',
          )
          .join('') +
        '</svg>' +
        plate(k) +
        '</button>',
    )
    .join('')
  $('readings').innerHTML = table(
    ['Channel', 'Prediction', '90% range', 'Simulated'],
    names.map((n, k) => [
      n,
      fmt(current().prediction[i][k]),
      '±' + fmt(current().band[k]),
      fmt(block.tiles[i][8 + k]),
    ]),
  )
  $('probeText').textContent =
    'Rank ' +
    (1 + current().order.indexOf(i)) +
    ' of 8 by lowest predicted reading. These example tiles are separate from the training and test data.'
  controls()
}
async function fit(first) {
  const body = first
    ? { domain: 'optical-tiles', group: $('group').value }
    : { token: session.token, generation: generation + 1 }
  if (!['127.0.0.1', 'localhost'].includes(location.hostname)) throw Error('Local only')
  const result = await json('http://127.0.0.1:8766/training/' + (first ? 'start' : 'advance'), body)
  session = result
  results.push(result)
  if (first) block = { tiles: result.tiles, frames: { Guided: [], Shuffle: [] } }
  for (const k of Object.keys(block.frames)) block.frames[k].push(result.frames[k])
}
function failure() {
  playing = false
  $('message').hidden = false
  $('message').textContent = live
    ? 'Training is unavailable. Select Recorded run to watch a replay.'
    : 'Could not load the selected record.'
}
async function load(b) {
  if (busy) return
  const version = ++serial
  live = b
  playing = false
  busy = true
  generation = 0
  session = null
  block = null
  results = []
  event = null
  $('archive').setAttribute('aria-pressed', !b)
  $('practice').setAttribute('aria-pressed', b)
  $('new').hidden = !b
  $('worldLabel').hidden = b
  $('message').hidden = true
  $('download').hidden = true
  for (const id of [
    'review',
    'timing',
    'curve',
    'history',
    'tray',
    'readings',
    'probeText',
    'probe',
    'card',
    'explain',
  ])
    $(id).replaceChildren()
  $('error').textContent = '—'
  $('version').textContent = b ? 'Fitting baselines' : 'Reading archive'
  controls()
  try {
    if (b) await fit(true)
    else block = (await json('/lab/training/' + $('world').value + '.json'))[$('group').value]
    if (version !== serial) return
    busy = false
    display()
  } catch {
    failure()
    $('version').textContent = 'Offline'
  } finally {
    busy = false
    controls()
    queue()
  }
}
async function advance() {
  if (!block || busy || generation >= 4) return
  if (generation + 1 >= history().length) {
    busy = true
    controls()
    $('timing').textContent = 'Training both models…'
    try {
      await fit(false)
    } catch {
      failure()
      return
    } finally {
      busy = false
      controls()
    }
  }
  generation++
  display()
}
function jump(index) {
  if (busy || !block || index >= history().length) return
  playing = false
  generation = index
  display()
}
function tick(now) {
  const dt = Math.min(0.15, (now - (prior || now)) / 1000)
  prior = now
  if (event && !busy) {
    if (playing || (!reduced && event.once)) elapsed = Math.min(10, elapsed + dt * 4)
    const stage =
      elapsed < 1
        ? 'Starting scan'
        : elapsed < 2
          ? 'Retrieve'
          : elapsed < 4
            ? 'In transit'
            : elapsed < 5
              ? 'Load'
              : elapsed < 7
                ? 'Inspect'
                : elapsed < 10
                  ? 'Return'
                  : 'Stored'
    const text = event.plate + ' · ' + stage
    if ($('activity').textContent !== text) $('activity').textContent = text
    if (elapsed >= 10 && playing) {
      if (generation < 4) advance()
      else {
        playing = false
        controls()
      }
    }
  } else $('activity').textContent = busy ? (live ? 'Computing…' : 'Reading…') : 'Ready'
  lab?.draw(elapsed < 10 ? event : null, elapsed)
  requestAnimationFrame(tick)
}
function compare() {
  const d = study.summary[$('condition').value],
    c = d.paired.Shuffle
  $('difference').textContent =
    'Guided made smaller errors than Shuffle in ' + c.wins + ' of 32 cases. ' +
    (c.ties ? c.ties + ' tied.' : '')
  $('errorInterval').textContent =
    'Average error difference (Guided minus Shuffle) ' + sign(c.delta) +
    ' · 95% confidence range ' + sign(c.low) + ' to ' + sign(c.high) + '.'
  const max = Math.max(...Object.values(d.overall).map((x) => x.mae))
  $('results').innerHTML = table(
    ['Model', 'Average error ↓', 'Top 10 matches', 'Inside 90% range', '± range'],
    ['Linear', 'G1', 'G2', 'G3', 'Guided', 'Shuffle', 'Full'].map((k) => {
      const v = d.overall[k]
      return [
        k === 'Guided'
          ? 'Guided · Round 4'
          : k === 'Shuffle'
            ? 'Shuffle · Round 4'
            : k.startsWith('G')
              ? 'Guided · Round ' + k.slice(1)
              : k,
        fmt(v.mae) + '<i style="width:' + (100 * v.mae) / max + '%"></i>',
        v.hits.toFixed(2),
        (100 * v.coverage).toFixed(1) + '%',
        fmt(v.radius),
      ]
    }),
  )
}
function queue() {
  const extent = Math.max(...study.events.map((w) => w.end))
  $('queue').innerHTML = [0, 1]
    .map(
      (lane) =>
        '<div><span class="num">Run ' +
        (1 + lane) +
        '</span><div class="lane">' +
        study.events
          .map((w, i) =>
            w.lane === lane
              ? '<button aria-label="Inspect case ' +
                (i + 1) +
                '" title="Case ' +
                (i + 1) +
                ' · ' +
                (w.end - w.start).toFixed(1) +
                ' ms" data-world="' +
                i +
                '" class="' +
                (!live && +$('world').value === i ? 'active' : '') +
                '" style="left:' +
                (100 * w.start) / extent +
                '%;width:' +
                (100 * (w.end - w.start)) / extent +
                '%">' +
                (i + 1) +
                '</button>'
              : '',
          )
          .join('') +
        '</div></div>',
    )
    .join('')
  $('workers').textContent =
    '32 cases · 704 model fits · ' +
    (extent / 1000).toFixed(2) +
    ' seconds including setup and data generation. Select a case to replay it. Verification time is excluded.'
}
for (const id of ['generations', 'history'])
  $(id).onclick = (e) => {
    const b = e.target.closest('[data-g]')
    if (b) jump(+b.dataset.g)
  }
$('queue').onclick = (e) => {
  if (!busy && e.target.dataset.world) {
    $('world').value = e.target.dataset.world
    load(false)
    $('train').scrollIntoView()
  }
}
$('tray').onclick = (e) => {
  const b = e.target.closest('[data-tile]')
  if (b && !busy) {
    inspect(+b.dataset.tile, true)
    event.once = true
  }
}
$('play').onclick = () => {
  if (!playing && generation === 4 && elapsed >= 10) jump(0)
  playing = !playing
  event.once = false
  controls()
}
$('next').onclick = () => {
  playing = false
  advance()
}
$('policy').onchange = () => jump(generation)
$('group').onchange = $('world').onchange = () => load(live)
$('archive').onclick = () => load(false)
$('practice').onclick = $('new').onclick = () => load(true)
$('condition').onchange = compare
$('focus').onchange = () => lab?.focus($('focus').value)
$('reset').onclick = () => {
  $('focus').value = 'Overview'
  lab?.reset()
}
$('seal').textContent = 'Source fingerprint ' + study.source + ' · Results fingerprint ' + study.seal
compare()
lab = await createDisplay($('room'), '3D simulation')
await load(false)
requestAnimationFrame(tick)

function transferTable(report) {
  const selected = $('transferCondition').value
  const rows = report.summary[selected]
  const ordinary = report.summary.Ordinary
  const passed = ordinary.Start.high < 0 && ordinary.Exchanged.high < 0
  const titles = {
    Start: 'Initial rule',
    After16: '16 cases',
    After64: '64 cases',
    After256: '256 cases',
    Exchanged: 'Swapped feedback',
    Random: 'Random order',
  }
  $('transferTable').innerHTML = table(
    [
      'Training history',
      'Average error ↓',
      'Final minus reference',
      '95% confidence range',
      'Final better / worse',
    ],
    Object.entries(titles).map(([arm, title]) => {
      const row = rows[arm]
      return arm === 'After256'
        ? [title, fmt(row.mae), 'Final model', '—', '—']
        : [
            title,
            fmt(row.mae),
            row.delta.toFixed(5),
            row.low.toFixed(5) + ' to ' + row.high.toFixed(5),
            row.better + ' / ' + row.worse,
          ]
    }),
  )
  $('transferVerdict').textContent =
    (passed ? 'Both primary tests passed.' : 'The primary test for learning did not pass.') +
    ' Only ordinary cases count toward this result. Shift and Noise show what happens when conditions change.'
  $('transferData').hidden = false
  research(report, table)
  $('transferCondition').onchange = () => transferTable(report)
}
async function updateProgress() {
  const panel = $('progress')
  try {
    const report = await json('/lab/training/transfer.json')
    if (report.summary) {
      transferTable(report)
      panel.textContent =
        'Verified study · ' +
        report.lineages +
        ' independent training histories · ' +
        report.worlds +
        ' new cases per history and test environment.'
      return
    }
    if (!['127.0.0.1', 'localhost'].includes(location.hostname)) throw Error('loopback only')
    const state = await json('http://127.0.0.1:8766/training/status', {})
    panel.innerHTML =
      Object.entries(state.phases)
        .map(
          ([phase, s]) =>
            '<div><span>' +
            (phase === 'learn' ? 'Training' : 'Transfer') +
            '</span><progress value="' +
            s.done +
            '" max="' +
            s.total +
            '"></progress><span class="num">' +
            s.done +
            ' / ' +
            s.total +
            (s.sealed ? ' · sealed' : '') +
            '</span></div>',
        )
        .join('') +
      '<p class="caption">Local records · refreshed ' +
      new Date().toLocaleTimeString() +
      '. Only verified results appear here.</p>'
  } catch {
    panel.textContent = 'We couldn’t load verified results for the test on new cases.'
  }
  window.setTimeout(updateProgress, 30000)
}
updateProgress()

// Retrospective only. No ranking row is sent to the practice API.
async function enableComparisons() {
  const report = await json('/lab/training/comparisons.json')
  if (report.seal !== study.seal) throw Error('Study version mismatch')
  const world = $('inspectWorld')
  for (let i = 0; i < 32; i++) world.add(new Option(String(i + 1).padStart(2, '0'), i))
  function render(reset = false) {
    const ref = $('reference').value,
      d = report.results[$('condition').value]
    const n = d.counts[ref]
    const pts = d.rows.map(({ metrics: m, world: i }) => ({
      i,
      x: m.Guided.mae - m[ref].mae,
      y: m.Guided.hits - m[ref].hits,
    }))
    const reversed = (p) => p.x < -report.tolerance && p.y < 0
    if (reset) world.value = String(pts.find(reversed)?.i ?? 0)
    const idx = Number(world.value)
    const max = Math.max(0.0001, ...pts.map((p) => Math.abs(p.x))) * 1.1
    const h = Math.max(1, ...pts.map((p) => Math.abs(p.y))) + 1
    const x0 = 302,
      y0 = 133
    let svg =
      '<svg viewBox="0 0 580 292" role="img" aria-label="Horizontal axis, test error difference. Vertical axis, change in top 10 matches.">' +
      '<rect x="54" y="15" width="496" height="236" fill="#f7f9fa"/>' +
      '<rect x="54" y="133" width="248" height="118" fill="#fff3e7"/>' +
      '<path d="M54 133H550 M302 15V251" stroke="#9faab5" stroke-dasharray="3 3"/>'
    for (const i of [-1, 0, 1]) {
      svg +=
        '<text x="' +
        (x0 + 248 * i) +
        '" y="268" text-anchor="middle">' +
        (max * i).toFixed(max < 0.01 ? 4 : 3) +
        '</text>'
      svg += '<text x="44" y="' + (y0 - 118 * i + 4) + '" text-anchor="end">' + i * h + '</text>'
    }
    svg +=
      '<text x="302" y="290" text-anchor="middle">Change in average error</text><text transform="translate(14 133) rotate(-90)" text-anchor="middle">Change in top 10 matches</text>'
    for (const p of [...pts.filter((p) => p.i !== idx), pts[idx]]) {
      const selected = p.i === idx
      svg +=
        '<circle data-point="' +
        p.i +
        '" class="' +
        (selected ? 'highlight' : '') +
        '" cx="' +
        (x0 + (p.x / max) * 248) +
        '" cy="' +
        (y0 - (p.y / h) * 118) +
        '" r="' +
        (selected ? 6 : 4.5) +
        '" fill="' +
        (reversed(p) ? '#c3661e' : '#155ac3') +
        '"><title>Case ' +
        (1 + p.i) +
        ' · ' +
        p.x.toFixed(5) +
        ' average error · ' +
        p.y +
        ' matches</title></circle>'
    }
    $('scatter').innerHTML = svg + '</svg>'
    $('crossings').textContent =
      'Guided lowered error in ' +
      n.better +
      ' of 32 cases. Of those, ' +
      n.reversed +
      ' found fewer top 10 tiles, ' +
      n.gain +
      ' found more and ' +
      (n.better - n.gain - n.reversed) +
      ' tied.'
    const m = d.rows[idx].metrics
    $('selectedComparison').innerHTML = table(
      ['Case ' + (idx + 1), 'Average error', 'Top 10 matches'],
      ['Guided', ref].map((k) => [k === 'G3' ? 'Guided · Round 3' : k, m[k].mae.toFixed(5), m[k].hits + ' / 10']),
    )
    $('openWorld').disabled = false
  }
  $('scatter').onclick = (e) => {
    const point = e.target.closest('[data-point]')
    if (point) {
      world.value = point.dataset.point
      render()
    }
  }
  world.onchange = () => render()
  $('reference').onchange = () => render(true)
  $('condition').addEventListener('change', () => render(true))
  $('openWorld').onclick = async () => {
    if (busy) return
    $('world').value = world.value
    $('policy').value = 'Guided'
    $('group').value = $('condition').value === 'Noise' ? 'noise' : 'signal'
    await load(false)
    if (block) jump(4)
    $('train').scrollIntoView()
  }
  render(true)
}
enableComparisons().catch(() => {
  $('crossings').textContent = 'We couldn’t load the comparison for these cases.'
  $('openWorld').disabled = true
})
