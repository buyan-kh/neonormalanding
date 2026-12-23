// Render the verified aggregate. This module has no access to live practice state.
const el = (id) => document.getElementById(id)
const names = ['Blind', 'Uniform', 'Static', 'Adaptive']
const palette = getComputedStyle(document.documentElement)
const colors = ['#566872', '#a54d13', palette.getPropertyValue('--navy').trim(), palette.getPropertyValue('--blue').trim()]
const number = (x, digits = 5) => x.toFixed(digits).replace('-', '−')
const percent = (x) => number(100 * x, 2) + '%'
const effect = (x) => (x > 0 ? '+' : '') + number(x, 6)
const metrics = {
  mae: 'Mean absolute error ↓',
  axis: 'Exact diagnosis ↑',
  hits: 'Hits out of ten ↑',
  coverage: 'Band coverage',
  brier: 'Confidence Brier loss ↓',
}
function node(tag, label) {
  const n = document.createElement(tag)
  n.textContent = label
  return n
}
function chart(rows, metric) {
  const svg = el('values')
  svg.replaceChildren()
  function add(tag, attributes, content) {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag)
    Object.entries(attributes).forEach(([k, v]) => n.setAttribute(k, String(v)))
    if (content !== undefined) n.textContent = content
    svg.append(n)
    return n
  }
  const rate = ['axis', 'coverage'].includes(metric)
  const f = (v) => (rate ? number(100 * v, 1) + '%' : number(v, metric === 'hits' ? 2 : 3))
  const curves = names.map((n) => rows[n].map((r) => r[metric]))
  const upper = Math.max(...curves.flat())
  const limit = rate ? 1 : Math.max(0.01, Math.ceil(upper * 20) / 20)
  const y = (v) => 234 - (210 * v) / limit
  const x = (j) => 74 + j * 124
  add('title', {}, metrics[metric] + ' over four checks by policy')
  for (let j = 0; j < 5; j++) {
    const py = y((limit * j) / 4)
    add('line', { x1: 66, y1: py, x2: 588, y2: py, stroke: '#e0e6e8' })
    add('text', { x: 56, y: py + 4, 'text-anchor': 'end', fill: '#55646d' }, f((limit * j) / 4))
    add(
      'text',
      { x: x(j), y: 257, 'text-anchor': 'middle', fill: '#55646d' },
      j === 0 ? 'Start' : j === 1 ? '1 check' : j + ' checks',
    )
  }
  curves.forEach((values, i) => {
    const color = colors[i]
    add('polyline', {
      points: values.map((v, j) => [x(j), y(v)].join(',')).join(' '),
      stroke: color,
      'stroke-width': i === 3 ? 3 : 2,
      'stroke-dasharray': i === 0 ? '5 4' : i === 2 ? '2 3' : 'none',
      fill: 'none',
    })
    values.forEach((v, j) => {
      const dot = add('circle', { cx: x(j), cy: y(v), r: 4, fill: 'white', stroke: color, 'stroke-width': 2 })
      const label = document.createElementNS(svg.namespaceURI, 'title')
      label.textContent = names[i] + ' · ' + j + ' checks · ' + f(v)
      dot.append(label)
    })
  })
}
function render(summary) {
  const stratum = el('subset').value
  const rows = summary[stratum]
  const comparator = el('baseline').value
  const [estimate, lo, hi] = rows[comparator][4].adaptiveMinus
  const primary = stratum === 'Pooled' && comparator === 'Uniform'
  el('estimand').textContent =
    (primary
      ? 'Primary comparison'
      : stratum === 'Pooled' && comparator === 'Static'
        ? 'Secondary comparison'
        : 'Descriptive comparison') + ' · average error'
  el('contrast').textContent = effect(estimate)
  el('interval').textContent = 'Paired 95% interval [' + effect(lo) + ', ' + effect(hi) + ']'
  el('interpret').textContent =
    'Adaptive minus ' +
    comparator +
    ' after four checks. ' +
    (hi < 0
      ? 'Adaptive had lower error.'
      : lo > 0
        ? 'Adaptive had higher error.'
        : 'The interval includes zero.') +
    (comparator === 'Blind' ? ' Blind used no checks.' : '')
  chart(rows, el('measure').value)
  const stage = Number(el('turns').value)
  const body = el('finalRows')
  body.replaceChildren()
  for (const name of names) {
    const x = rows[name][stage]
    const tr = document.createElement('tr')
    if (name === 'Adaptive') tr.className = 'em'
    for (const v of [
      name,
      number(x.mae),
      percent(x.axis),
      number(x.hits, 3),
      percent(x.coverage),
      number(x.brier),
      percent(summary.Stable[name][stage].alarm),
      percent(summary.Flipped[name][stage].miss),
    ])
      tr.append(node('td', v))
    body.append(tr)
  }
}
function recovery(data) {
  const format = (n) => n.toLocaleString('en-US')
  const { arms, paired } = data[el('subset').value]
  const a = arms.Adaptive
  el('common').textContent =
    'Adaptive and Static started with the same ' +
    format(a.firstWrong) +
    ' incorrect diagnoses across ' +
    format(a.cases) +
    ' simulated scanners. Here is the share corrected by the fourth check.'
  const bars = el('fixbars')
  bars.replaceChildren()
  for (const name of ['Static', 'Adaptive']) {
    const row = node('div', '')
    const value = arms[name]
    const rate = value.corrected / value.firstWrong
    const track = node('span', '')
    const fill = node('i', '')
    fill.style.width = 100 * rate + '%'
    track.append(fill)
    row.append(node('span', name), track, node('span', format(value.corrected) + ' · ' + percent(rate)))
    bars.append(row)
  }
  const table = el('cohorts')
  table.replaceChildren()
  for (const which of ['firstWrong', 'firstRight']) {
    const tr = node('tr', '')
    tr.append(node('td', which === 'firstWrong' ? 'Wrong' : 'Right'))
    for (const k of ['bothRight', 'onlyAdaptive', 'onlyStatic', 'bothWrong'])
      tr.append(node('td', format(paired[which][k])))
    table.append(tr)
  }
  el('confidence').textContent =
    'Adaptive changed a correct first diagnosis into an incorrect final one ' +
    format(a.introduced) +
    ' times. Among its ' +
    format(a.confident) +
    ' final decisions at or above 95% confidence, ' +
    format(a.confidentWrong) +
    ' were wrong.'
  el('recovery').hidden = false
}
async function load() {
  const response = await fetch('./training/orientation.json')
  if (!response.ok) throw Error('Missing summary')
  const study = await response.json()
  if (study.blocks !== 128 || study.pairs !== 128 || !study.values || !study.seal)
    throw Error('Incomplete summary')
  for (const option of Object.keys(metrics)) {
    el('measure').add(new Option(metrics[option], option))
  }
  for (const [i, n] of names.entries()) {
    const item = node('span', n)
    item.style.color = colors[i]
    item.prepend(document.createElement('i'))
    el('legend').append(item)
  }
  let extra
  fetch('./training/recovery.json')
    .then((r) => r.json())
    .then((data) => {
      if (data.values !== study.values || data.confidenceThreshold !== 0.95) return
      extra = data
      recovery(extra)
    })
    .catch(() => {
      el('recovery').hidden = true
    })
  el('study')
    .querySelectorAll('select')
    .forEach(
      (sel) =>
        (sel.onchange = () => {
          render(study.summary)
          if (extra) recovery(extra)
        }),
    )
  render(study.summary)
  el('study').hidden = false
  el('studyLink').hidden = false
}
load().catch(() => {
  el('study').replaceChildren(
    node('p', 'Measured summary unavailable. Practice and replay are independent of the study.'),
  )
  el('study').hidden = false
})
