// Read-only aggregate panels. Results load independently of interactive practice.
const $ = (id) => document.getElementById(id)
const labels = {
  Start: 'Initial rule',
  After256: 'Learned rule',
  Exchanged: 'Swapped feedback',
  Random: 'Random',
  Full: 'Full',
}
const decimal = (x) => x.toFixed(5)
const ci = ([x, lo, hi]) => decimal(x) + ' (' + decimal(lo) + ' to ' + decimal(hi) + ')'
const local = async (name) => {
  const res = await fetch('/lab/training/' + name + '.json', { cache: 'no-store' })
  if (!res.ok) throw Error('Report unavailable')
  return res.json()
}
const text = (x, y, label, anchor = 'middle') =>
  '<text x="' + x + '" y="' + y + '" text-anchor="' + anchor + '">' + label + '</text>'
const path = (d, color = '#d5dce4', width = 1) =>
  '<path fill="none" stroke="' + color + '" stroke-width="' + width + '" d="' + d + '"/>'
const dot = (x, y) => '<circle cx="' + x + '" cy="' + y + '" fill="#155ac3" r="4"/>'
function learning(payload) {
  const series = payload.conditions[$('transferCondition').value]
  const vals = series.means
  const min = Math.min(...vals),
    range = Math.max(1e-8, Math.max(...vals) - min)
  const px = (i) => 108 + 132 * i,
    py = (n) => 158 - (115 * (n - min)) / range
  let svg = '<svg viewBox="0 0 570 220" role="img" aria-label="Average error on new cases as training progresses">'
  for (const ratio of [0, 0.5, 1]) {
    const v = min + ratio * range
    svg += text(52, py(v) + 4, decimal(v), 'end') + path('M61 ' + py(v) + 'H538')
  }
  svg += path('M' + vals.map((v, i) => px(i) + ' ' + py(v)).join('L'), '#155ac3', 2)
  vals.forEach((v, i) => {
    svg +=
      dot(px(i), py(v)) +
      text(px(i), py(v) - 12, decimal(v)) +
      text(px(i), 184, ['Initial', '16 cases', '64 cases', '256 cases'][i])
  })
  $('trajectory').innerHTML = svg + '</svg>'
  $('curveNote').textContent =
    series.strict +
    ' of 128 histories improved at every stage. Each point averages all 128 histories. The vertical axis spans the observed means.'
  const c = series.changes
  $('editNote').textContent =
    'Compared with the initial rule, ' +
    c.neither.n +
    ' of 2,048 cases kept both choices. Only the first choice changed in ' +
    c.first.n +
    ', only the second in ' +
    c.second.n +
    ' and both in ' +
    c.both.n +
    '.'
  $('learningFigure').hidden = false
}
function shortlist(s) {
  const chance = 100 / 384
  const total = Math.round(s.cases * s.arms.After256.hits)
  const render = (n) => n.toLocaleString('en-US')
  $('listVerdict').textContent =
    (s.arms.After256.hits < chance ? 'Yes. ' : 'No. ') +
    'Across ' +
    render(s.cases) +
    ' cases the trained strategy recovered ' +
    render(total) +
    ' top 10 matches. A random selection would get about ' +
    render(Math.round(chance * s.cases)) +
    ' on average.'
  const data = [
    ['Learned · measured', s.arms.After256.hits],
    ['Initial · measured', s.arms.Start.hits],
    ['Random picks · expected', chance],
  ]
  const limit = Math.max(...data.map((row) => row[1]))
  const chart = $('listBars')
  chart.replaceChildren()
  for (const [name, value] of data) {
    const row = document.createElement('div')
    const bar = document.createElement('div')
    const fill = document.createElement('i')
    fill.style.width = (100 * value) / limit + '%'
    bar.append(fill)
    row.append(name, bar, decimal(value))
    chart.append(row)
  }
}
function stress(data, table) {
  const desc = {
    Pooled: 'All three conditions, weighted equally.',
    Interference: 'A repeating pattern changes the readings in ways the model hasn’t learned.',
    Mixing: 'The inputs interact in new ways and the readings level off at the extremes.',
    Shortcut:
      'A clue that worked during training points in the opposite direction on new tiles.',
  }
  const refresh = () => {
    const regime = $('stressMode').value
    const s = data.summary[regime]
    $('stressDescription').textContent = desc[regime]
    shortlist(s)
    $('stressTable').innerHTML = table(
      ['Strategy', 'Average error', 'Top 10 matches', 'Inside 90% range', '± range'],
      Object.entries(labels).map(([id, label]) => {
        const a = s.arms[id]
        return [
          label,
          decimal(a.mae),
          a.hits.toFixed(a.hits < 0.01 ? 5 : 2),
          (100 * a.coverage).toFixed(1) + '%',
          a.radius.toFixed(3),
        ]
      }),
    )
    $('stressNote').textContent =
      'Learned minus initial · average error ' +
      ci(s.arms.Start.errorContrast) +
      ' · top 10 matches ' +
      ci(s.arms.Start.hitContrast) +
      '. In ' +
      s.reversals +
      ' of ' +
      s.cases +
      ' cases, the learned rule lowered error but recovered fewer top 10 matches.'
  }
  $('stressMode').onchange = refresh
  $('stress').hidden = false
  refresh()
}
function timing(data, table) {
  const { mae, hits, effects } = data.summary
  const rows = {
    AA: 'Initial / Initial',
    LA: 'Learned / Initial',
    AL: 'Initial / Learned',
    LL: 'Learned / Learned',
    Energy: 'Size-weighted / Size-weighted',
  }
  $('crossTable').innerHTML = table(
    ['First / Second', 'Average error', 'Average top 10 matches'],
    Object.entries(rows).map(([k, v]) => [v, decimal(mae[k]), hits[k].toFixed(2)]),
  )
  const points = [effects.first, effects.second, effects.timing]
  const min = Math.min(0, ...points.map((a) => a[1])),
    max = Math.max(0, ...points.map((a) => a[2]))
  const x = (v) => 140 + (295 * (v - min)) / (max - min || 1)
  let svg =
    '<svg viewBox="0 0 540 175" role="img" aria-label="Effects of switching a strategy at each action">' +
    path('M' + x(0) + ' 14V143', '#8895a1')
  points.forEach(([v, lo, hi], i) => {
    const y = 32 + i * 44
    svg +=
      text(8, y + 4, ['First choice', 'Second choice', 'Second − first'][i], 'start') +
      path('M' + x(lo) + ' ' + y + 'H' + x(hi), '#155ac3', 2) +
      dot(x(v), y) +
      text(529, y + 4, decimal(v), 'end')
  })
  svg += text(140, 158, decimal(min)) + text(435, 158, decimal(max)) + '</svg>'
  $('crossoverPlot').innerHTML = svg
  $('timingResult').textContent =
    (effects.timing[1] > 0
      ? 'The learned rule helped more on the second choice.'
      : effects.timing[2] < 0
        ? 'The learned rule helped more on the first choice.'
        : 'The confidence range includes zero, so either choice could have helped more.') +
    ' Difference in gain ' +
    ci(effects.timing) +
    '.'
  $('timingStudy').hidden = false
}
let diagnostics
export function research(report, table) {
  diagnostics ??= local('learning')
  diagnostics
    .then((r) => {
      if (r.seal === report.seal) learning(r)
    })
    .catch(() => {
      $('learningFigure').hidden = true
    })
  for (const [name, render] of [
    ['stress', stress],
    ['timing', timing],
  ]) {
    local(name)
      .then((r) => {
        if (r.summary && r.seal && r.source) render(r, table)
      })
      .catch(() => {})
  }
}
