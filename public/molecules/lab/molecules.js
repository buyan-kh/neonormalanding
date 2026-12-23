// Keep the counts and references available even if scripts are disabled.
const dots = document.querySelector('.dots')
const groups = document.querySelectorAll('.key dd')
groups.forEach((group, index) => {
  for (let i = 0; i < Number(group.textContent); i++) {
    const dot = document.createElement('i')
    dot.className = ['ames', 'joint', 'biogen'][index]
    dots.append(dot)
  }
})

const chart = document.querySelector('#coverage ul')
const controls = document.querySelector('#coverage .tabs')
const buttons = controls.querySelectorAll('button')
const rows = Array.from(chart.children, (row) => {
  const value = row.querySelector('span')
  const [measured, total] = value.textContent.split('/').map(Number)
  const strip = document.createElement('div')
  strip.className = 'strip'
  strip.setAttribute('aria-hidden', 'true')
  for (let i = 0; i < total; i++) strip.append(document.createElement('i'))
  value.before(strip)
  return { measured, total, value, strip }
})

function showCounts(missing) {
  chart.setAttribute('aria-label', missing ? 'Missing properties' : 'Measured properties')
  buttons.forEach((button, index) => button.setAttribute('aria-pressed', String(Boolean(index) === missing)))
  for (const { measured, total, value, strip } of rows) {
    value.textContent = (missing ? total - measured : measured) + ' / ' + total
    Array.from(strip.children).forEach((cell, i) => cell.classList.toggle('selected', (i >= measured) === missing))
  }
}

buttons[0].addEventListener('click', () => showCounts(false))
buttons[1].addEventListener('click', () => showCounts(true))
showCounts(false)
controls.hidden = false
