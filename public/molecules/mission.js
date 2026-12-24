(() => {
  // Keep bookmarks from the previous home working without advertising the archive.
  if (['#coverage', '#verification', '#finding', '#simulations'].includes(location.hash)) {
    location.replace('/oldui2' + location.search + location.hash)
    return
  }
  if (location.hash === '#approach') location.replace('#collaborate')

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const loop = document.querySelector('.research-loop')
  const wheel = loop.querySelector('.science-wheel')
  const controls = loop.querySelector('.loop-controls')
  const play = controls.querySelector('[data-play]')
  const steps = [...wheel.querySelectorAll('button')]
  const notes = [...loop.querySelectorAll('.step-notes > div')]
  const art = wheel.querySelector('img')
  const arc = wheel.querySelector('.sweep')
  const degrees = 360 / steps.length
  const duration = 5000
  let playing = !reduced.matches, visible = false
  let selected = 0, elapsed = 0, lastTime, frame

  const threads = wheel.querySelector('.threads')
  for (let i = 0; i < 24; i++) {
    const thread = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse')
    thread.setAttribute('rx', 154)
    thread.setAttribute('ry', 114)
    thread.setAttribute('transform', 'rotate(' + (180 * i / 24) + ')')
    threads.append(thread)
  }

  function paintArc() {
    arc.setAttribute('transform', 'rotate(' + ((selected + elapsed / duration) * degrees) + ')')
  }
  function select(index) {
    elapsed = 0
    selected = (index + steps.length) % steps.length
    steps.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === selected))
      notes[i].hidden = i !== selected
    })
    art.src = '/line/' + steps[selected].dataset.art + '.svg'
    paintArc()
  }
  function tick(time) {
    elapsed += time - (lastTime ?? time)
    lastTime = time
    if (elapsed >= duration) select(selected + 1)
    else paintArc()
    frame = requestAnimationFrame(tick)
  }
  function sync() {
    cancelAnimationFrame(frame)
    lastTime = undefined
    play.textContent = playing ? 'Pause' : 'Play'
    play.setAttribute('aria-label', (playing ? 'Pause' : 'Play') + ' research steps')
    loop.querySelector('.step-notes').setAttribute('aria-live', playing ? 'off' : 'polite')
    if (visible && playing && !document.hidden) frame = requestAnimationFrame(tick)
  }
  function choose(index) {
    playing = false
    sync()
    select(index)
  }
  steps.forEach((button, i) => button.addEventListener('click', () => choose(i)))
  controls.querySelector('[data-back]').onclick = () => choose(selected - 1)
  controls.querySelector('[data-forward]').onclick = () => choose(selected + 1)
  play.onclick = () => { playing = !playing; sync() }
  controls.hidden = false
  sync()
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  }).observe(wheel)
  document.addEventListener('visibilitychange', sync)
  reduced.addEventListener('change', () => { playing = !reduced.matches; sync() })

  // A forest emerging from small marks, inspired by the film. Render it only once.
  const forest = document.querySelector('.forest')
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    observer.disconnect()
    drawForest(forest)
    if (!reduced.matches) {
      forest.animate([{opacity: .1, filter: 'blur(8px)'}, {opacity: 1, filter: 'blur(0)'}],
        {duration: 1700, easing: 'ease-out'})
    }
  })
  observer.observe(forest)

  function drawForest(canvas) {
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const {width, height} = canvas
    let seed = 31
    const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
    const light = ctx.createRadialGradient(475, 221, 50, 475, 240, 520)
    light.addColorStop(0, '#e4f2ff')
    light.addColorStop(1, '#aacff4')
    ctx.fillStyle = light
    ctx.fillRect(0, 0, width, height)
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(472, 183, 59, 0, Math.PI * 2)
    ctx.fill()

    function pine(x, y, h) {
      const spread = h * (.12 + random() * .075)
      const rows = Math.ceil(5 + h / 18)
      ctx.beginPath()
      ctx.moveTo(x, y - h)
      for (const side of [-1, 1]) {
        for (let i = 1; i <= rows; i++) {
          const b = i / rows
          const size = side * spread * b * (.59 + .47 * random())
          const v = y - h + b * h * .91
          ctx.lineTo(x + size * .4, v - h / rows)
          ctx.lineTo(x + size, v)
          ctx.lineTo(x + size * .74, v - random() * h / rows * .3)
          ctx.lineTo(x + size * .83, v + h / rows * .18)
          ctx.lineTo(x + size * .17, v - h / rows * .46)
        }
        ctx.lineTo(x + side * .012 * h, y + h * .08)
        ctx.lineTo(x, y - h)
      }
      ctx.fill()
    }

    const ridges = ['#d2e6f7','#b5d4ee','#8bbce6','#619bcd','#337abb','#125395','#083e7c']
    ridges.forEach((ink, i) => {
      ctx.fillStyle = ink
      const ridge = x => 236 + 61 * i + 66 * Math.sin(x / 227 + i * .67)
        + 34 * Math.sin(x / 106 - i * .74) + 7 * Math.cos(x / 25) + 3 * Math.sin(x / 10)
      ctx.beginPath()
      ctx.moveTo(0, height)
      for (let x = 0; x <= width; x += 2) ctx.lineTo(x, ridge(x))
      ctx.lineTo(width, height)
      ctx.fill()
      const scale = 9 + 4.6 * i * i
      for (let x = 0; x < width; x += scale * (.04 + random() * .12)) {
        pine(x, ridge(x) + scale * .03, scale * (.38 + random() * .74))
      }
    })
    ctx.fillStyle = '#07316b'
    for (const [x,h] of [[31,325],[99,390],[180,318],[234,205],[752,235],[865,317],[931,435],[1000,370],[1040,299]]) {
      pine(x, height + 20, h)
    }

    // Feather the ink and stagger the dots to avoid stripes at phone resolutions.
    const layer = ctx.getImageData(0, 0, width, height)
    const pixels = layer.data
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const edge = Math.min(1, x / 138, (width - x) / 138, y / 105, (height - y) / 112)
        pixels[(y * width + x) * 4 + 3] = 192 * edge * edge * (3 - 2 * edge)
      }
    }
    ctx.putImageData(layer, 0, 0)
    ctx.fillStyle = '#084f9c'
    for (let y = 2; y < height; y += 4) {
      for (let x = 2; x < width; x += 4) {
        const i = (y * width + x) * 4
        const radius = (1 - pixels[i] / 255) * (1 + 1.5 * random())
        if (radius < .25) continue
        ctx.globalAlpha = pixels[i + 3] / 220
        ctx.beginPath()
        ctx.arc(x + 3 * random(), y + 3 * random(), radius, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
  }
})()
