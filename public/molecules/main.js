// Keep old homepage bookmarks for sections that only exist on the archived page.
if (location.pathname === '/' && ['#process', '#examples', '#vision', '#brief'].includes(location.hash)) {
  location.replace('/oldui1' + location.search + location.hash)
}

const video = document.querySelector('video')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
if (video) {
  const button = document.querySelector('.playback')
  let manual = motion.matches, visible = false
  function sync() {
    if (manual || !visible || document.hidden) video.pause()
    else video.play().catch(()=>{})
  }
  function update() {
    button.setAttribute('aria-label', (video.paused ? 'Play' : 'Pause')+' background video')
    button.querySelector('path').setAttribute('d',video.paused ? 'M4 2L14 8L4 14Z' : 'M4 2h3v12H4zM9 2h3v12H9z')
  }
  button.onclick = () => { manual = !video.paused; sync() }
  new IntersectionObserver(([entry])=>{ visible=entry.isIntersecting;sync() }).observe(video)
  video.onpause=video.onplaying=update
  document.addEventListener('visibilitychange',sync)
  motion.addEventListener('change',()=>{manual=motion.matches;sync()})
}
function switchView(key, render) {
  const buttons = [...document.querySelectorAll('[data-'+key+']')]
  if (!buttons.length) return
  function choose(btn) {
    buttons.forEach(item=>item.setAttribute('aria-pressed',String(item===btn)))
    render(btn.dataset[key])
  }
  buttons.forEach(btn=>btn.addEventListener('click',()=>choose(btn)))
  choose(buttons[0])
}
const matrix=document.querySelector('.dots-chart')
function sizeDots(){
  const wide=matrix.clientWidth>390
  const big=matrix.childElementCount>200
  const cols=big?(wide?45:33):(wide?22:17)
  matrix.style.setProperty('--n',cols)
  matrix.style.setProperty('--size',Math.min(matrix.clientWidth/cols*.63, big?(wide?5.6:4.4):10)+'px')
}
switchView('set', dataset=>{
  const [miss,count]=dataset==='aq' ? [230,718] : [24,132]
  document.querySelector('.stat strong').textContent=(100*miss/count).toFixed(1)+'%'
  document.querySelector('.stat span').textContent=miss+' of '+count+' cases'
  matrix.replaceChildren(...Array.from({length:count},(_,i)=>{
    const dot=document.createElement('i')
    if(i<miss) dot.className='miss'
    return dot
  }))
  sizeDots()
})
if(matrix) new ResizeObserver(sizeDots).observe(matrix)
switchView('pose', dataset=>{
  const [best,pick,note]=dataset==='bound'?
    [1.856,13.044,'We removed the molecule from its published complex before the search. The score missed a close fit.']:
    [2.896,3.314,'We used a protein measured on its own. This time the search never found a position within 2 Å.']
  document.querySelectorAll('.ruler b').forEach((el,i)=>el.textContent=[best,pick][i].toFixed(2)+' Å')
  document.querySelectorAll('.rail i').forEach((el,i)=>el.style.width=100*[best,pick][i]/14+'%')
  document.querySelector('#pose-note').textContent=note
})
