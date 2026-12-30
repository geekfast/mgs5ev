import {Ride,radius,tags,period,height} from './src/ride.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const three=pathToFileURL(process.env.THREE_DIR||'./node_modules/three').href;
const {GLTFLoader}=await import(three+'/examples/jsm/loaders/GLTFLoader.js');
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
const data=fs.readFileSync('mgs5.glb');
if(fs.existsSync('model-data.js'))assert(data.equals(Buffer.from(fs.readFileSync('model-data.js','utf8').split('"')[1],'base64')));
const model=(await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'')).scene;
const root=model.getObjectByName('MG_S5_EV');
const source=fs.readFileSync('src/road.js','utf8').replace("'three'",JSON.stringify(three+'/build/three.module.js')).replace("'./ride.mjs'",JSON.stringify(pathToFileURL('src/ride.mjs').href));
const {rigCar,roadScene}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const rig=rigCar(root);
const ctx={fillRect(){},createLinearGradient(){return this},createRadialGradient(){return this},addColorStop(){}};
globalThis.document={createElement(){return {getContext:()=>ctx}}};
for(const rough of [false,true]){
 const road=roadScene(rough),s=road.sim;
 let maxTravel=0,maxRoll=0;
 for(let i=0;i<1800;i++){
   s.advance(1/60,30);
   if(i%60===0){road.update();rig.apply(s)}
   if(i>600){maxTravel=Math.max(maxTravel,...s.w.map(w=>Math.abs(w.travel)));maxRoll=Math.max(maxRoll,Math.abs(s.roll))}
 }
 rig.apply(s);
 assert(Math.abs(s.speed-30/3.6)<1e-6);
 assert(Math.abs(s.angle-s.distance/radius%(2*Math.PI))<1e-7);
 for(const tag of tags){
   const rim=root.getObjectByName('Wheel_'+tag),cal=root.getObjectByName('Caliper_'+tag);
   assert(rim.position.distanceTo(cal.position)<1e-6);
   assert.equal(cal.rotation.y,0);assert.equal(rim.rotation.y,-s.angle);
 }
 assert(rough?maxTravel>.02&&maxRoll>.01:maxTravel<.0001&&maxRoll<.0001);
 console.log({rough,maxTravel,maxRoll});
 s.advance(.21,0);if(!rough)assert(s.pitch<0);
 for(let i=0;i<600;i++)s.advance(1/60,0);
 assert.equal(s.speed,0);assert(Math.abs(s.v)<.0001);
 rig.apply(null);assert.equal(root.getObjectByName('Wheel_Front_L').rotation.y,0);
}
for(const speed of [5,15,25,30,35,40,60,90,120]){
 const sim=new Ride(speed<=40);
 for(let i=0;i<3600;i++){
  sim.advance(1/60,speed);assert(Math.abs(sim.pitch)<.2&&Math.abs(sim.roll)<.2&&sim.w.every(w=>Math.abs(w.travel)<.16));
 }
}
for(const l of [-.79,.79])assert(Math.abs(height(0,l,true)-height(period,l,true))<1e-8);
console.log('Road, wheel and suspension checks passed');
const {bonnetRig}=await import('./src/bonnet.mjs');
const hood=root.getObjectByName('Hinge_Bonnet'),prop=root.getObjectByName('Hinge_BonnetProp');
const base=hood.position.clone(),lift=base.clone().set(-.03,0,.045),angle=47*Math.PI/180;
const move=bonnetRig(root,hood,angle,lift);
for(const t of [0,.4,.8,1,.9,.3,0]){
  hood.rotation.y=t*angle;hood.position.copy(base).addScaledVector(lift,t);move();root.updateMatrixWorld(true);
  for(const side of ['L','R']){
    const link=root.getObjectByName('HoodHingeLink_'+side),pin=root.getObjectByName('HoodHingePin_'+side);
    const end=link.localToWorld(base.clone().set(0,link.geometry.boundingBox.max.y,0));
    assert(end.distanceTo(pin.getWorldPosition(base.clone()))<.00001);
  }
  if(t===1){
    const length=Math.max(...prop.children.map(o=>o.geometry.boundingBox.max.z));
    const end=prop.localToWorld(base.clone().set(0,0,length));
    const error=end.distanceTo(root.getObjectByName('PropSocket').getWorldPosition(base.clone()));
    console.log('Prop tip to socket center (mm)',error*1000);assert(error<.012);
  }
  if(t===0)assert(prop.getWorldDirection(base.clone()).y<1e-5&&prop.getWorldDirection(base.clone()).z>.99);
}
for(const name of ['Front_L','Rear_L','Front_R','Rear_R','Tailgate']){
 const hinge=root.getObjectByName('Hinge_'+name),axis=name==='Tailgate'?'y':'z';
 const v=base.clone().set(.5,.1,.3),p=hinge.localToWorld(v.clone());
 hinge.rotation[axis]=1;assert(hinge.localToWorld(v.clone()).distanceTo(p)>.3);
 hinge.rotation[axis]=0;assert(hinge.localToWorld(v.clone()).distanceTo(p)<1e-6);
}
console.log('Panel checks passed');
