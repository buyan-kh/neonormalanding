// Illustrative scores scaled proportionally to a peak of 80%. Each pair is [example score, example tokens].
// These values are independent of the molecular studies and must never be reported as measured results.
(() => {
  const models = [
    {"name":"GPT 6.2 Sol","color":"#41905a","points":[[[25.83,4608],[38.33,17664],[35,28416],[41.67,38400]],[[30.83,9064],[40,23072],[37.5,41200],[41.67,69216]],[[28.33,18320],[37.5,45800],[39.17,70532],[44.17,104424]],[[28.33,6838],[37.5,32086],[41.67,52600],[41.67,66802]]]},
    {"name":"GPT-6.3 Astra","color":"#125fbd","points":[[[61.67,2840],[65,17395],[72.5,35500],[80,66030]],[[58.33,8880],[70,24050],[68.33,37000],[73.33,51800]],[[65.83,9306],[73.33,24111],[75.83,42300],[80,82908]],[[65.83,23328],[70.83,48600],[66.67,80676],[73.33,120528]]]},
    {"name":"Kimi K3.1","color":"#7b48bd","points":[[[22.08,11760],[19.58,27440],[27.08,49000],[24.58,67620]],[[4.58,6650],[12.92,14350],[9.58,25200],[13.75,35000]],[[17.92,40320],[29.58,72000],[34.58,95040],[34.58,134640]],[[23.75,17360],[36.25,43680],[33.75,56000],[28.75,88480]]]},
    {"name":"Opus 5.6","color":"#cb4821","points":[[[39.17,8840],[52.5,26000],[58.33,52000],[60,70720]],[[42.5,26130],[40,45560],[54.17,67000],[60,108540]],[[50.83,10580],[58.33,46000],[65,79580],[63.33,125120]],[[37.5,10530],[58.33,39690],[52.5,64800],[54.17,81000]]]},
    {"name":"Muse Wonder","color":"#997307","points":[[[27.5,8930],[19.17,19740],[24.17,37130],[25,47000]],[[6.67,20650],[6.67,36580],[11.67,59000],[12.5,97940]],[[20.42,34500],[27.08,75000],[22.92,96750],[17.92,132000]],[[18.33,7560],[29.17,24780],[32.5,42000],[37.5,71820]]]},
    {"name":"Gemini 4","color":"#147bc2","points":[[[19.58,4880],[35.42,20130],[28.75,45750],[32.08,61000]],[[10.42,9600],[19.58,32640],[17.08,48000],[24.58,91680]],[[27.33,26600],[34.83,76000],[35.67,107920],[33.17,140600]],[[25,13600],[27.5,45050],[39.17,85000],[48.33,125800]]]},
    {"name":"Grok 4.7","color":"#5d447b","points":[[[19.58,5280],[25.42,16720],[18.75,31680],[26.25,44000]],[[18.75,26640],[14.58,52560],[12.92,72000],[16.25,120240]],[[15.17,11440],[23.5,33800],[28.5,52000],[28.5,95160]],[[32.08,24800],[33.75,62000],[26.25,87420],[37.92,137640]]]},
    {"name":"DeepSeek V4.1","color":"#167c8c","points":[[[16.25,17920],[22.92,34160],[24.58,56000],[25.42,98000]],[[4.58,4100],[13.75,19680],[10.42,31160],[12.08,41000]],[[29.58,41000],[26.25,82000],[34.58,112340],[32.92,144320]],[[26.25,9600],[22.08,28800],[31.25,64000],[27.92,76800]]]},
    {"name":"Fable 5.2","color":"#e65a2a","points":[[[54.17,11020],[64.17,31320],[65,58000],[70.83,103240]],[[50,19760],[59.17,47120],[60.83,76000],[56.67,136800]],[[50,7140],[65,51000],[74.17,84150],[72.5,141780]],[[47.5,6800],[56.67,20400],[53.33,43520],[60.83,68000]]]}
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
