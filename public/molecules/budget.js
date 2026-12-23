// A9 solubility only. Sealed aggregate means for 0 to 500 additional observations.
const curves = {
  "adaptive": [
    0.8082726289447639,
    0.8123830123276042,
    0.8142399050342977,
    0.8143427275367826,
    0.8124889491960758,
    0.811577143403436,
    0.8104732306296587,
    0.809903848767241,
    0.8090525899065096,
    0.8081498176197992,
    0.8074236351135742
  ],
  "planned": [
    0.8082726289447639,
    0.8123830123276042,
    0.8142399050342977,
    0.8132470010914171,
    0.8124127313648702,
    0.8119385913039149,
    0.8095475379648073,
    0.8091426285127761,
    0.8086094024545037,
    0.8074706318019131,
    0.8055550988854547
  ],
  "random": [
    0.8082726289447639,
    0.8072381270966369,
    0.8059941874433795,
    0.8045826156801986,
    0.8029446854400342,
    0.8021117523249481,
    0.8008619647522532,
    0.8007311794021221,
    0.7996589127628616,
    0.7993838488410379,
    0.7990533161158287
  ]
}
const budget=document.querySelector('#spend')
const plot=document.querySelector('#trend')
const ns='http://www.w3.org/2000/svg'
function draw(tag,attrs,txt=''){
  const n=document.createElementNS(ns,tag)
  for(const [name,value] of Object.entries(attrs))n.setAttribute(name,value)
  n.textContent=txt
  plot.append(n)
  return n
}
const x=i=>58+i*35.4, y=v=>14+(0.816-v)*8800
for(let k=0;k<=4;k++){
  const tick=0.816-k*.005
  draw('line',{x1:58,x2:412,y1:y(tick),y2:y(tick),stroke:'#d5e1ee'})
  draw('text',{x:47,y:y(tick)+4,'text-anchor':'end'},tick.toFixed(3))
}
for(let i=0;i<=10;i+=2)draw('text',{x:x(i),y:212,'text-anchor':'middle'},i*50)
const marker=draw('line',{stroke:'#8198ad','stroke-dasharray':'3 4',y1:12,y2:190})
const series=Object.entries(curves).map(([key,values])=>{
  const stroke={adaptive:'#0e61c4',planned:'#172f4b',random:'#647f91'}[key]
  draw('polyline',{points:values.map((v,i)=>x(i)+','+y(v)).join(' '),fill:'none',stroke,'stroke-linejoin':'round','stroke-width':2.6,'stroke-dasharray':key==='planned'?'6 4':key==='random'?'2 3':'none'})
  return {values, dot:draw('circle',{r:4,stroke:'white',fill:stroke}),output:document.querySelector('#'+key)}
})
function update(){
  const i=Number(budget.value)/50
  marker.setAttribute('x1',x(i))
  marker.setAttribute('x2',x(i))
  document.querySelector('#spent').textContent=budget.value
  series.forEach(({values,dot,output})=>{
    dot.setAttribute('cx',x(i))
    dot.setAttribute('cy',y(values[i]))
    output.textContent=values[i].toFixed(5)
  })
  budget.setAttribute('aria-valuetext',budget.value+' results revealed. '+series.map(({output})=>output.parentNode.innerText).join(', '))
}
budget.addEventListener('input',update)
function scrub(e){
  const at=new DOMPoint(e.clientX,e.clientY).matrixTransform(plot.getScreenCTM().inverse())
  budget.value=50*Math.round((at.x-58)/35.4)
  update()
}
plot.addEventListener('pointerdown',scrub)
plot.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons)scrub(e)})
update()
