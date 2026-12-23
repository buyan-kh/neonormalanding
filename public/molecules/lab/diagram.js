import {phases} from './clock.js'
// The same continuous cycle as the 3D workcell, drawn as a fixed floor plan.
export function diagram(canvas){
 canvas.width=1120;canvas.height=650
 const g=canvas.getContext('2d')
 const ink='#19365a',blue='#1760bc',ice='#e0edf8',aqua='#0084a4',amber='#da762a'
 const step=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)))
 function rect(x,y,w,h,c,r=8){
   g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 function circle(x,y,r,c){
   g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
 }
 function line(x,y,a,b,w,c){
   g.lineCap='round';g.lineWidth=w;g.strokeStyle=c
   g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()
 }
 function arm(x,a,b,c){
   const mid=(x+a)/2+52,y=325+(b-325)*.4
   for(const [w,color] of [[28,ink],[18,'white']]){
     line(x,325,mid,y,w,color);line(mid,y,a,b,w,color)
   }
   for(const [u,v] of [[x,325],[mid,y],[a,b]]){
     circle(u,v,19,ink);circle(u,v,14,c);circle(u,v,6,'white')
   }
 }
 function plate(x,y,frac){
   rect(x-88,y-60,176,120,ink)
   for(let i=0;i<96;i++)circle(x-77+i%12*14,y-49+Math.floor(i/12)*14,5,i%12<frac*12?'#4dcaff':'#e3effa')
 }
 function vial(x,y,c){circle(x,y,22,'white');circle(x,y,16,c)}
 return {size(){},paint(t){
   const {intake:a,plate:p,queue:q,mixing:m,profile:r}=phases(t)
   g.clearRect(0,0,1120,650)
   rect(26,64,1068,520,'#bfd4e7',22)
   rect(54,311,1012,28,ink)
   for(const [i,name] of ['Intake','Mix','Dispense','Read','Output','Queue','Profile','Recheck'].entries()){
     const x=175+256*(i%4),y=i<4?192:455
     rect(x-117,y-99,234,198,ice)
     g.fillStyle=ink;g.font='24px Arial';g.textAlign='center';g.fillText(name,x,y+(i<4?-67:88))
   }
   for(let i=0;i<6;i++){
     const x=123+i%3*51,y=177+Math.floor(i/3)*53
     if(i!==3)vial(x,y,blue)
     vial(x+256+13*Math.sin(m*Math.PI*12),y+6*Math.cos(m*Math.PI*12),i===4&&m>.55?amber:blue)
     if(i!==5)vial(x,y+220,blue)
   }
   const x=step(a,.42,.68),back=step(a,.78,.97)
   const ax=123-43*x,ay=230+37*x
   vial(ax,ay,a>.18?amber:blue)
   arm(201,ax+43*back,ay-37*back,blue)
   plate(687,203,step(p,.074,.45))
   rect(603+151*step(p,0,.45),134,16,141,aqua)
   const slide=step(p,.16,.31)
   if(p>.59)plate(943,203,1)
   if(p<.95)plate(943,203+244*slide,1)
   if(p>.65&&p<.85)rect(855+170*step(p,.65,.85),137,6,130,amber)
   const lift=step(p,.16,.31)-step(p,.41,.6)
   arm(872,942-104*Math.sin(Math.PI*lift),203+244*lift,blue)
   circle(687,449,76,ink)
   for(const d of [-1,1])vial(687+d*45*Math.cos(2*Math.PI*r),449+d*45*Math.sin(2*Math.PI*r),d>0?aqua:blue)
   const move=step(q,.37,.59),retract=step(q,.77,.95)
   const tip=423-197*move,edge=432+17*move
   vial(tip,edge,aqua);vial(487,432,blue)
   arm(370,tip+197*retract,edge-17*retract,aqua)
 }}
}
