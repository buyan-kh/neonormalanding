import loadMujoco from "./mujoco.js";

const el=id=>document.getElementById(id);
const T=window.THREE;
const ramp=(t,a,b)=>{
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return u*u*(3-2*u);
};

async function boot(){
  const [xml,binary]=await Promise.all([
    fetch("lab.xml").then(r=>r.text()),fetch("mujoco.wasm").then(r=>r.arrayBuffer())
  ]);
  const mj=await loadMujoco({wasmBinary:new Uint8Array(binary)});
  const model=mj.MjModel.from_xml_string(xml),state=new mj.MjData(model);
  const q=state.qpos,dt=model.opt.timestep;
  if(model.nq!==9)throw Error("Unexpected station layout");
  let time=0,accumulator=0,paused=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration=19;
  const rowTimes=Array.from({length:6},(_,i)=>6.08+.56*i);
  // A scripted demonstration of the station, independent of the scored model runs.
  function path(t){
    const go=(a,b)=>ramp(t,a,b);
    const span=(a,b,c,d)=>go(a,b)-go(c,d);
    const carrier=-2.35+2.35*(span(2.1,3.5,5.05,6.35)+go(10.1,11.45)+go(12.9,14.3)-2*go(17.05,18.94));
    const closed=span(1.16,1.48,4.1,4.39)+span(12,12.28,14.96,15.22);
    const lift=.48-.625*(span(.46,1.12,1.54,2.1)+span(3.51,4.06,4.43,5)
      +span(11.46,11.98,12.31,12.86))-.585*span(14.31,14.91,15.25,15.82);
    const jaw=.127-.121*closed;
    let headY=-1.1725*span(5.29,5.88,9.25,10),headZ=0;
    rowTimes.forEach((start,i)=>{
      if(i)headY-=.119*span(start-.365,start-.19,9.25,10);
      headZ-=.51*span(start-.18,start,start+.105,start+.268);
    });
    return [carrier,lift,jaw,jaw,.085*Math.sin(3*t)*span(4.9,5.55,5.64,5.94),headY,headZ,1.65*span(15.87,17.26,18.4,18.97),1.65*(1-go(0,.78)+go(2.55,3.62))];
  }
  function reset(){
    time=accumulator=0;
    mj.mj_resetData(model,state);q.set(path(0));mj.mj_forward(model,state);
  }
  function advance(){
    time+=dt;
    const target=path(time%duration);
    for(let i=0;i<model.nq;i++)state.qvel[i]=(target[i]-q[i])*57;
    mj.mj_step(model,state);
  }
  reset();
  const scene=new T.Scene();
  scene.background=new T.Color(0xc7d8df);
  const camera=new T.PerspectiveCamera(40,1,.025,65);
  camera.up.set(0,0,1);
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false});
  renderer.outputEncoding=T.sRGBEncoding;
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
  const canvas=renderer.domElement,stage=document.querySelector("main");
  canvas.setAttribute("aria-label","Simulated workstation carrying a plate through a test");
  stage.appendChild(canvas);
  const sky=new T.HemisphereLight(0xf2faff,0xa8b9cd,.68);
  sky.position.set(0,0,8);scene.add(sky);
  const light=new T.DirectionalLight(0xfffbf4,.87);
  light.position.set(-3,-4,7);scene.add(light);
  const rim=new T.DirectionalLight(0xa9eaff,.52);rim.position.set(4,3,4);scene.add(rim);
  // MuJoCo stores box half-extents and cylinder half-heights along local Z.
  const shapes={0:new T.BoxGeometry(2,2,.01),6:new T.BoxGeometry(2,2,2),
    5:new T.CylinderGeometry(1,1,2,32).rotateX(Math.PI/2),
    3:new T.CylinderGeometry(1,1,2,12).rotateX(Math.PI/2)};
  const groups=new Map();
  for(let i=0;i<model.ngeom;i++){
    const key=[model.geom_type[i],model.geom_matid[i],Number(model.geom_bodyid[i]>0)].join("/");
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(i);
  }
  const transform=new T.Matrix4();
  const xyz=state.geom_xpos,rotation=state.geom_xmat;
  const active=[];
  for(const [key,ids] of groups){
    const [type,material,moving]=key.split("/").map(Number);
    const [r,g,b,opacity]=model.mat_rgba.slice(material*4,material*4+4);
    const color=new T.Color(r,g,b).convertSRGBToLinear();
    const mat=new T.MeshStandardMaterial({color,roughness:.48,metalness:.09,transparent:opacity<1,opacity,depthWrite:opacity===1});
    if(model.mat_emission[material])mat.emissive.copy(color).multiplyScalar(.7);
    const batch=new T.InstancedMesh(shapes[type],mat,ids.length);

    batch.frustumCulled=false;
    const scales=ids.map(i=>{
      const [x,y,z]=model.geom_size.slice(i*3,i*3+3);
      return type===6||type===0?new T.Vector3(x,y,z):new T.Vector3(x,x,y);
    });
    function update(){
      ids.forEach((i,j)=>{
        const a=i*9,p=i*3;
        transform.set(rotation[a],rotation[a+1],rotation[a+2],xyz[p],
          rotation[a+3],rotation[a+4],rotation[a+5],xyz[p+1],
          rotation[a+6],rotation[a+7],rotation[a+8],xyz[p+2],0,0,0,1);
        batch.setMatrixAt(j,transform.scale(scales[j]));
      });
      batch.instanceMatrix.needsUpdate=true;
    }
    update();scene.add(batch);
    if(moving)active.push(update);
  }
  const solid=color=>new T.MeshStandardMaterial({color,roughness:.36});
  const glow=color=>new T.MeshBasicMaterial({color});
  const plate=new T.Group();scene.add(plate);
  function box(parent,size,material,x,y,z){
    const mesh=new T.Mesh(new T.BoxGeometry(...size),material);
    mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  }
  const white=solid(0xffffff),blue=solid(0x144567),aqua=glow(0x54fbdd);
  box(plate,[1.286,.841,.14],white,0,0,.08);
  box(plate,[1.3,.85,.041],blue,0,0,.054);
  box(plate,[1.245,.803,.014],blue,0,0,.15);
  box(plate,[.6,.016,.076],white,.08,-.432,.089);
  for(let j=0;j<21;j++)box(plate,[.006+.003*(j%4),.01,.063],blue,-.175+j*.024,-.443,.089);
  const wells=new T.InstancedMesh(new T.CylinderGeometry(.047,.047,.048,14).rotateX(Math.PI/2),white,48);
  const color=new T.Color();
  for(let i=0;i<48;i++){
    wells.setMatrixAt(i,new T.Matrix4().makeTranslation((i%8-3.5)*.145,(Math.floor(i/8)-2.5)*.119,.177));
    wells.setColorAt(i,color.set(0xc4dbef));
  }
  plate.add(wells);
  const beam=box(scene,[1.3,.044,.009],aqua,0,0,.985);
  const scanner=box(scene,[1.41,.007,.04],glow(0xff7749),-2.35,-1.14,.883);
  const drops=new T.InstancedMesh(new T.SphereGeometry(.032,10,8),aqua,8);
  scene.add(drops);
  const shadow=box(scene,[1.31,.881,.002],new T.MeshBasicMaterial({transparent:true,color:0x051620,opacity:.35}),0,0,0);
  const scenes=[
    [1.18,"Check label","Does the plate match the order?","The scanner checks the label before the robot picks it up."],
    [3.52,"Load plate","A gripper moves the plate to the middle.","The plate holds 48 small cups. Each cup is a separate sample."],
    [5.48,"Set down","The gripper opens and moves out of the way.","The plate stays in place while the second robot lines up."],
    [9.3,"Fill plate","Eight tips move across the plate.","The colored dots show which samples have been filled."],
    [11.45,"Read plate","The scanner checks the same plate twice.","The model has to decide whether the readings agree."],
    [14.96,"Move to storage","The readings agree. Put the plate away.","If they disagreed, the right move would be to scan again."],
    [19,"Store plate","The drawer carries the plate into storage.","The gripper returns to collect the next plate."]
  ];
  let previous=-1;
  function updateStation(){
    const t=time%duration;
    const held=(t>=1.5&&t<4.11)||(t>=12.3&&t<14.97);
    const drawer=t>=14.97;
    plate.position.set(held?q[0]:t<1.5?-2.35:drawer?2.35:0,-.69+(drawer?q[7]:t<1.5?q[8]:0),held ? .895+q[1]:drawer ? .79:.75);
    plate.visible=t<18.4;
    shadow.visible=plate.visible;
    shadow.position.set(plate.position.x,plate.position.y,drawer ? .791:.751);
    shadow.material.opacity=held ? .2:.48;
    scanner.visible=t>.74&&t<1.14;scanner.position.z=.82+.103*Math.abs(Math.sin(6*t));
    const scan=ramp(t,9.83,11.4);
    beam.visible=scan>0&&scan<1;
    beam.position.y=-.69+.38*Math.sin(scan*Math.PI*4);
    const cycle=rowTimes.find(start=>t>start&&t<start+.12);
    drops.visible=cycle!==undefined;
    if(cycle!==undefined){
      for(let i=0;i<8;i++)drops.setMatrixAt(i,transform.makeTranslation((i-3.5)*.145,.78+q[5],1.014-(t-cycle)*.7));
      drops.instanceMatrix.needsUpdate=true;
    }
    for(let i=0;i<48;i++){
      const filled=t>rowTimes[5-Math.floor(i/8)]+.12;
      wells.setColorAt(i,color.set(filled?[0x12baa8,0x1396e8,0xff8138][i%3]:0xc4dbef));
    }
    wells.instanceColor.needsUpdate=true;
    const index=scenes.findIndex(s=>t<s[0]);
    if(index!==previous){
      previous=index;
      const [,name,title,note]=scenes[index];
      el("sample").textContent=(index+1)+" / 7";
      el("step").textContent=name;el("result").textContent=title;el("note").textContent=note;
    }
  }
  let dirty=true;
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    camera.aspect=w/h;
    camera.position.set(1.13,-10.8,5.32);
    camera.lookAt(0,0,1.82);
    camera.fov=Math.max(24.6,2*Math.atan(.417/camera.aspect)*180/Math.PI);
    camera.updateProjectionMatrix();renderer.setSize(w,h,false);
    dirty=true;
  }
  resize();
  new ResizeObserver(resize).observe(stage);
  function status(){
    el("pause").textContent=paused?"Play":"Pause";
    dirty=true;
  }
  el("pause").onclick=()=>{paused=!paused;status()};
  el("reset").onclick=()=>{reset();status();el("speed").value="1"};
  status();
  let last=0,frame=0,visible=false;
  function animate(now){
    const delta=last?Math.min(.06,(now-last)/1000):0;last=now;
    if(!paused){
      accumulator+=delta*Number(el("speed").value);
      while(accumulator>=dt){advance();accumulator-=dt}
      dirty=true;
    }

    if(dirty){
      for(const update of active)update();
      updateStation();
      renderer.render(scene,camera);dirty=false;
      el("load").hidden=true;
    }
    frame=requestAnimationFrame(animate);
  }
  function sync(){
    cancelAnimationFrame(frame);last=0;
    if(visible&&!document.hidden)frame=requestAnimationFrame(animate);
  }
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(stage);
  document.addEventListener("visibilitychange",sync);
}
boot().catch(error=>{
  console.error(error);
  el("load").textContent="The lab couldn’t start. Check WebGL support and reload.";
});
