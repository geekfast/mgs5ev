import * as THREE from 'three';
const $=(color,roughness=.78,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const floor=(g,m,y=-.025,x=0,z=0,sx=42,sz=42)=>box(g,sx,.05,sz,x,y,z,m);
const box=(g,w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.receiveShadow=true;g.add(o);return o};
const cyl=(g,r1,r2,h,x,y,z,m,n=12)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,n),m);o.position.set(x,y,z);o.receiveShadow=true;g.add(o);return o};
function line(g,w,d,x,z,color,y=.008){return box(g,w,.006,d,x,y,z,$(color,.74))}
function lamp(g,x,y,z,w=3){const mat=new THREE.MeshStandardMaterial({color:0xfaffff,emissive:0xeaffff,emissiveIntensity:2});box(g,w,.045,.13,x,y,z,mat);box(g,w+.1,.1,.2,x,y+.07,z,$(0x333a40))}
function plant(g,x,z,height=1.8,spread=.45){
  const wood=$(0x766352,.95), leaves=[$(0x355f3c),$(0x4b7549),$(0x738d4e)];
  cyl(g,.045,.07,height*.8,x,height*.4,z,wood,9);
  for(let i=0;i<9;i++){
    const angle=i*2.4,r=spread*(i%3?1:.6),obj=new THREE.Mesh(new THREE.IcosahedronGeometry(spread*.65,1),leaves[i%3]);
    obj.scale.set(1,.75,1);obj.position.set(x+Math.cos(angle)*r,height*.7+(i%3)*.22,z+Math.sin(angle)*r);g.add(obj)
  }
}
function palm(g,x,z,height=4.2){
  const bark=$(0x86765d,.95),green=[$(0x355e34),$(0x4c784a),$(0x66894f)];
  const stem=cyl(g,.085,.155,height,x,height/2,z,bark,11);stem.rotation.z=.09;
  const px=x-height*.045,py=height;
  for(let i=0;i<11;i++){
    const a=i*2*Math.PI/11;const pts=[];const indices=[];
    for(let j=0;j<=15;j++){const t=j/15,l=2.0*t,w=.29*Math.sin(Math.PI*t);const y=py+.62*Math.sin(Math.PI*t)-.5*t;pts.push(px+Math.cos(a)*l+Math.sin(a)*w,y,z+Math.sin(a)*l-Math.cos(a)*w,px+Math.cos(a)*l-Math.sin(a)*w,y,z+Math.sin(a)*l+Math.cos(a)*w);if(j<15){let q=j*2;indices.push(q,q+2,q+1,q+1,q+2,q+3)}}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));geo.setIndex(indices);geo.computeVertexNormals();const m=green[i%3].clone();m.side=THREE.DoubleSide;g.add(new THREE.Mesh(geo,m));
  }
}
function texture(kind,base){
  const c=document.createElement('canvas');c.width=c.height=256;let ctx=c.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,256,256);
  let r=42;const rng=()=>{r=(r*1664525+1013904223)>>>0;return r/4294967296};
  for(let i=0;i<9500;i++){const v=rng()>.5?255:0;ctx.fillStyle='rgba('+v+','+v+','+v+','+(rng()*.10)+')';ctx.fillRect(rng()*256,rng()*256,1+rng()*2,1+rng()*2)}
  if(kind==='tile'){ctx.strokeStyle='#8e8f87';ctx.lineWidth=2;ctx.strokeRect(1,1,254,254);ctx.beginPath();ctx.moveTo(128,0);ctx.lineTo(128,256);ctx.stroke()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(12,12);t.anisotropy=4;return t
}
const cfg={
  studio:{bg:0xd5dbd8,hemi:0xeef4ff,ground:0xaeb6ac,fill:1.8,sun:0xffffff,sunPower:2.5,env:1.35,fog:0xd5dbd8},
  garage:{bg:0x5e666c,hemi:0xd3e6ff,ground:0x61686e,fill:1.5,sun:0xe3edff,sunPower:1.9,env:.95,fog:0x5e666c},
  carport:{bg:0xc6d6da,hemi:0xe2f2ff,ground:0xc1b9a8,fill:2.0,sun:0xfff4df,sunPower:2.8,env:1.25,fog:0xc6d6da},
  beach:{bg:0x9ccce4,hemi:0xc9e9ff,ground:0xd8c89f,fill:2.2,sun:0xffdaad,sunPower:3.3,env:1.45,fog:0xa8d6e9}
};
export const environments={};
export function buildEnvironment(key){
  const settings=cfg[key],g=new THREE.Group();g.name=key;
  const sun=new THREE.DirectionalLight(settings.sun,settings.sunPower);sun.position.set(key==='beach'?-7:-4,7,5);g.add(sun);
  const hemi=new THREE.HemisphereLight(settings.hemi,settings.ground,settings.fill);g.add(hemi);
  const fill=new THREE.DirectionalLight(0xe8f4ff,.65);fill.position.set(4,4,-5);g.add(fill);
  if(key==='studio'){
    floor(g,$(0xbfc7c3,.65));
  }else if(key==='garage'){
    const concrete=$(0x797f82,.88);concrete.map=texture('noise','#a8aaa9');
    const wall=$(0x6b7174,.92),column=$(0x9fa3a3),dark=$(0x30383c),yellow=$(0xc0a05b);
    floor(g,concrete,-.035,0,0,46,46);box(g,38,.25,25,0,3.6,-5,wall);
    box(g,38,3.65,.25,0,1.8,-12,wall);box(g,38,.23,.3,0,1.0,-11.83,dark);box(g,38,.12,.31,0,1.22,-11.82,yellow);
    for(let x=-15;x<=15;x+=5){
      for(const z of [-8.5,1,9]){box(g,.48,3.65,.48,x,1.825,z,column);box(g,.51,.18,.51,x,.42,z,dark);box(g,.51,.12,.51,x,.62,z,yellow)}
      lamp(g,x,3.46,-4,3.7);lamp(g,x,3.46,4.1,3.7)
    }
    for(let z=-10;z<=10;z+=2.85)line(g,5.7,.065,-.1,z,0xe1e2d8);
    line(g,.065,20,2.85,0,0xe1e2d8);line(g,.065,20,-2.95,0,0xe1e2d8);
    for(const x of [-6,6])line(g,.10,18,x,0,0xdbc76a);
  }else if(key==='carport'){
    const paving=$(0xc5c0b1,.87);paving.map=texture('tile','#c7c4bb');
    floor(g,paving,-.03,0,0,32,30);const white=$(0xe3ded3,.88),wood=$(0x78634c,.75),dark=$(0x37413d,.8),glass=new THREE.MeshStandardMaterial({color:0x273f40,metalness:.4,roughness:.2});
    box(g,15,3.6,.48,1,1.8,-5.2,white);box(g,15.1,.22,4.0,1,3.65,-3.4,white);
    box(g,5.7,.22,5.2,.1,3.05,-.6,dark);for(const x of [-2.75,2.95])box(g,.17,3.1,.17,x,1.55,1.9,dark);
    for(let i=0;i<15;i++)box(g,.11,2.38,.12,-5.8+i*.19,1.2,-4.88,wood);
    box(g,3.15,2.15,.12,3.3,1.5,-4.91,glass);for(const x of [1.72,3.3,4.87])box(g,.045,2.17,.16,x,1.5,-4.83,dark);box(g,3.16,.045,.16,3.3,1.5,-4.83,dark);
    box(g,2.2,2.85,.18,-1.1,1.43,-4.9,wood);
    box(g,5.1,.37,1.2,5.2,.19,-3.1,$(0xada99b));box(g,4.9,.045,1.01,5.2,.39,-3.1,$(0x594d37));
    for(let i=0;i<5;i++)plant(g,3.4+i*.85,-3.15,1.15+i%2*.3,.32);
    box(g,2.3,.20,5.5,-5.2,.1,0,$(0xa89d86));plant(g,-5.2,-1.2,2.75,.65);plant(g,-5.2,1.2,1.65,.46);
    for(let i=0;i<5;i++)box(g,.8,.015,2.5,-5.3+i*2.5,.005,4.2,$(0xb9b6ac));
  }else{
    const asphalt=$(0x898b87,.95);asphalt.map=texture('noise','#999994');
    floor(g,$(0xd7c19a,.93),-.115,0,0,130,100);floor(g,asphalt,-.035,0,1,42,10);
    box(g,42,.14,.16,0,.03,-4.1,$(0xd9d7c9));line(g,38,.09,0,-3.85,0xf0e6ce);
    for(let x=-18;x<=18;x+=3)line(g,.07,5.8,x,0.1,0xf0e6ce);
    const ocean=new THREE.Mesh(new THREE.PlaneGeometry(180,100),new THREE.MeshStandardMaterial({color:0x4a9eb0,roughness:.30,metalness:.08}));ocean.rotation.x=-Math.PI/2;ocean.position.set(0,-.07,-65);g.add(ocean);
    for(let i=0;i<9;i++){const s=line(g,70,.12+i*.022,0,-14-i*2.2,0xbde4e1,-.058);s.material.transparent=true;s.material.opacity=.35-i*.025}
    for(const [x,z,h] of [[-8,-6,4.5],[7,-7,4.8],[-15,-9,4.1],[16,-8,5.1]])palm(g,x,z,h);
    const rail=$(0x777a6d,.85);for(let x=-20;x<=20;x+=2.5){box(g,.12,.78,.12,x,.39,-4.5,rail);box(g,2.5,.08,.08,x+1.22,.65,-4.5,rail)}
  }
  return {group:g,settings}
}
