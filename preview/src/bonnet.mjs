// All points are in Blender coordinates under the suspended body.
export function bonnetRig(root,hinge,angle,lift){
  const prop=root.getObjectByName('Hinge_BonnetProp'),socket=root.getObjectByName('PropSocket');
  if(!prop||!socket)return ()=>{};
  const up=prop.position.clone().set(0,0,1),along=up.clone().set(0,1,0);
  const rest=prop.quaternion.clone();
  const opened=socket.position.clone().applyAxisAngle(along,angle).add(hinge.position).add(lift).sub(prop.position);
  const deployed=rest.clone().setFromUnitVectors(up,opened.normalize());
  const links=['L','R'].map(side=>{
    const link=root.getObjectByName('HoodHingeLink_'+side),pin=root.getObjectByName('HoodHingePin_'+side);
    const length=link.geometry.boundingBox.max.y;
    return {link,pin,length,delta:up.clone()};
  });
  return ()=>{
    const t=Math.max(0,Math.min(1,(hinge.rotation.y/angle-.72)/.28));
    prop.quaternion.slerpQuaternions(rest,deployed,t*t*(3-2*t));
    for(const {link,pin,length,delta} of links){
      delta.copy(pin.position).applyQuaternion(hinge.quaternion).add(hinge.position).sub(link.position);
      link.scale.y=delta.length()/length;
      link.quaternion.setFromUnitVectors(along,delta.normalize());
    }
  };
}
