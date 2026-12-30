import {bonnetRig} from './bonnet.mjs';
import {roadScene,rigCar} from './road.js';
import {Ride} from './ride.mjs';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {buildEnvironment} from './environments.js';
const el=id=>document.getElementById(id),viewport=el('viewport'),loading=el('loading');
const doorConfig={
  Hinge_Front_L:{angle:-62,axis:'z',name:'Depan kiri'},
  Hinge_Front_R:{angle:62,axis:'z',name:'Depan kanan'},
  Hinge_Rear_L:{angle:-64,axis:'z',name:'Belakang kiri'},
  Hinge_Rear_R:{angle:64,axis:'z',name:'Belakang kanan'},
  Hinge_Bonnet:{angle:47,axis:'y',name:'Kap mesin',lift:new THREE.Vector3(-.030,0,.045)},
  Hinge_Tailgate:{angle:-64,axis:'y',name:'Bagasi'}
};
const state={};
for(const name in doorConfig)state[name]={open:false,object:null,target:0};
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})}catch(e){loading.classList.add('error');el('loadTitle').textContent='WebGL tidak tersedia';el('loadStatus').textContent='Coba browser yang mendukung WebGL 2.';throw e}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
viewport.appendChild(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,1,.025,200);
let dirty=true;
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.085;controls.minDistance=.7;controls.maxDistance=19;controls.maxPolarAngle=Math.PI*.49;controls.minPolarAngle=.19;controls.target.set(0,.75,0);
const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
scene.environment=pmrem.fromScene(room,.04).texture;room.dispose();pmrem.dispose();
function contactShadow(){
  const c=document.createElement('canvas');c.width=512;c.height=256;const ctx=c.getContext('2d');ctx.scale(1,0.55);
  const g=ctx.createRadialGradient(256,232,30,256,232,247);g.addColorStop(0,'rgba(0,0,0,0.72)');g.addColorStop(.45,'rgba(0,0,0,0.53)');g.addColorStop(.75,'rgba(0,0,0,0.19)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,512,466);
  const t=new THREE.CanvasTexture(c);const m=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,opacity:.78});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(6.2,3.4),m);mesh.rotation.x=-Math.PI/2;mesh.position.set(0,.012,0);scene.add(mesh);
  return mesh;
}
const parkedShadow=contactShadow();
let env=null,activeScene='studio';
function setEnvironment(key){
  if(env?.key===key)return;
  if(env){scene.remove(env.group);env.group.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of [].concat(o.material)){if(m.map)m.map.dispose();m.dispose()}}})}
  const {group,settings}=buildEnvironment(key);env={key,group,settings};scene.add(group);activeScene=key;
  scene.background=new THREE.Color(settings.bg);scene.fog=new THREE.FogExp2(settings.fog,key==='garage'?.017:.008);scene.environmentIntensity=settings.env;dirty=true;
  for(const b of document.querySelectorAll('[data-scene]')){b.classList.toggle('selected',b.dataset.scene===key);b.setAttribute('aria-pressed',String(b.dataset.scene===key))}
}
setEnvironment('studio');
document.querySelectorAll('[data-scene]').forEach(b=>b.addEventListener('click',()=>setEnvironment(b.dataset.scene)));
let model=null,root=null,toastTimer,viewTween=null,activeView='front';
function toast(text){const t=el('toast');t.textContent=text;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),1800)}
function setDoor(name,open,announce=false){if(!state[name]?.object)return;state[name].open=open;state[name].target=open?THREE.MathUtils.degToRad(doorConfig[name].angle):0;const b=document.querySelector('[data-door="'+name+'"]');b.classList.toggle('active',open);b.setAttribute('aria-pressed',String(open));el('doorCount').textContent=Object.values(state).filter(d=>d.open).length+' / '+Object.keys(state).length+' terbuka';if(announce)toast(doorConfig[name].name+(open?' dibuka':' ditutup'))}
function toggleDoor(n){setDoor(n,!state[n].open,true)}
document.querySelectorAll('[data-door]').forEach(b=>{b.disabled=true;b.addEventListener('click',()=>toggleDoor(b.dataset.door))});
el('openAll').disabled=el('closeAll').disabled=true;
el('openAll').onclick=()=>Object.keys(state).forEach(n=>setDoor(n,true));
el('closeAll').onclick=()=>Object.keys(state).forEach(n=>setDoor(n,false));
function fitDistance(){
  const w=viewport.clientWidth,h=viewport.clientHeight, mobile=w<=760;
  const usableW=mobile?w-22:w-345,usableH=mobile?h*(.53):h-100;
  const vertical=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),horizontal=vertical*w/h;
  return Math.max(6.6,5.0/(2*horizontal*Math.max(.35,usableW/w)) ,2.35/(2*vertical*Math.max(.3,usableH/h)));
}
function applyOffset(){
  const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;
  const mobile=w<=760,offsetX=mobile?0:160,offsetY=mobile?Math.min(145,document.querySelector('.panel').getBoundingClientRect().height*.46):0;
  camera.aspect=w/h;camera.setViewOffset(w,h,offsetX,offsetY,w,h);camera.updateProjectionMatrix();
}
function resize(){
  renderer.setSize(viewport.clientWidth,viewport.clientHeight,false);applyOffset();dirty=true;
}
function cameraView(name, instant=false){
  activeView=name;const mobile=viewport.clientWidth<=760,d=fitDistance(),distance=mobile?d*1.08:d*1.12;
  const target=new THREE.Vector3(0,.78,0);let position;
  if(name==='side'){position=new THREE.Vector3(0,1.95,distance)}
  else if(name==='rear'){position=new THREE.Vector3(distance*.76,2.6,distance*.66)}
  else if(name==='interior'){
    if(root&&!drive)setDoor('Hinge_Front_R',true);
    target.set(-.46,.95,-.40);
    position=new THREE.Vector3(-.25,1.40,-2.15);
    if(mobile)position.z=-2.8;
    if(drive){position.set(.08,1.33,-.385);target.set(-2.8,1.07,-.385)}
  }else position=new THREE.Vector3(-distance*.77,Math.min(2.85,distance*.37),distance*.70);
  document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('selected',b.dataset.view===name));
  if(instant){camera.position.copy(position);controls.target.copy(target);controls.update();dirty=true}else viewTween={start:performance.now(),from:camera.position.clone(),at:controls.target.clone(),position,target};
}
window.addEventListener('resize',()=>{resize();cameraView(activeView,true)});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>cameraView(b.dataset.view));
el('resetCamera').onclick=()=>cameraView('front');
el('fullscreen').onclick=async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch{toast('Layar penuh tidak tersedia di browser ini')}};
document.addEventListener('fullscreenchange',resize);
if(!document.documentElement.requestFullscreen)el('fullscreen').hidden=true;
controls.addEventListener('start',()=>{viewTween=null});
resize();cameraView('front',true);
const loader=new GLTFLoader();
function onLoaded(gltf){
  if(model)scene.remove(model);
  struts=[];
  model=gltf.scene;root=model.getObjectByName('MG_S5_EV')||model;scene.add(model);
  // Preserve source pivots. The GLB groups parts by the original moving hinge.
  for(const n in state){state[n].object=model.getObjectByName(n);if(state[n].object){state[n].closed=state[n].object.position.clone();state[n].object.rotation[doorConfig[n].axis]=0;state[n].target=0;state[n].open=false}else console.warn('Missing hinge:',n)}
  for(const b of document.querySelectorAll('[data-door]'))b.disabled=!state[b.dataset.door].object;
  el('openAll').disabled=el('closeAll').disabled=false;
  // Treat transparent window/lamp surfaces as transparent when orbiting.
  model.traverse(o=>{if(o.isMesh){for(const m of [].concat(o.material)){
    if(m.transparent){m.depthWrite=false;if(['LampCover','TailCover'].includes(m.name))m.opacity*=.75}
  }}});
  rig=rigCar(root);
  updateBonnet=bonnetRig(root,state.Hinge_Bonnet.object,THREE.MathUtils.degToRad(doorConfig.Hinge_Bonnet.angle),doorConfig.Hinge_Bonnet.lift);
  el('drive').disabled=false;
  loading.hidden=true;updateStruts();cameraView(activeView,true);dirty=true;window.previewReady=true;
}
function loadError(e){console.error(e);loading.hidden=false;loading.classList.add('error');el('loadTitle').textContent='Model belum termuat';el('loadStatus').textContent='Pilih file GLB dari folder preview.';el('fileFallback').hidden=false}
function decodeBase64(s){if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s).buffer;const str=atob(s);const bytes=new Uint8Array(str.length);for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i);return bytes.buffer}
if(location.protocol==='file:'){
  const script=document.createElement('script');script.src='model-data.js';
  script.onload=()=>{try{const ab=decodeBase64(window.MGS5_MODEL_BASE64);delete window.MGS5_MODEL_BASE64;loader.parse(ab,'',onLoaded,loadError)}catch(e){loadError(e)}};
  script.onerror=loadError;document.head.append(script);
}else loader.load('mgs5.glb',onLoaded,e=>{if(e.total)el('loadStatus').textContent='Memuat '+Math.round(e.loaded/e.total*100)+'%'},loadError);
el('localModel').onchange=async e=>{try{const f=e.target.files[0];if(f)loader.parse(await f.arrayBuffer(),'',onLoaded,loadError)}catch(err){loadError(err)}};
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let press=null;
renderer.domElement.addEventListener('pointerdown',e=>{if(e.isPrimary)press={x:e.clientX,y:e.clientY,t:performance.now()}});
renderer.domElement.addEventListener('pointercancel',()=>press=null);
renderer.domElement.addEventListener('pointerup',e=>{
  if(drive||!press||!e.isPrimary||!model)return;
  const moved=Math.hypot(e.clientX-press.x,e.clientY-press.y),duration=performance.now()-press.t;press=null;if(moved>6||duration>600)return;
  const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera);
  const hits=raycaster.intersectObject(model,true);
  if(hits.length){let o=hits[0].object;while(o){if(state[o.name]){toggleDoor(o.name);return}o=o.parent}}
});
const Z=new THREE.Vector3(0,0,1),A=new THREE.Vector3(),B=new THREE.Vector3(),direction=new THREE.Vector3();
let struts=[],updateBonnet=()=>{};
function updateStruts(){
  if(!model||!root)return;
  updateBonnet();
  if(!struts.length)for(const [prefix,end] of [['Strut','Gate'],['HoodStrut','Top']]){
    for(const side of ['L','R']){
      const part=type=>model.getObjectByName(prefix+type+'_'+side);
      const body=part('Body'),gate=part(end),tube=part('Tube'),rod=part('Rod');
      if(body&&gate&&tube&&rod)struts.push({body,gate,tube,rod});
    }
  }
  if(!struts.length)return;model.updateMatrixWorld(true);
  for(const {body,gate,tube,rod} of struts){rig.origin.worldToLocal(body.getWorldPosition(A));rig.origin.worldToLocal(gate.getWorldPosition(B));tube.position.copy(A);rod.position.copy(B);
    direction.subVectors(B,A).normalize();tube.quaternion.setFromUnitVectors(Z,direction);rod.quaternion.setFromUnitVectors(Z,direction.negate());
  }
}
let drive=null,rig=null,paused=false,slow=false,parkView='front',lastRead=0;
const goal=el('goal'),hint=document.querySelector('.hint span'),parkHint=hint.textContent;
const meters=['Depan kiri','Depan kanan','Belakang kiri','Belakang kanan'].map(label=>{
  const line=document.createElement('div');line.className='meter';
  line.innerHTML='<span>'+label+'</span><div><i></i></div><b>0</b>';el('meters').append(line);
  return {bar:line.querySelector('i'),text:line.querySelector('b')};
});
function select(id,on){el(id).classList.toggle('selected',on);el(id).setAttribute('aria-pressed',String(on))}
function readRide(){
  const sim=drive.sim;
  el('actual').textContent=Math.round(sim.speed*3.6);
  el('distance').textContent=Math.floor(sim.distance)+' m';
  el('pitch').textContent='Pitch '+THREE.MathUtils.radToDeg(sim.pitch).toFixed(1)+'°';
  el('roll').textContent='Roll '+THREE.MathUtils.radToDeg(sim.roll).toFixed(1)+'°';
  sim.w.forEach((w,i)=>{
    const mm=Math.round(w.travel*1000),width=Math.min(50,Math.abs(mm)*.5),{bar,text}=meters[i];
    bar.style.width=width+'%';bar.style.left=(mm<0?50-width:50)+'%';
    bar.style.background=w.contact?(mm<0?'#467da5':'#328159'):'#c77023';
    text.textContent=(mm>0?'+':'')+mm;text.style.color=w.contact?'':'#b15410';
  });
}
function showGoal(){el('targetValue').textContent=goal.value+' km/jam'}
function pause(on){paused=on;el('pause').textContent=on?'Lanjut':'Jeda'}
function startRoad(rough){
  if(!rig)return;
  if(!drive){
    parkView=activeView;Object.keys(state).forEach(n=>setDoor(n,false));
    env.group.visible=false;parkedShadow.visible=false;
    el('parkControls').hidden=true;el('driveControls').hidden=false;
    select('drive',true);select('park',false);
    hint.textContent='Drag untuk orbit · Scroll untuk zoom · Oranye menandai roda kehilangan kontak';
    scene.background=new THREE.Color(0xbdd9e8);scene.fog=new THREE.FogExp2(0xc7dce5,.028);scene.environmentIntensity=1.2;
    cameraView('side');applyOffset()
  }else removeRoad();
  drive=roadScene(rough);
  drive.light=new THREE.Group();
  const key=new THREE.DirectionalLight(0xfff5e2,2.65);key.position.set(-4,7,3);
  drive.light.add(key,new THREE.HemisphereLight(0xe7f5ff,0xa1967c,1.7));
  scene.add(drive.light,drive.group,...drive.shadows);
  goal.max=rough?40:120;goal.value=Math.min(+goal.value,+goal.max)||30;
  showGoal();select('rough',rough);select('smooth',!rough);
  pause(false);drive.update();rig.apply(drive.sim);readRide();dirty=true;
}
function removeRoad(){
  scene.remove(drive.group,drive.light,...drive.shadows);
  const dispose=new Set();
  for(const group of [drive.group,...drive.shadows])group.traverse(o=>{
    if(o.isMesh){dispose.add(o.geometry);dispose.add(o.material);if(o.material.map)dispose.add(o.material.map)}
  });
  dispose.forEach(v=>v.dispose());drive=null;
}
el('park').onclick=()=>{
  if(!drive)return;
  removeRoad();rig.apply(null);env.group.visible=true;parkedShadow.visible=true;
  el('parkControls').hidden=false;el('driveControls').hidden=true;
  select('drive',false);select('park',true);hint.textContent=parkHint;
  const {settings}=env;scene.background=new THREE.Color(settings.bg);scene.fog=new THREE.FogExp2(settings.fog,activeScene==='garage'?.017:.008);scene.environmentIntensity=settings.env;
  applyOffset();cameraView(parkView);dirty=true;
};
el('drive').onclick=()=>{if(!drive)startRoad(false)};
el('smooth').onclick=()=>{if(drive.sim.rough)startRoad(false)};
el('rough').onclick=()=>{if(!drive.sim.rough)startRoad(true)};
goal.oninput=showGoal;
el('pause').onclick=()=>pause(!paused);
el('brake').onclick=()=>{goal.value=0;showGoal();pause(false)};
el('slow').onclick=()=>{slow=!slow;select('slow',slow)};
el('restart').onclick=()=>{drive.sim=new Ride(drive.sim.rough);if(!+goal.value)goal.value=30;showGoal();pause(false)};
let last=performance.now();
function frame(now){
  requestAnimationFrame(frame);const elapsed=Math.min(.25,(now-last)/1000),dt=Math.min(.06,elapsed);last=now;
  if(drive&&!paused&&(goal.valueAsNumber>0||drive.sim.speed>0||Math.abs(drive.sim.v)+Math.abs(drive.sim.dp)+Math.abs(drive.sim.dr)>1e-6||drive.sim.w.some(w=>Math.abs(w.v)>1e-6))){
    drive.sim.advance(elapsed*(slow?.25:1),+goal.value);
    drive.update();rig.apply(drive.sim);dirty=true;
    if(now-lastRead>65||drive.sim.speed===0){readRide();lastRead=now}
  }
  if(viewTween){dirty=true;const t=Math.min(1,(now-viewTween.start)/620),e=t*t*(3-2*t);camera.position.lerpVectors(viewTween.from,viewTween.position,e);controls.target.lerpVectors(viewTween.at,viewTween.target,e);if(t===1)viewTween=null}
  let changing=false;
  for(const [n,d] of Object.entries(state)){
    if(!d.object)continue;
    const {axis,angle,lift}=doorConfig[n],cur=d.object.rotation[axis];
    if(cur===d.target)continue;
    const next=Math.abs(d.target-cur)>.0001?THREE.MathUtils.damp(cur,d.target,7.5,dt):d.target;
    d.object.rotation[axis]=next;
    if(lift)d.object.position.copy(d.closed).addScaledVector(lift,next/THREE.MathUtils.degToRad(angle));
    changing=true;
  }
  if(changing){updateStruts();dirty=true}
  if(controls.update())dirty=true;
  if(dirty){
    if(drive&&activeView==='interior'&&!viewTween){
      const pos=camera.position.clone(),rot=camera.quaternion.clone();
      rig.origin.updateWorldMatrix(true,false);
      const bind=new THREE.Matrix4().makeRotationX(Math.PI/2);
      camera.applyMatrix4(bind.premultiply(rig.origin.matrixWorld));
      renderer.render(scene,camera);camera.position.copy(pos);camera.quaternion.copy(rot);camera.updateMatrixWorld();
    }else renderer.render(scene,camera);
    dirty=false;
  }
}
requestAnimationFrame(frame);
// A tiny inspection surface for tests, not a UI control.
window.preview={scene,camera,renderer,get model(){return model},state,setDoor,setEnvironment,cameraView};
