import {display} from './display.js'
import {names,makeCase,scan,nextScan,bigMiss} from './cases.js'

const el=id=>document.getElementById(id)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let index=0, variant=0, trial, logs, scene, current, guided, finished, frame, timer, start
const buttons=[...document.querySelectorAll('[data-test]')]
const values=()=>[...el('samples').querySelectorAll('button')]
function state(){
  const left=4-logs.length-(current?1:0)
  el('budget').textContent=left+' scan'+(left===1?'':'s')+' left'
  values().forEach(b=>{
    b.disabled=!!current||finished||guided||left===0||b.hasAttribute('data-read')
  })
  for(const b of el('call').elements) b.disabled=!!current||finished||guided||!logs.length
  el('skip').hidden=!current
  el('guide').disabled=guided&&!finished
}
function init(auto=false){
  cancelAnimationFrame(frame)
  clearTimeout(timer)
  current=null
  guided=auto
  finished=false
  trial=makeCase(index,variant)
  logs=[]
  el('call').reset()
  el('result').hidden=true
  el('movement').textContent='Ready'
  el('message').textContent='Choose a plate and a scanner in the table.'
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
  el('question').textContent=trial.question
  el('units').textContent=(index===0?'Amount dissolved per liter (micromoles)':'All values in '+trial.unit)+'  ·  One scan per reading'
  el('samples').innerHTML=names.map((name,i)=>'<tr><th scope="row">'+name+'</th>'+
    (i===3?'<td colspan="2">Reference · '+trial.reference+'</td>':trial.pairs[i].map(n=>'<td>'+n+'</td>').join(''))+
    ['A','B'].map(s=>'<td><button aria-label="Scan '+name+' on '+s+'" data-i="'+i+'" data-station="'+s+'">Scan</button></td>').join('')+'</tr>').join('')
  el('hint').textContent='N04 is a reference. A working scanner will always read '+trial.reference+' '+trial.unit+' for this plate.'
  scene?.draw(null,0)
  state()
  if (auto) run(nextScan(trial,logs))
}
function run(event){
  if(current||finished||logs.length===4) return
  current=event
  start=performance.now()
  el('message').textContent=guided ? logs.length===0?'First, check scanner A with the reference.':'Use the working scanner for '+event.plate+'.' : 'Moving '+event.plate+' to scanner '+event.station+'.'
  state()
  if(reduced.matches) complete()
  else frame=requestAnimationFrame(tick)
}
function tick(now){
  const t=Math.max(0,(now-start)/270)
  if(t>=current.end) return complete()
  scene?.draw(current,t)
  el('movement').textContent=(t<4?'Moving':t<7?'Reading':'Returning')+' '+current.plate+' · Scanner '+current.station
  frame=requestAnimationFrame(tick)
}
function complete(){
  if(!current)return
  cancelAnimationFrame(frame)
  const event=current
  current=null
  logs.push(event)
  const b=values().find(x=>+x.dataset.i===event.i && x.dataset.station===event.station)
  b.textContent=event.value
  b.setAttribute('aria-label',event.plate+' on '+event.station+' read '+event.value+' '+trial.unit)
  b.dataset.read=logs.length
  el('message').textContent=event.plate+' on '+event.station+' read '+event.value+' '+trial.unit+'.'+
    (event.i===3?(event.value===trial.reference?' Matches the reference.':' Does not match the reference.'):'')
  el('movement').textContent=logs.length===4?'Make your call':'Scan '+logs.length+' complete'
  scene?.draw(null,0)
  state()
  if(guided) timer=setTimeout(()=>{
    if(logs.length<4) return run(nextScan(trial,logs))
    el('sample').value=logs.slice(1).find(e=>bigMiss(trial.pairs[e.i],e.value)).plate
    el('fault').value=logs[0].value===trial.reference?'B':'A'
    finish()
  },850)
}
function finish(){
  if(finished||current||!logs.length)return
  finished=true
  state()
  const name=names[trial.miss], answer=el('sample').value, fault=el('fault').value
  const points=Number(name===answer)+Number(trial.fault===fault)
  el('movement').textContent='Case complete'
  el('score').textContent=guided?'How the rule solved it':points+' of 2 correct'
  el('why').textContent='Both predictions for '+name+' were at least 10× too '+(trial.pairs[trial.miss][0]>trial.truth[trial.miss]?'high':'low')+'. Scanner '+trial.fault+' read 10× too '+(trial.factor===10?'high':'low')+'. '+(guided?'The rule checked N04 first, then used the reliable scanner.':'You chose '+answer+' and scanner '+fault+'.')+(guided?' It used ':' You used ')+logs.length+' of 4 scans.'
  el('audit').innerHTML='<table><thead><tr><th>Plate</th><th>Predictions</th><th>Hidden value</th><th>Both missed?</th></tr></thead><tbody>'+
    trial.pairs.map((pair,i)=>'<tr><th>'+names[i]+'</th><td>'+pair.join(' / ')+'</td><td>'+trial.truth[i]+'</td><td>'+(bigMiss(pair,trial.truth[i])?'Yes':'No')+'</td></tr>').join('')+'</tbody></table>'
  el('result').hidden=false
  el('result').focus({preventScroll:true})
  el('result').scrollIntoView({block:'nearest'})
}
el('samples').onclick=e=>{
  const b=e.target.closest('button')
  if(b&&!b.disabled) run(scan(trial,+b.dataset.i,b.dataset.station))
}
el('skip').onclick=complete
el('call').onsubmit=e=>{e.preventDefault();finish()}
el('guide').onclick=()=>init(true)
el('startover').onclick=()=>init()
el('another').onclick=el('again').onclick=()=>{
  variant=(variant+1)%12
  init()
  el('assay').scrollIntoView({block:'nearest'})
  el('another').focus({preventScroll:true})
}
buttons.forEach((b,i)=>b.onclick=()=>{
  if(i===index)return
  index=i
  variant=0
  init()
})
init()
display(el('room'),'3D simulation').then(view=>{
  scene=view
  new ResizeObserver(()=>{if(!current)scene.draw(null,0)}).observe(el('room'))
  scene.draw(null,0)
})
