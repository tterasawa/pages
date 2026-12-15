import { Euler, Quaternion, Vector3 } from 'three';
import { clamp, PI } from './visual-forge.mjs';

// One trajectory for the metal and the painted wake. In the facing frame +Z is
// ahead. The second cut's guard is the third's anticipation: no delayed input.
export function stroke(combo,age){
  const k=clamp((age+.62)/(combo===2?7.52:6.52));
  return k*k*(3-2*k);
}
export function swordLine(combo,u,out){
  const curve=Math.sin(PI*u);
  if(combo===1){
    out.yaw=1.17-2.14*u;
    out.elevation=.013-.329*u+.081*curve;
    out.lean=.055+.11*u+.047*curve;
    out.turn=.39-1.02*u;
    out.bank=.029-.118*u;
  }else if(combo===2){
    out.yaw=-.97+1.14*u+.405*curve;
    out.elevation=-.316+1.81*u-.156*curve;
    out.lean=.165-.343*u;
    out.turn=-.63+.87*u;
    out.bank=-.089+.158*u;
  }else{
    out.yaw=.17-.576*u+.061*curve;
    out.elevation=1.494-1.94*u;
    out.lean=-.178+.501*u;
    out.turn=.24-.544*u;
    out.bank=.069-.114*u;
  }
  return out;
}

// Calibrate once from the baked blade, so the hand, pauldron, hilt and tip
// remain one rigid object. No new mesh, bone, material or per-frame allocation.
export function createSwordDance(body,mantle,arms,feet){
  const [shield,arm]=arms, v=new Vector3(), tip=new Vector3();
  const position=arm.geometry.attributes.position;
  for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i);
    if(v.lengthSq()>tip.lengthSq())tip.copy(v);
  }
  const rotation=new Euler(0,0,0,'YXZ'), pose={}, aim=new Quaternion(), torso=new Quaternion();
  const neutral=new Quaternion().setFromEuler(rotation.set(-Math.asin(tip.y/tip.length()),
    Math.atan2(tip.x,tip.z),0)).invert();
  return function cut(combo,age,reduced){
    const release=combo===1?16:combo===2?18:10;
    const rest=clamp((age-release)/7);
    if(rest>=1)return;
    const blend=1-rest*rest*(3-2*rest);
    const u=stroke(combo,age), s=swordLine(combo,u,pose);
    const push=Math.sin(u*PI), force=blend*(reduced?.45:1);
    body.rotation.x+=(s.lean-body.rotation.x)*force;
    body.rotation.y+=(s.turn-body.rotation.y)*force;
    body.rotation.z+=s.bank*force;
    // Compensate for the lower foot as the hips pitch around the planted leg.
    body.position.y+=force*(.043+(combo===2?.012*push:combo===3?-.005*u:-.003*push));
    // Countersteer the torso in arm space, keeping the edge on the intended arc.
    torso.copy(body.quaternion).invert();
    aim.setFromEuler(rotation.set(-s.elevation,s.yaw,-s.bank)).multiply(neutral).premultiply(torso);
    arm.quaternion.slerp(aim,blend*(reduced?.79:1));
    shield.rotation.x-=force*(.29+.34*push+.28*s.turn);
    shield.rotation.y+=force*(.36-.65*s.turn);
    shield.rotation.z-=force*(.18+.15*push);
    mantle.rotation.x-=force*(.25*push+.23*s.lean);
    mantle.rotation.y=-s.turn*force*.6;
    mantle.rotation.z+=force*(.19*push-.36*s.bank);
    for(let i=0;i<2;i++)feet[i].rotation.x+=force*((i?.17:-.22)*push-s.lean*.64);
  };
}
