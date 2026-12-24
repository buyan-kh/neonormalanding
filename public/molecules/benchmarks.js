// Illustration from the main homepage. Each pair is [example score, example tokens].
// These values are independent of the molecular studies and must never be reported as measured results.
(() => {
  const models = [
    {"name":"GPT 6.2 Sol","color":"#41905a","points":[[[27.9,4608],[41.4,17664],[37.8,28416],[45,38400]],[[33.3,9064],[43.2,23072],[40.5,41200],[45,69216]],[[30.6,18320],[40.5,45800],[42.3,70532],[47.7,104424]],[[30.6,6838],[40.5,32086],[45,52600],[45,66802]]]},
    {"name":"GPT-6.3 Astra","color":"#125fbd","points":[[[66.6,2840],[70.2,17395],[78.3,35500],[86.4,66030]],[[63,8880],[75.6,24050],[73.8,37000],[79.2,51800]],[[71.1,9306],[79.2,24111],[81.9,42300],[86.4,82908]],[[71.1,23328],[76.5,48600],[72,80676],[79.2,120528]]]},
    {"name":"Kimi K3.1","color":"#7b48bd","points":[[[23.85,11760],[21.15,27440],[29.25,49000],[26.55,67620]],[[4.95,6650],[13.95,14350],[10.35,25200],[14.85,35000]],[[19.35,40320],[31.95,72000],[37.35,95040],[37.35,134640]],[[25.65,17360],[39.15,43680],[36.45,56000],[31.05,88480]]]},
    {"name":"Opus 5.6","color":"#cb4821","points":[[[42.3,8840],[56.7,26000],[63,52000],[64.8,70720]],[[45.9,26130],[43.2,45560],[58.5,67000],[64.8,108540]],[[54.9,10580],[63,46000],[70.2,79580],[68.4,125120]],[[40.5,10530],[63,39690],[56.7,64800],[58.5,81000]]]},
    {"name":"Muse Wonder","color":"#997307","points":[[[29.7,8930],[20.7,19740],[26.1,37130],[27,47000]],[[7.2,20650],[7.2,36580],[12.6,59000],[13.5,97940]],[[22.05,34500],[29.25,75000],[24.75,96750],[19.35,132000]],[[19.8,7560],[31.5,24780],[35.1,42000],[40.5,71820]]]},
    {"name":"Gemini 4","color":"#147bc2","points":[[[21.15,4880],[38.25,20130],[31.05,45750],[34.65,61000]],[[11.25,9600],[21.15,32640],[18.45,48000],[26.55,91680]],[[29.52,26600],[37.62,76000],[38.52,107920],[35.82,140600]],[[27,13600],[29.7,45050],[42.3,85000],[52.2,125800]]]},
    {"name":"Grok 4.7","color":"#5d447b","points":[[[21.15,5280],[27.45,16720],[20.25,31680],[28.35,44000]],[[20.25,26640],[15.75,52560],[13.95,72000],[17.55,120240]],[[16.38,11440],[25.38,33800],[30.78,52000],[30.78,95160]],[[34.65,24800],[36.45,62000],[28.35,87420],[40.95,137640]]]},
    {"name":"DeepSeek V4.1","color":"#167c8c","points":[[[17.55,17920],[24.75,34160],[26.55,56000],[27.45,98000]],[[4.95,4100],[14.85,19680],[11.25,31160],[13.05,41000]],[[31.95,41000],[28.35,82000],[37.35,112340],[35.55,144320]],[[28.35,9600],[23.85,28800],[33.75,64000],[30.15,76800]]]},
    {"name":"Fable 5.2","color":"#e65a2a","points":[[[58.5,11020],[69.3,31320],[70.2,58000],[76.5,103240]],[[54,19760],[63.9,47120],[65.7,76000],[61.2,136800]],[[54,7140],[70.2,51000],[80.1,84150],[78.3,141780]],[[51.3,6800],[61.2,20400],[57.6,43520],[65.7,68000]]]}
  ]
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
    const order = models.map((m,i) => ({i, y:100-m.points[t].at(-1)[0]})).sort((a,b)=>a.y-b.y)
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
  for (let score=0; score<=100; score+=20) {
    const grid = add(plot,'div','score-grid')
    grid.style.top = 100-score+'%'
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
      const path = data.map(([score],i)=>[100*i/3,100-score].join(',')).join(' ')
      line.innerHTML = `
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polyline points="${path}" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"/>
        </svg>
        <svg class="connector" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          <line x1="0" x2="100" y1="${100-data.at(-1)[0]}" y2="${labels[m]}" stroke="currentColor" vector-effect="non-scaling-stroke"/>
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
        dot.style.top = 100-score+'%'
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
