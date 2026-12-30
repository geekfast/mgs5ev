// SI units. Coordinates are forward, left, up. All travel is relative to static sag.
export const period=96, wheelbase=2.73, frontShare=.47, radius=(.4572+2*.225*.55)/2;
const mass=1650, unsprung=44, sprung=mass-4*unsprung, cgHeight=.52, kt=214000;
export const tags=['Front_L','Front_R','Rear_L','Rear_R'];
const tau=Math.PI*2;
export function height(s,l,rough){
  if(!rough)return 0;
  const phase=tau*s/period;
  const side=Math.max(-1,Math.min(1,l/.79));
  let z=.048*Math.sin(phase*7)+.028*Math.sin(phase*14+.9*side)+.014*Math.sin(phase*29+1.3*side)+.006*Math.sin(phase*53-side);
  const d=((s%24)+24)%24;
  for(const [at,width,amp,edge] of humps){
    const x=(d-at)/width;
    if(Math.abs(x)<1)z+=amp*(1+Math.cos(Math.PI*x))*.5*(1+side*edge)/(1+Math.abs(edge));
  }
  return z;
}
const humps=[[5,1.25,.085,.85],[12,.87,-.055,-1],[18,1.5,.095,-.2]];
export class Ride{
  constructor(rough){
    this.rough=rough;this.distance=this.speed=this.angle=this.z=this.v=this.pitch=this.dp=this.roll=this.dr=this.time=0;
    this.w=tags.map((tag,i)=>{
      const front=i<2,x=(front?1-frontShare:-frontShare)*wheelbase,l=i%2?-.79:.79;
      return {tag,x,l,k:front?25500:30900,c:front?2180:2510,load:mass*(front?frontShare:1-frontShare)*4.905,z:0,v:0,travel:0,contact:true};
    });
    if(rough)for(let i=0;i<600;i++)this.step(0,1/240);
  }
  advance(dt,goal){
    this.time+=Math.min(dt,.25);
    while(this.time>=1/240){this.step(goal/3.6,1/240);this.time-=1/240}
  }
  step(goal,h){
    const a=Math.min(2.65,Math.max(-5,(goal-this.speed)/h));
    this.speed+=a*h;this.distance+=this.speed*h;this.angle=(this.angle+this.speed*h/radius)%tau;
    let fz=0,mPitch=mass*a*cgHeight,mRoll=0;
    for(const w of this.w){
      w.travel=w.z-this.z-w.x*this.pitch-w.l*this.roll;
      w.dv=w.v-this.v-w.x*this.dp-w.l*this.dr;
    }
    for(let i=0;i<4;i++){
      const w=this.w[i],t=w.travel;
      const stop=Math.max(0,t-.058)+Math.min(0,t+.085);
      const force=w.k*t+w.c*w.dv*(w.dv<0?1.22:.85)+stop*180000+(t-this.w[i^1].travel)*(i<2?6200:4200);
      const s=this.distance+w.x,road=height(s,w.l,this.rough);
      const roadV=(height(s+.012,w.l,this.rough)-height(s-.012,w.l,this.rough))*this.speed/.024;
      const normal=Math.max(0,w.load+kt*(road-w.z)+225*(roadV-w.v));
      w.contact=normal>0;w.v+=h*(normal-w.load-force)/unsprung;w.z+=h*w.v;
      fz+=force;mPitch+=w.x*force;mRoll+=w.l*force;
    }
    this.v+=fz*h/sprung;this.dp+=mPitch*h/2480;this.dr+=mRoll*h/635;
    this.z+=this.v*h;this.pitch+=this.dp*h;this.roll+=this.dr*h;
  }
}
