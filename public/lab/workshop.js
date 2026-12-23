import { workshop } from './selector.js'
const get = (id) => document.getElementById(id)
const policy = ['Original', 'Learned', 'Swapped feedback']
const points = [...document.querySelectorAll('[data-point]')]
let source,
  model,
  running = false
const node = (tag, str) => {
  const item = document.createElement(tag)
  item.textContent = str
  return item
}
function current() {
  return Number(get('checkpoint').value)
}
function controls() {
  const n = model.trace.length
  get('trained').textContent = n + ' / 256 cases'
  get('teach').disabled = get('finishCourse').disabled = running || n >= 256
  get('resetCourse').disabled = running || n === 0
  get('checkpoint').disabled = running || !n
  for (const button of points) button.disabled = running || Number(button.dataset.point) > n
  get('checkpoint').max = n
  get('checkpoint').value = n
}
function show() {
  const n = current()
  const world = Number(get('exampleWorld').value)
  const paths = model.test(n, world)
  const arm = Number(get('credit').value)
  const decision = Number(get('whichMove').value)
  get('inspected').textContent = n + (n === 1 ? ' training case' : ' training cases')
  points.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.point) === n)))
  const info = get('courseFeedback')
  info.replaceChildren()
  if (n === 0) {
    info.append(
      node(
        'div',
        'Run one case to see how each strategy uses feedback.',
      ),
    )
  } else {
    info.append(node('span', 'Case ' + n + ' · feedback on the two changes'))
    for (const [i, step] of model.trace[n - 1].entries()) {
      const box = document.createElement('div')
      box.append(
        node(
          'strong',
          i +
            1 +
            '. ' +
            step.name +
            ' ' +
            (step.reward > 0 ? '+' : '') +
            (100 * step.reward).toFixed(2) +
            '%',
        ),
      )
      box.append(
        node(
          'span',
          (step.explored ? 'Explored' : 'Ranked first') + ' · ' + (step.accepted ? 'Retained' : 'Rejected'),
        ),
      )
      info.append(box)
    }
  }
  const table = get('proposals').tBodies[0]
  table.replaceChildren()
  paths.forEach((pair, j) => {
    const tr = node('tr', '')
    if (j === arm) tr.className = 'selected'
    tr.append(node('td', policy[j]))
    for (const move of pair) {
      const cell = node('td', move.name)
      if (!move.accepted) {
        cell.replaceChildren(node('s', move.name))
        cell.setAttribute('aria-label', move.name + ' rejected')
      }
      tr.append(cell)
    }
    tr.append(node('td', pair[1].active.toFixed(4)))
    table.append(tr)
  })
  const move = paths[arm][decision]
  get('exampleNote').textContent =
    'Starting average error on validation tiles ' +
    source.practice[world].base.toFixed(4) +
    '. ' +
    policy[arm] +
    ' tried ' +
    move.name +
    ' on the ' +
    (decision === 0 ? 'first' : 'second') +
    ' attempt. Its average error on validation tiles was ' +
    move.validation.toFixed(4) +
    ', so the model ' +
    (move.accepted ? 'kept' : 'rejected') +
    ' this revision.'
  get('rankLabel').textContent = policy[arm] + ' · ' + (decision === 0 ? 'first' : 'second') + ' ranking'
  const all = [...move.candidates].sort((a, b) => b.score - a.score)
  const max = Math.max(...all.map((c) => Math.abs(c.score)), 1e-12)
  const ranking = get('rankings')
  ranking.replaceChildren()
  for (const candidate of all) {
    const row = node('tr', '')
    if (candidate.name === move.name) row.className = 'selected'
    const bar = node('i', '')
    const length = (50 * Math.abs(candidate.score)) / max
    bar.style.width = length + '%'
    bar.style.left = (candidate.score < 0 ? 50 - length : 50) + '%'
    const track = node('div', '')
    track.append(bar)
    const cell = node('td', '')
    cell.append(track)
    row.append(node('td', candidate.name), cell, node('td', candidate.score.toFixed(4)))
    ranking.append(row)
  }
}
async function advance(count) {
  if (running || !model) return
  running = true
  try {
    const end = Math.min(256, model.trace.length + count)
    do {
      const stop = Math.min(end, model.trace.length + 16)
      while (model.trace.length < stop) model.step()
      controls()
      show()
      if (stop < end) await new Promise((resolve) => requestAnimationFrame(resolve))
    } while (model.trace.length < end)
  } finally {
    running = false
    controls()
  }
}
get('startCourse').onclick = async () => {
  get('startCourse').disabled = true
  try {
    const r = await fetch('./training/workshop.json')
    if (!r.ok) throw Error('Unavailable')
    source = await r.json()
    model = workshop(source)
    get('exampleWorld').replaceChildren()
    source.practice.forEach((_, i) => get('exampleWorld').add(new Option('Case ' + (i + 1), i)))
    get('startCourse').hidden = true
    get('work').hidden = false
    get('courseNote').textContent =
      'Use the slider to review past cases. Training resumes from the latest case.'
    controls()
    show()
  } catch {
    get('courseNote').textContent = 'Practice data unavailable. Try loading the cases again.'
    get('startCourse').disabled = false
  }
}
get('teach').onclick = () => advance(1)
get('finishCourse').onclick = () => advance(256)
get('resetCourse').onclick = () => {
  model.reset()
  controls()
  show()
}
get('checkpoint').oninput = show
for (const id of ['credit', 'whichMove', 'exampleWorld']) get(id).onchange = show
for (const b of points)
  b.onclick = () => {
    get('checkpoint').value = b.dataset.point
    show()
  }
