// Illustration with scores scaled to 60% of the main homepage examples. Each pair is [example score, example tokens].
// These values are independent of the molecular studies and must never be reported as measured results.
(() => {
  const models = [
    {"name":"GPT 6.2 Sol","color":"#41905a","points":[[[16.74,4608],[24.84,17664],[22.68,28416],[27,38400]],[[19.98,9064],[25.92,23072],[24.3,41200],[27,69216]],[[18.36,18320],[24.3,45800],[25.38,70532],[28.62,104424]],[[18.36,6838],[24.3,32086],[27,52600],[27,66802]]]},
    {"name":"GPT-6.3 Astra","color":"#125fbd","points":[[[39.96,2840],[42.12,17395],[46.98,35500],[51.84,66030]],[[37.8,8880],[45.36,24050],[44.28,37000],[47.52,51800]],[[42.66,9306],[47.52,24111],[49.14,42300],[51.84,82908]],[[42.66,23328],[45.9,48600],[43.2,80676],[47.52,120528]]]},
    {"name":"Kimi K3.1","color":"#7b48bd","points":[[[14.31,11760],[12.69,27440],[17.55,49000],[15.93,67620]],[[2.97,6650],[8.37,14350],[6.21,25200],[8.91,35000]],[[11.61,40320],[19.17,72000],[22.41,95040],[22.41,134640]],[[15.39,17360],[23.49,43680],[21.87,56000],[18.63,88480]]]},
    {"name":"Opus 5.6","color":"#cb4821","points":[[[25.38,8840],[34.02,26000],[37.8,52000],[38.88,70720]],[[27.54,26130],[25.92,45560],[35.1,67000],[38.88,108540]],[[32.94,10580],[37.8,46000],[42.12,79580],[41.04,125120]],[[24.3,10530],[37.8,39690],[34.02,64800],[35.1,81000]]]},
    {"name":"Muse Wonder","color":"#997307","points":[[[17.82,8930],[12.42,19740],[15.66,37130],[16.2,47000]],[[4.32,20650],[4.32,36580],[7.56,59000],[8.1,97940]],[[13.23,34500],[17.55,75000],[14.85,96750],[11.61,132000]],[[11.88,7560],[18.9,24780],[21.06,42000],[24.3,71820]]]},
    {"name":"Gemini 4","color":"#147bc2","points":[[[12.69,4880],[22.95,20130],[18.63,45750],[20.79,61000]],[[6.75,9600],[12.69,32640],[11.07,48000],[15.93,91680]],[[17.712,26600],[22.572,76000],[23.112,107920],[21.492,140600]],[[16.2,13600],[17.82,45050],[25.38,85000],[31.32,125800]]]},
    {"name":"Grok 4.7","color":"#5d447b","points":[[[12.69,5280],[16.47,16720],[12.15,31680],[17.01,44000]],[[12.15,26640],[9.45,52560],[8.37,72000],[10.53,120240]],[[9.828,11440],[15.228,33800],[18.468,52000],[18.468,95160]],[[20.79,24800],[21.87,62000],[17.01,87420],[24.57,137640]]]},
    {"name":"DeepSeek V4.1","color":"#167c8c","points":[[[10.53,17920],[14.85,34160],[15.93,56000],[16.47,98000]],[[2.97,4100],[8.91,19680],[6.75,31160],[7.83,41000]],[[19.17,41000],[17.01,82000],[22.41,112340],[21.33,144320]],[[17.01,9600],[14.31,28800],[20.25,64000],[18.09,76800]]]},
    {"name":"Fable 5.2","color":"#e65a2a","points":[[[35.1,11020],[41.58,31320],[42.12,58000],[45.9,103240]],[[32.4,19760],[38.34,47120],[39.42,76000],[36.72,136800]],[[32.4,7140],[42.12,51000],[48.06,84150],[46.98,141780]],[[30.78,6800],[36.72,20400],[34.56,43520],[39.42,68000]]]}
  ]
  const axisMax = 80
  const scoreY = score => 100 * (1 - score / axisMax)
  const chart = document.querySelector('.suite figure')
  const plot = chart.querySelector('.score-plot')
  const tasks = [...chart.querySelectorAll('.task-axis button')]
  const output = chart.querySelector('output')
  const reset = chart.querySelector('figcaption button')
  const narrow = matchMedia('(max-width: 760px)')
  const columns = []
  const lines = []
  let task = null, model = null, pinned = null, hover = null

  // Spread crowded endpoint labels in score order without changing any point.
  function labelPositions(t) {
    const order = models.map((m,i) => ({i, y:scoreY(m.points[t].at(-1)[0])})).sort((a,b)=>a.y-b.y)
    const gap = 6.7
    const labels = []
    const blocks = []
    for (const [rank, entry] of order.entries()) {
      const block = {sum:entry.y-rank*gap, n:1}
      while (blocks.length && blocks.at(-1).sum/blocks.at(-1).n > block.sum/block.n) {
        const prev = blocks.pop()
        block.sum += prev.sum
        block.n += prev.n
      }
      blocks.push(block)
    }
    let rank = 0
    for (const {sum,n} of blocks) {
      const y = Math.max(4, Math.min(96-(order.length-1)*gap, sum/n))
      for (let i=0;i<n;i++,rank++) labels[order[rank].i] = y+rank*gap
    }
    return labels
  }

  function add(parent, tag, cls, text) {
    const el = document.createElement(tag)
    el.className = cls
    if (text) el.textContent = text
    if (tag === 'button') el.type = 'button'
    parent.append(el)
    return el
  }
  for (let score=0; score<=axisMax; score+=20) {
    const grid = add(plot,'div','score-grid')
    grid.style.top = scoreY(score)+'%'
    add(grid,'span','',String(score))
  }
  tasks.forEach((button,t) => {
    const labels = labelPositions(t)
    const col = add(plot,'div','score-column')
    columns.push(col)
    col.setAttribute('role','group')
    col.setAttribute('aria-label',button.textContent)
    button.onclick = () => {
      task = !narrow.matches && task===t ? null : t
      clearPoint()
    }
    models.forEach(({name,color,points},m) => {
      const data = points[t]
      const line = add(col,'div','score-line')
      line.style.color = color
      const path = data.map(([score],i)=>[100*i/3,scoreY(score)].join(',')).join(' ')
      line.innerHTML = `
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polyline points="${path}" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"/>
        </svg>
        <svg class="connector" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          <line x1="0" x2="100" y1="${scoreY(data.at(-1)[0])}" y2="${labels[m]}" stroke="currentColor" vector-effect="non-scaling-stroke"/>
        </svg>`
      const tag = add(line,'button','score-model',name)
      tag.style.top = labels[m]+'%'
      tag.onclick = () => { model = model===m ? null : m; clearPoint() }
      const row = {t,m,line,tag,buttons:[]}
      lines.push(row)
      data.forEach(([score,tokens],i) => {
        const dot = add(line,'button','score-point')
        row.buttons.push(dot)
        dot.style.left = 100*i/3+'%'
        dot.style.top = scoreY(score)+'%'
        const label = name+' · '+button.textContent+' · '+score+'% · '+tokens.toLocaleString('en-US')+' tokens'
        dot.setAttribute('aria-label',label)
        const point = {row,dot,label}
        dot.onpointerenter = e => { if(e.pointerType==='mouse') {hover=point; render()} }
        dot.onfocus = () => { if(dot.matches(':focus-visible')) {hover=point; render()} }
        dot.onpointerleave = dot.onblur = () => { if(hover===point) {hover=null; render()} }
        dot.onclick = () => { hover=null; pinned=pinned===point?null:point; render() }
        dot.onkeydown = event => {
          const {key} = event
          if (!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(key)) return
          event.preventDefault()
          const visible = lines.filter(matches)
          const j = visible.indexOf(row) + Number(key==='ArrowDown') - Number(key==='ArrowUp')
          const k = i + Number(key==='ArrowRight') - Number(key==='ArrowLeft')
          visible[(j+visible.length)%visible.length].buttons[(k+data.length)%data.length].focus()
        }
      })
    })
  })

  function selectedTask() { return narrow.matches ? task??0 : task }
  function matches(row) {
    const t = selectedTask()
    return (t===null || t===row.t) && (model===null || model===row.m)
  }
  function render() {
    const active = hover||pinned
    const t = selectedTask()
    const first = lines.find(matches)
    tasks.forEach((button,i) => {
      button.setAttribute('aria-pressed',String(i===t))
      columns[i].hidden = narrow.matches && t!==i
    })
    for (const row of lines) {
      const enabled = matches(row)
      const lit = active ? row===active.row : enabled
      row.line.classList.toggle('dim',!lit)
      row.line.classList.toggle('emphasis',lit && !!(active||model!==null||(!narrow.matches&&t!==null)))
      row.tag.setAttribute('aria-pressed',String(model===row.m))
      for (const dot of row.buttons) {
        dot.disabled = !enabled
        dot.tabIndex = dot===(active?.dot||first.buttons[0]) ? 0 : -1
        dot.setAttribute('aria-pressed',String(dot===pinned?.dot))
      }
    }
    const summary = [model===null ? models.length+' models' : models[model].name,
                     t===null ? tasks.length+' tasks' : tasks[t].textContent]
    if (!narrow.matches) summary.push(lines.filter(matches).length*4+' points')
    output.textContent = active?.label || summary.join(' · ')
    reset.disabled = model===null && !pinned && (task===null || (narrow.matches && task===0))
  }
  function clearPoint() { hover=pinned=null; render() }
  reset.onclick = () => { model=task=null; clearPoint() }
  chart.onkeydown = e => { if(e.key==='Escape') reset.onclick() }
  narrow.addEventListener('change',clearPoint)
  render()
  chart.hidden = false
})()
