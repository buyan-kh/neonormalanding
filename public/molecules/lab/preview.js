import {period,phases,activity} from './clock.js'
const el=id=>document.getElementById(id)
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const labels=[el('sorting'),el('plates'),el('queue')]
const bar=el('progress').firstElementChild
let display,paused=motion.matches,visible=false,frame,last,time=0
function render(){
 const phase=time/period
 display.paint(phase)
 bar.style.transform='scaleX('+phase+')'
 if(labels[0])activity(phases(phase)).forEach((text,i)=>{
   if(labels[i].textContent!==text)labels[i].textContent=text
 })
}
function tick(now){
 const dt=Math.min(100,Math.max(0,now-last))
 last=now
 time=(time+dt*Number(el('speed').value))%period
 render()
 frame=requestAnimationFrame(tick)
}
function sync(){
 cancelAnimationFrame(frame)
 el('play').textContent=paused?'Play':'Pause'
 el('stage').textContent=paused?'Paused':'3 arms active'
 if(paused||!display||!visible||document.hidden)return
 last=performance.now()
 frame=requestAnimationFrame(tick)
}
el('play').onclick=()=>{paused=!paused;sync()}
el('reset').onclick=()=>{time=0;if(display)render();sync()}
document.addEventListener('visibilitychange',sync)
motion.addEventListener('change',()=>{paused=motion.matches;sync()})
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(el('room').parentElement)
async function start(){
 try{
   const {buildBench}=await import('./bench.js?v=3')
   display=buildBench(el('room'))
   display.paint(0)
   el('engine').textContent='3D simulation'
 }catch{
   const canvas=el('room').cloneNode(false)
   el('room').replaceWith(canvas)
   el('engine').textContent='2D simulation'
   const {diagram}=await import('./diagram.js?v=3')
   display=diagram(canvas)
 }
 el('play').disabled=false
 new ResizeObserver(()=>{display.size();render()}).observe(el('room'))
 render()
 sync()
}
start()
