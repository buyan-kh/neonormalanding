// A timed, reversible illustration. The stage clock drives the carriage and a two-link arm.
// Values in the case file are scripted, independent of the graphics.
import {phases} from './clock.js'
import * as T from '/lab/vendor/three.module.js'
const v=(...n)=>new T.Vector3(...n), axis=v(0,1,0)
const mix=(a,b,t)=>a+(b-a)*t
function ramp(t,a,b){
  const f=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return f*f*f*(10+f*(-15+6*f))
}
const navy=0x173155,silver=0x8aa4bd,metal=0x455e78,ice=0xe4f0fa,white=0xfafcff,
blue=0x1760c5,cyan=0x28c7fc,orange=0xff944b,dark=0x102034
const docks=[[-4,-1.45],[-1.35,-1.45],[1.35,-1.45],[4,-1.45],[4,1.65],[1.35,1.65],[-1.35,1.65]]
export function buildBench(canvas){
 const gl=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 gl.setPixelRatio(Math.min(devicePixelRatio,1.65))
 gl.shadowMap.enabled=true
 gl.shadowMap.type=T.PCFShadowMap
 const world=new T.Scene(),camera=new T.OrthographicCamera(-7,7,4,-4,.1,70)
 const light=new T.DirectionalLight(0xfff9f2,2.15)
 light.position.set(-5,12,6)
 light.castShadow=true
 light.shadow.mapSize.set(1024,1024)
 Object.assign(light.shadow.camera,{left:-8,right:8,bottom:-7,top:7,near:1,far:32})
 light.shadow.normalBias=.018
 world.add(new T.HemisphereLight(0xf2f8ff,0xbad5ee,1.98),light)
 const rim=new T.DirectionalLight(0xb6dfff,1.35)
 rim.position.set(2,4,-6)
 world.add(rim)
 const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,24)
 const materials=new Map()
 function mat(color){
   if(color.isMaterial)return color
   if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,metalness:[silver,metal].includes(color)?.48:.09,roughness:.45}))
   return materials.get(color)
 }
 function add(p,m,x=0,y=0,z=0){
   m.position.set(x,y,z)
   p.add(m)
   return m
 }
 function group(p,...xyz){return add(p,new T.Group(),...xyz)}
 function box(p,x,y,z,w,h,d,c,g=cube){
   const obj=add(p,new T.Mesh(g,mat(c)),x,y,z)
   obj.scale.set(w,h,d)
   obj.castShadow=h>.08
   obj.receiveShadow=true
   return obj
 }
 function cyl(p,x,y,z,r,h,c){return box(p,x,y,z,r,h,r,c,cylinder)}
 function label(p,txt,x,y,z,w,h,flat=false,bg='#183454',color='#ffffff'){
   const c=document.createElement('canvas')
   c.width=512;c.height=96
   const ctx=c.getContext('2d')
   ctx.fillStyle=bg;ctx.fillRect(0,0,512,96)
   ctx.fillStyle=color;ctx.font='bold 60px Helvetica Neue, Arial';ctx.textAlign='center'
   ctx.fillText(txt,256,69,480)
   const map=new T.CanvasTexture(c)
   map.colorSpace=T.SRGBColorSpace
   map.anisotropy=4
   const m=add(p,new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map})),x,y,z)
   if(flat)m.rotation.x=-Math.PI/2
   return m
 }
 function lamp(p,x,y,z,w,h,d,c=cyan){
   return box(p,x,y,z,w,h,d,new T.MeshBasicMaterial({color:c}))
 }
 // Brushed bench, edge trim, parking tracks and feet.
 const floor=group(world)
 for(const x of [-4.9,4.9])for(const z of [-2.6,2.6])cyl(floor,x,-.53,z,.24,.34,metal)
 box(floor,0,-.32,0,11.72,.48,6.62,navy)
 box(floor,0,-.13,0,11.82,.25,6.7,silver)
 box(floor,0,0,0,11.84,.13,6.72,ice)
 for(let i=-5;i<=5;i++)box(floor,i,.068,0,.009,.005,6.56,silver)
 for(const z of [-3.25,3.25])box(floor,0,.097,z,11.8,.08,.08,white)
 for(let i=0;i<10;i++)box(floor,-5.2+i*.11,-.31,3.315,.053,.15,.015,dark)
 label(floor,'NEO NORMA',0,-.32,3.32,1.48,.26)
 for(const z of [-.23,.23]){
   box(floor,0,.14,z,10.9,.14,.17,metal)
   box(floor,0,.235,z,10.8,.05,.09,silver)
 }
 const signals=[]
 const titles=['Intake','Solubility','Dispense','Reader','Recheck','Profile','Queue']
 for(const [i,[x,z]] of docks.entries()){
   const g=group(floor,x,0,z)
   box(g,0,.17,0,2.36,.2,1.68,white)
   box(g,0,.288,0,1.99,.05,1.38,metal)
   box(g,0,.33,0,1.84,.04,1.22,navy)
   const side=z<0?-1:1
   label(g,titles[i],0,.079,side*1.28,2.08,.42,true)
   signals.push(lamp(g,0,.084,side*1.54,1.98,.015,.06))
   for(const dx of [-1.08,1.08])for(const dz of [-.65,.65])cyl(g,dx,.29,dz,.045,.04,silver)
 }
 // Input conveyor and barcode head.
 for(let j=0;j<10;j++){
   const roller=cyl(floor,-5.67+j*.16,.27,-1.45,.072,1.2,silver)
   roller.rotation.x=Math.PI/2
 }
 function sensor(x,z,front=false){
   const g=group(world,x,0,z)
   const sign=front?1:-1
   box(g,0,.78,sign*.88,2.28,1.38,.35,white)
   box(g,0,.97,sign*.687,2.04,.8,.037,navy)
   box(g,0,1.51,sign*.82,2.3,.19,.53,metal)
   for(const d of [-.88,.88])cyl(g,d,1.13,sign*.64,.072,.26,silver)
   const beam=group(g)
   box(beam,0,1.37,0,1.82,.14,.18,blue)
   lamp(beam,0,1.29,0,1.72,.03,.15)
   const ray=box(beam,0,.87,0,1.69,.79,.035,new T.MeshBasicMaterial({color:cyan,transparent:true,opacity:.42,depthWrite:false}))
   return (t,on)=>{
     beam.position.z=sign*(.68-1.19*(ramp(t,0,.44)-ramp(t,.56,1)))
     ray.visible=on&&t>0&&t<1
   }
 }
 const barcode=sensor(-4,-1.45)
 // The intake exception bin sits outside the path of the rack.
 const bin=group(world,-5.22,0,-.77)
 cyl(bin,0,.23,0,.33,.32,navy)
 cyl(bin,0,.397,0,.31,.045,orange)
 cyl(bin,0,.425,0,.226,.02,dark)
 label(bin,'HOLD',0,.25,.334,.64,.2,false,'#ac4915')
 for(const x of [-3.45,-.05,2.7]){
   for(const z of [-1.88,-1.02])box(floor,x,.21,z,1.05,.25,.13,silver)
 }
 // Eccentric mixer, with the rack secured on a free moving upper carriage.
 const shaker=group(world,-1.35,.36,-1.45)
 const bed=group(shaker)
 box(bed,0,.06,0,1.94,.12,1.36,metal)
 for(const sign of [-1,1]){
   box(bed,sign*.916,.19,0,.09,.21,1.28,silver)
   box(bed,sign*.916,.31,0,.12,.045,1.28,blue)
 }
 const cam=group(shaker)
 cyl(cam,0,.02,0,.6,.11,blue)
 box(cam,.396,.068,0,.13,.035,.18,ice)
 const lampPanel=group(world,-1.35,0,-2.32)
 box(lampPanel,0,.92,0,2.14,1.61,.14,navy)
 const backlights=[]
 for(let i=0;i<3;i++)backlights.push(lamp(lampPanel,(i-1)*.65,.92,.094,.61,1.32,.03,ice))
 // A motorized reader drawer and hinged smoked-glass lid.
 const reader=group(world,4,.36,-1.45)
 const cover=group(reader,0,.03,-.683)
 const glass=new T.MeshPhysicalMaterial({color:0x4374aa,metalness:.05,roughness:.22,transparent:true,opacity:.32,depthWrite:false})
 box(cover,0,.446,.67,1.94,.055,1.35,glass).castShadow=false
 for(const x of [-1.035,1.035]){
   box(cover,x,.42,.684,.132,.128,1.5,white)
   box(cover,x,.221,.018,.16,.44,.16,metal)
 }
 box(cover,0,.42,1.395,2.17,.142,.121,white)
 box(cover,0,.42,1.459,.78,.085,.025,blue)
 box(cover,0,.422,.004,2.15,.12,.142,metal)
 const laser=group(reader)
 lamp(laser,0,.277,0,.046,.017,1.09,0x00e6ff)
 box(laser,0,.299,0,.17,.01,1.08,new T.MeshBasicMaterial({color:0x00bfff,opacity:.35,transparent:true,depthWrite:false}))
 for(const z of [-.65,.65])box(laser,0,.21,z,.095,.12,.15,metal)
 for(const z of [-.685,.685])box(reader,0,.11,z,2.13,.08,.09,silver)
 // An independent moving head above the liquid handler.
 for(const x of [-2.54,2.54]){
   box(world,x,1.22,-2.36,.13,2.36,.22,metal)
   box(world,x,1.22,-2.23,.05,2.34,.055,silver)
 }
 box(world,0,2.39,-2.35,5.26,.29,.32,white)
 box(world,0,2.37,-2.155,5.12,.08,.08,navy)
 const slider=group(world)
 box(slider,0,2.41,-2.13,.72,.38,.4,blue)
 box(slider,0,2.38,-1.55,.51,.18,1.28,metal)
 const head=group(slider)
 const rods=[-.13,.13].map(dx=>cyl(slider,dx,1,-1.45,.045,1.87,silver))
 box(head,0,.54,-1.45,.44,.65,1.15,white)
 box(head,0,.24,-1.45,.47,.16,1.18,blue)
 const drops=[]
 const bead=new T.SphereGeometry(1,14,10)
 for(let j=0;j<8;j++){
   const z=-1.87+j*.12
   cyl(head,0,.1,z,.03,.19,metal)
   drops.push(box(head,0,-.08,z,.041,.078,.041,blue,bead))
 }
 // The second reader uses an indexed lens turret instead of a second linear sweep.
 const check=group(world,4,0,1.65)
 const mast=group(check,1.12,0,.42)
 cyl(mast,0,.89,0,.108,1.62,silver)
 cyl(mast,0,.32,0,.163,.48,navy)
 const swing=group(mast)
 box(swing,-.496,1.68,0,1.24,.19,.225,white)
 cyl(swing,0,1.76,0,.159,.16,blue)
 const turret=group(swing,-1.12,1.45,0)
 cyl(turret,0,.15,0,.124,.57,metal)
 cyl(turret,0,0,0,.625,.154,navy)
 cyl(turret,0,.079,0,.59,.051,white)
 for(let i=0;i<4;i++){
   const x=.416*Math.sin(i*Math.PI/2),z=-.416*Math.cos(i*Math.PI/2)
   const lens=group(turret,x,0,z)
   cyl(lens,0,.116,0,.145,.075,[blue,orange,cyan,silver][i])
   cyl(lens,0,-.19,0,.138,.3,silver)
   cyl(lens,0,-.344,0,.103,.078,dark)
 }
 const cone=cyl(check,0,.8,0,.104,.47,new T.MeshBasicMaterial({color:0xffbb4c,transparent:true,opacity:.53,depthWrite:false}))
 const ring=cyl(check,0,.572,0,.159,.016,orange)
 // The profile station has its own pair of retained aliquots, an indexed turntable
 // and a display comparing the two sample records, independent of the read plate.
 const profile=group(world,1.35,0,1.65)
 const wheel=group(profile)
 cyl(wheel,0,.445,0,.918,.18,navy)
 cyl(wheel,0,.55,0,.842,.065,white)
 cyl(wheel,0,.622,0,.256,.126,blue)
 for(let j=0;j<8;j++){
   const socket=group(wheel,.583*Math.cos(j*Math.PI/4),.62,.583*Math.sin(j*Math.PI/4))
   cyl(socket,0,0,0,.194,.098,silver)
   cyl(socket,0,.057,0,.151,.023,navy)
 }
 const probe=group(profile,.02,0,-.91)
 box(probe,0,1.18,0,.28,1.69,.28,metal)
 box(probe,0,2.037,.158,.34,.184,.59,white)
 const feeler=group(probe,0,0,.327)
 cyl(feeler,0,1.916,0,.093,.45,blue)
 cyl(feeler,0,1.709,0,.039,.17,silver)
 const samples=[0,1].map(i=>{
   const tube=group(world)
   cyl(tube,0,.32,0,.143,.637,ice)
   cyl(tube,0,.156,0,.148,.237,[blue,cyan][i])
   cyl(tube,0,.678,0,.162,.11,[blue,0x00829f][i])
   label(tube,'N0'+(i+5),0,.42,.146,.32,.199,false,'#f6fbff','#113462')
   return tube
 })
 const monitor=group(world,-1.35,.3,2.592)
 box(monitor,0,.58,0,2.35,1.34,.141,navy)
 box(monitor,0,.58,.081,2.214,1.206,.024,dark)
 const bars=[]
 for(let i=0;i<4;i++){
   const g=group(monitor,-.805+i*.53,.126,.108)
   label(g,['STAB','MOVE','BIND','CHECK'][i],0,.005,.018,.496,.14)
   for(let j=0;j<2;j++)bars.push(lamp(g,-.087+j*.19,.113,0,.139,.005,.034,j?cyan:0x447dff))
 }
 label(monitor,'N05',-.402,1.019,.111,.74,.174,false,'#165ede')
 label(monitor,'N06',.402,1.019,.111,.74,.174,false,'#007895')
 // Six capped vials travel together. A hold is indicated by a different cap.
 const rack=group(world)
 box(rack,0,.095,0,1.68,.19,1.1,blue)
 box(rack,0,.22,0,1.61,.09,1.02,ice)
 cyl(rack,0,.22,.23,.15,.1,silver)
 const caps=[],vials=[]
 for(let i=0;i<6;i++){
   const g=group(rack,(i%3-1)*.505,0,(i<3?.23:-.23))
   vials.push(g)
   cyl(g,0,.47,0,.166,.54,ice)
   cyl(g,0,.391,0,.172,.24,0x72beed)
   cyl(g,0,.672,0,.14,.12,silver)
   caps.push(cyl(g,0,.785,0,.18,.15,blue))
   for(let j=0;j<5;j++)box(g,(j-2)*.032,.565,.167,.011+(j%2)*.009,.123,.015,navy)
 }
 // Instance all 96 wells as one draw call.
 const plate=group(world)
 box(plate,0,.071,0,1.68,.142,1.1,white)
 box(plate,0,.08,.552,1.11,.074,.014,blue)
 const wells=new T.InstancedMesh(cylinder,new T.MeshStandardMaterial({roughness:.4}),96)
 plate.add(wells)
 const matrix=new T.Matrix4(),color=new T.Color()
 for(let i=0;i<96;i++)wells.setMatrixAt(i,matrix.makeScale(.054,.045,.054).setPosition((i%12-5.5)*.128,.159,(Math.floor(i/12)-3.5)*.12))
 const queue=group(world,-4,0,1.65)
 box(queue,0,.22,0,2.2,.31,1.56,white)
 box(queue,0,.39,0,2.08,.055,1.45,navy)
 for(let r=0;r<3;r++)for(let c=0;c<5;c++){
   const x=(c-2)*.38,z=(r-1)*.407
   cyl(queue,x,.43,z,.15,.05,metal)
   if(r===0||c===0){
     cyl(queue,x,.73,z,.134,.56,ice)
     cyl(queue,x,1.05,z,.145,.126,blue)
   }
 }
 label(queue,'Output',0,.079,1.28,2.08,.42,true)
 // Linear track and rigid links. The two equal links meet at the upper intersection
 // of their reach spheres. The wrist stays vertical while gripping tray edges.
 function makeArm(accent,small){
 const base=group(world)
 box(base,0,.33,0,1.12,.18,.74,navy)
 cyl(base,0,.56,0,.39,.38,accent)
 cyl(base,0,.76,0,.34,.13,white)
 cyl(base,0,.91,0,.256,.21,metal)
 const tool=group(world)
 cyl(tool,0,-.26,0,.089,.525,silver)
 cyl(tool,0,-.496,0,.208,.24,accent)
 const pincers=[-1,1].map(side=>{
   const jaw=group(tool)
   box(jaw,0,-.715,0,.064,.36,.154,metal)
   box(jaw,0,-.889,0,.082,.119,.18,navy)
   return jaw
 })
 const gripper=group(world)
 cyl(gripper,0,-.16,0,.16,.22,navy)
 box(gripper,0,-.31,0,1.95,.14,.36,white)
 const fingers=[-1,1].map(side=>{
   const g=group(gripper)
   box(g,0,-.77,0,.092,.89,.25,metal)
   box(g,-side*.032,-1.2,0,.15,.1,.37,accent)
   return g
 })
 const links=[0,1].map(i=>{
   const m=group(world)
   cyl(m,0,0,0,.164,1.58,white)
   cyl(m,0,-.46,0,.182,.11,accent)
   box(m,0,0,.154,.13,1.19,.067,silver)
   for(const s of [-1,1])cyl(m,0,s*.58,0,.19,.19,ice)
   return m
 })
 const joints=[0,1,2].map(()=> {
   const m=group(world)
   cyl(m,0,0,0,.247,.45,accent)
   for(const side of [-1,1]){
     cyl(m,0,side*.23,0,.203,.053,navy)
     cyl(m,0,side*.26,0,.13,.04,white)
   }
   return m
 })
 return function positionArm(x,z,height,grip,offset){
   gripper.visible=!small
   tool.visible=small
   tool.position.set(x,height,z)
   pincers.forEach((jaw,i)=>jaw.position.x=(i?1:-1)*mix(.263,.2,grip))
   const wrist=v(x,height,z)
   const root=v(x+offset,1.05,0)
   base.position.x=root.x
   const dir=wrist.clone().sub(root), d=dir.length()
   dir.normalize()
   const normal=v().crossVectors(dir,axis).normalize()
   const rise=v().crossVectors(normal,dir).normalize()
   const elbow=root.clone().lerp(wrist,.5).addScaledVector(rise,Math.sqrt(Math.max(0,1.58**2-d*d*.25)))
   const q=[root,elbow,wrist]
   links.forEach((m,i)=>{
     const vec=q[i+1].clone().sub(q[i])
     m.position.copy(q[i]).lerp(q[i+1],.5)
     m.quaternion.setFromUnitVectors(axis,vec.normalize())
   })
   joints.forEach((j,i)=>{j.position.copy(q[i]);j.quaternion.setFromUnitVectors(axis,normal)})
   gripper.position.copy(wrist)
   fingers.forEach((f,i)=>f.position.x=(i?1:-1)*mix(1.03,.938,grip))
 }
 }
 const sorter=makeArm(blue,true)
 const mover=makeArm(0x284ea5,false)
 const loader=makeArm(0x0084a4,true)

 // Separate sample carriers occupy all stations, so an individual vial never
 // has to teleport from one end of the bench to the other at a loop boundary.
 const mixingRack=rack.clone()
 bed.add(mixingRack)
 mixingRack.position.set(0,.12,0)
 const raised=mixingRack.children[4]
 const post=mixingRack.children[2]
 mixingRack.children[3].visible=false
 const pod=group(world,-1.35,.35,1.74)
 box(pod,0,.06,0,1.58,.12,.76,silver)
 for(const x of [-.41,.41]){
   cyl(pod,x,.15,0,.255,.1,navy)
   cyl(pod,x,.195,0,.19,.025,metal)
 }
 const spares=samples.map((m,i)=>{
   const vial=m.clone()
   world.add(vial)
   return vial
 })
 // Incoming and outgoing riding plates have separate geometry buffers for their well colors.
 const fresh=plate.clone()
 world.add(fresh)
 const freshWells=fresh.children[2]
 const setColor=(mesh,i,shade)=>mesh.setColorAt(i,color.set(shade))
 function wellsAt(mesh,filled,scanned,repeat){
   for(let i=0;i<96;i++){
     const col=i%12,row=Math.floor(i/12)
     const hue=col>=filled?0xb2c4da:col===0?0x274e99:col===11?white:col>=scanned?cyan:
       row<2?0xa4b6ca:row<4&&repeat?orange:row<6?0x1054d5:0x88dff8
     setColor(mesh,i,hue)
   }
   mesh.instanceColor.needsUpdate=true
 }
 function receive(t){
   const down=ramp(t,.74,.84), up=ramp(t,.855,.974)
   const dest=ramp(t,.424,.64)
   const rackLift=down-up
   rack.position.set(-4,.35-1.22*rackLift,-1.45)
   // Keep the sorting tool clear until the scanner retracts.
   barcode(t/.195,t<.195)
   const side=ramp(t,.088,.264),back=ramp(t,.782,.984)
   const z=mix(-1.22,-.77,dest),x=mix(-4.505,-5.22,dest)
   const lift=.875*(ramp(t,.321,.424)-ramp(t,.64,.708))
   const grip=ramp(t,.279,.32)-ramp(t,.708,.73)
   const height=2.003+lift-.114*dest
   const reach=side-back
   sorter(mix(-4.38,x,reach),mix(-.28,z,reach),
     mix(2.63,height,ramp(t,.205,.278)-ramp(t,.73,.804)),grip,.57)
   // The exception bin and intake tray are recessed elevators.
   const drop=ramp(t,.79,.84)
   if(t<.85){
     vials[0].position.set(x+4,lift-.114*dest+1.22*rackLift-1.15*drop,z+1.45)
   }else vials[0].position.set(-.505,0,.23)
   caps[0].material=mat(t>.153&&t<.85?orange:blue)
   vials[0].visible=t<.835||t>.878
   rack.visible=t<.838||t>.865
 }
 function mixSamples(t){
   const angle=t*Math.PI*12
   const action=ramp(t,0,.065)-ramp(t,.59,.72)
   bed.position.set(.12*Math.cos(angle)*action,0,.07*Math.sin(angle)*action)
   bed.rotation.set(.072*Math.cos(angle)*action,0,.136*Math.sin(angle)*action)
   cam.rotation.y=angle
   const cloud=ramp(t,.57,.72)-ramp(t,.92,1)
   raised.position.y=.4*cloud
   raised.children[1].material=mat(t>.61&&t<.965?0xffc179:0x72beed)
   raised.children[1].scale.y=.24+.17*cloud
   post.position.y=.218+.2*cloud
   post.scale.y=.089+.4*cloud
   backlights.forEach((l,i)=>l.material.color.set(i===1&&cloud>.25?0xffab47:action>.07?0x80e1ff:ice))
 }
 function dispense(t){
   // Four columns in each of three pulses. The empty tray returns from below.
   const f=Math.min(2.9999,Math.max(0,(t-.084)/.119))
   const pass=Math.floor(f),u=f-pass
   const pulse=ramp(u,0,.2)-ramp(u,.8,.99)
   const line=.646+pass*.512+.384*ramp(u,.18,.78)+.128*ramp(u,.78,1)
   const left=-.845
   slider.position.x=t<.084?mix(left,.646,ramp(t,0,.084)):t<.441?line:
     mix(2.182,left,ramp(t,.441,.82))
   head.position.y=1.64-.65*pulse-.31*(ramp(t,.82,.89)-ramp(t,.92,1))
   for(const rod of rods){
     const rise=2.57-head.position.y-.76
     rod.position.y=2.57-rise*.5
     rod.scale.y=rise
   }
   const stream=Math.min(3.9999,Math.max(0,(u-.17)/.16))
   drops.forEach(d=>{
     d.visible=u>=.17&&u<.81
     d.position.x=.646+(pass*4+Math.floor(stream))*.128-slider.position.x
     d.position.y=mix(-.032,.563-head.position.y,(stream%1)**2)
   })
   const drawer=ramp(t,.445,.591)
   fresh.position.set(1.35+2.65*drawer,.35-.29*(1-ramp(t,0,.07)),-1.45)
   fresh.visible=t<.984
   cover.rotation.x=-1.44*(1-ramp(t,.598,.659)+ramp(t,.852,.975))
   const slit=ramp(t,.66,.85)
   laser.visible=t>=.66&&t<=.85
   laser.position.x=mix(-.82,.82,slit)
   wellsAt(freshWells,pass*4+Math.floor(stream),Math.round(slit*12),false)
 }
 function readPlate(t){
   // The right arm delivers a scanned plate while the next plate is filled.
   const grip=ramp(t,.072,.098)-ramp(t,.349,.38)
   const rise=ramp(t,.098,.166)-ramp(t,.28,.35)
   const travel=ramp(t,.166,.28)
   const z=mix(-1.45,1.65,travel)
   const x=4-.54*Math.sin(travel*Math.PI)
   const retreat=ramp(t,.44,.523)
   const approach=ramp(t,.83,.986)
   const baseY=.35+1.06*rise
   const exit=ramp(t,.866,.965)
   plate.position.set(x,baseY-.35*exit,z)
   plate.visible=t<.965||t>=.984
   if(t>=.984)plate.position.set(4,.35,-1.45)
   mover(mix(mix(x,3.14,retreat),4,approach),
     mix(mix(z,.09,retreat),-1.45,approach),
     baseY+1.23+1.03*(1-ramp(t,.003,.064)+ramp(t,.38,.432)),grip,-.42)
   const pivot=ramp(t,.5,.574)-ramp(t,.783,.87)
   swing.rotation.y=1.8*(1-pivot)
   const turn=ramp(t,.576,.668)+ramp(t,.677,.78)
   turret.rotation.y=turn*Math.PI*.5+Math.PI*ramp(t,.87,.985)
   turret.position.y=1.45-.18*(Math.sin(turn*Math.PI)**2)
   cone.visible=ring.visible=t>.572&&t<.784
   cone.material.color.set(turn<.74?cyan:orange)
   ring.material.color.copy(cone.material.color)
   ring.scale.x=ring.scale.z=.125+.12*Math.abs(Math.sin(turn*Math.PI))
   wellsAt(wells,12,12,t>.667&&t<.965)
 }
 function compare(t,g){
   const spin=ramp(t,.02,.209)+2*ramp(t,.329,.62)+ramp(t,.73,1)
   wheel.rotation.y=Math.PI*.5*spin
   feeler.position.y=-.22*(ramp(t,.21,.25)-ramp(t,.275,.32)+ramp(t,.62,.66)-ramp(t,.68,.73))
   samples.forEach((tube,i)=>{
     const phi=wheel.rotation.y+i*Math.PI
     tube.position.set(1.35+.583*Math.cos(phi),.682,1.65-.583*Math.sin(phi))
   })
   monitor.scale.set(.83,.52,1)
   monitor.rotation.x=-.62
   bars.forEach((b,i)=>{
     const k=Math.floor(i/2)
     const a=ramp(g,.02+k*.06,.19+k*.06)-ramp(g,.81,.995)
     b.scale.y=.025+a*[.28,.68,.54,.51,.73,.31,.63,.66][i]
     b.position.y=.119+b.scale.y*.5
     b.material.color.set(i===0?orange:i%2?cyan:0x447dff)
   })
 }
 function queueSample(t){
   // A separate small gripper moves the retained vial into an outgoing rack.
   const grip=ramp(t,.235,.26)-ramp(t,.68,.704)
   const slide=ramp(t,.374,.589)
   const approach=ramp(t,.059,.183),back=ramp(t,.778,.956)
   const x=mix(-1.76,-3.62,slide),z=mix(1.74,2.057,slide)
   const baseY=mix(.55,.47,slide)+.82*(ramp(t,.26,.374)-ramp(t,.589,.68))
   const home=-1.94
   const reach=approach-back
   const posX=mix(home,x,reach),posZ=mix(.1,z,reach)
   // Keep this carriage inside its own span, clear of the sorting carriage.
   loader(posX,posZ,mix(2.75,baseY+1.558,ramp(t,.18,.235)-ramp(t,.704,.773)),grip,
     .57+.79*slide*reach)
   spares[0].position.set(-.94,.55,1.74)
   const descend=ramp(t,.81,.881)
   const emerge=ramp(t,.906,.996)
   if(t<.889)spares[1].position.set(x,baseY-1.33*descend,z)
   else spares[1].position.set(-1.76,.55-1.33*(1-emerge),1.74)
   spares[1].visible=t<.87||t>.916
 }
 // A fixed orthographic view. Only the viewport dimensions affect the framing.
 const size=()=>{
   const width=canvas.clientWidth,height=canvas.clientHeight
   if(!width||!height)return
   gl.setSize(width,height,false)
   const target=v(0,.94,0)
   camera.position.copy(target).add(v(3.42,17,20))
   camera.lookAt(target)
   const aspect=width/height
   const half=Math.max(4.25,6.89/aspect)
   Object.assign(camera,{left:-half*aspect,right:half*aspect,bottom:-half,top:half})
   camera.updateProjectionMatrix()
 }
 size()
 function paint(time){
   const p=phases(time)
   receive(p.intake)
   mixSamples(p.mixing)
   dispense(p.plate)
   readPlate(p.plate)
   compare(p.profile,p.graph)
   queueSample(p.queue)
   const flashes=[p.intake,p.mixing,p.plate,p.plate+.4,p.plate+.82,p.profile,p.queue]
   signals.forEach((b,i)=>b.material.color.set(Math.cos(flashes[i]*2*Math.PI)>.05?0x087cfd:0x72c9f7))
   gl.render(world,camera)
 }
 return {paint,size}
}
