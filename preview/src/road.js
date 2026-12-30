import * as T from 'three';
import {height,period,frontShare,wheelbase,tags,Ride} from './ride.mjs';
const cg=-1.398044+wheelbase*(1-frontShare);
export function rigCar(root){
  const body=new T.Group(),origin=new T.Group();
  body.position.set(cg,0,.52);origin.position.copy(body.position).negate();
  for(const obj of [...root.children])if(!/^(Wheel|Caliper)_/.test(obj.name))origin.add(obj);
  body.add(origin);root.add(body);
  const wheels=tags.map(tag=>{
    const rim=root.getObjectByName('Wheel_'+tag),brake=root.getObjectByName('Caliper_'+tag);
    return {rim,brake,z:rim.position.z};
  });
  return {origin,apply(sim){
    body.position.z=.52+(sim?.z||0);
    body.rotation.set(-(sim?.roll||0),sim?.pitch||0,0);
    wheels.forEach(({rim,brake,z},i)=>{
      rim.position.z=brake.position.z=z+(sim?.w[i].z||0);
      rim.rotation.y=sim ? -sim.angle : 0;
    });
  }};
}
function pavement(rough){
  const c=document.createElement('canvas');c.width=2048;c.height=512;
  const ctx=c.getContext('2d');let seed=82;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  ctx.fillStyle=rough?'#9b7856':'#44484a';ctx.fillRect(0,0,2048,512);
  for(let i=0;i<145000;i++){
    ctx.fillStyle=rand()<.5?'#ffffff21':'#16111230';ctx.fillRect(rand()*2048,rand()*512,rand()*(rough?6:2),rand()*2);
  }
  for(const y of [205,307]){
    const g=ctx.createLinearGradient(0,y-23,0,y+23);
    g.addColorStop(0,'#00000000');g.addColorStop(.5,rough?'#43270644':'#00000015');g.addColorStop(1,'#00000000');
    ctx.fillStyle=g;ctx.fillRect(0,y-23,2048,46)
  }
  if(!rough){
    ctx.fillStyle='#f5f4dd';ctx.fillRect(0,375,2048,7);
    for(let x=0;x<2048;x+=512)ctx.fillRect(x,126,205,8);
    ctx.fillStyle='#d8a340';ctx.fillRect(0,6,2048,6);
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;tex.anisotropy=8;return tex;
}
export function roadScene(rough){
  const group=new T.Group(),sim=new Ride(rough),map=pavement(rough);
  const road=new T.MeshStandardMaterial({map,roughness:.97}),grass=new T.MeshStandardMaterial({color:rough?0x92855c:0x829758});
  const trunk=new T.MeshStandardMaterial({color:0x665041}),leaf=new T.MeshStandardMaterial({color:rough?0x53683e:0x3d694d});
  const white=new T.MeshBasicMaterial({color:0xeeeeea}),black=new T.MeshBasicMaterial({color:0x333b42}),amber=new T.MeshBasicMaterial({color:0xffb233});
  const tile=new T.Group();
  function ribbon(widths,mat,drop){
    const p=[],uv=[],idx=[],n=rough?960:24,cols=widths.length;
    for(let i=0;i<=n;i++){
      const x=period*(i/n-.5);
      widths.forEach((l,j)=>{
        const z=height(-x,l,rough)-drop;
        p.push(x,z,l);uv.push(i/n*3,(l+4)/8);
        const k=i*cols+j;
        if(j&&i)idx.push(k-cols-1,k-cols,k,k-cols-1,k,k-1);
      });
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
    tile.add(new T.Mesh(geo,mat))
  }
  ribbon([-4,-2,-.79,-.395,0,.395,.79,2,4],road,0);
  ribbon([-110,-4,-.79,0,.79,4,110],grass,.025);
  const unit=new T.BoxGeometry(),crown=new T.IcosahedronGeometry(1,1);
  function add(geo,mat,x,y,z,w,h,d){
    const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(w,h,d);tile.add(o);return o
  }
  for(const side of [-1,1]){
    for(let i=0;i<12;i++){
      const x=i*8-46,l=side*4.32,y=height(-x,l,rough);
      add(unit,white,x,y+.36,l,.12,.79,.10);add(unit,black,x,y+.64,l,.13,.18,.11);add(unit,amber,x,y+.66,l,.14,.065,.075);
      const z=side*(9+6*Math.sin(i*17+side)**2),h=3.2+1.5*Math.sin(i*9+side);
      add(unit,trunk,x,y+h*.42,z,.24,h,.24);add(crown,leaf,x,y+h,z,1.7,h*.6,1.65);
      add(crown,leaf,x+2,y+.3,z*.73,1.7,.76,1.2)
    }
  }
  for(let i=-1;i<=1;i++){const o=tile.clone();o.position.x=i*period;group.add(o)}
  const shadows=[];
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#000a');g.addColorStop(.62,'#0006');g.addColorStop(1,'#0000');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  for(const w of [...sim.w,{x:0,l:0}]){
    const o=new T.Mesh(new T.PlaneGeometry(w.l?.66:5.7,w.l?.42:2.8,48,12),shadowMat);
    o.geometry.rotateX(-Math.PI/2);o.position.set(cg-w.x,0,w.l);o.frustumCulled=false;shadows.push(o)
  }
  return {group,shadows,sim,update(){
    group.position.x=cg+sim.distance%period;
    for(const o of shadows){
      const p=o.geometry.attributes.position;
      for(let i=0;i<p.count;i++)p.setY(i,height(sim.distance+cg-o.position.x-p.getX(i),p.getZ(i)+o.position.z,rough)+.003);
      p.needsUpdate=true;
    }
  }}
}
