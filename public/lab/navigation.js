const menu = document.querySelector('.menu-toggle')
const links = document.getElementById('lab-links')

// Interactive replays and the browser workshop are self-contained. New sessions
// require the optional loopback services and must not target a visitor's machine.
if (!['localhost', '127.0.0.1'].includes(location.hostname)) {
  const practice = document.querySelector('#live, #practice')
  if (practice) practice.hidden = true
}

function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
  links.dataset.open = String(open)
}

menu.addEventListener('click', () => showMenu(links.dataset.open !== 'true'))
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && links.dataset.open === 'true') {
    showMenu(false)
    menu.focus()
  }
})
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target)) showMenu(false)
})
document.addEventListener('focusin', (event) => {
  if (!event.target.closest('header')) showMenu(false)
})

// A direct link to study methods should reveal the requested section, even on repeat visits.
function revealSection(hash) {
  if (!hash) return
  const section = document.getElementById(hash.slice(1))
  if (!section) return
  const fold = section.querySelector(':scope.folded > details')
  if (fold) fold.open = true
  for (let parent = section.closest('details'); parent; parent = parent.parentElement?.closest('details')) {
    parent.open = true
  }
}

links.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]')
  if (link) revealSection(link.hash)
})
window.addEventListener('hashchange', () => revealSection(location.hash))
revealSection(location.hash)

// The simulation and score tables load after the browser's initial fragment jump.
// Keep the requested section in view as those panels fill in, until the user takes over.
const initialTarget = document.getElementById(location.hash.slice(1))
if (initialTarget?.matches('main > section') && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
  const events = new AbortController()
  const observer = new ResizeObserver(() => {
    if (initialTarget.getClientRects().length) initialTarget.scrollIntoView({ behavior: 'instant' })
  })
  function stopAligning() {
    observer.disconnect()
    events.abort()
  }
  for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'hashchange', 'pagehide']) {
    window.addEventListener(event, stopAligning, { passive: true, signal: events.signal })
  }
  observer.observe(initialTarget)
  observer.observe(initialTarget.parentElement)
}
