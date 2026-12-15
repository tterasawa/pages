import {isFinisherContact} from './vfx-player.mjs';

const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
export function recoilPose(s,kind,reduced=false){
 if(reduced||!(s.hit>0)||s.dodgeTicks>0)return {pitch:0,bank:0};
 const ratio=clamp(s.hit/(s.hitMax||7)), roll=kind==='boss'?.15:kind==='brute'?.22:kind==='player'?.29:.32;
 const strength=roll*clamp(s.hitWeight??1,.4,1.5)*ratio*ratio, a=s.facing||0;
 return {pitch:strength*((s.hitX||0)*Math.sin(a)+(s.hitZ||0)*Math.cos(a)),bank:-strength*((s.hitX||0)*Math.cos(a)-(s.hitZ||0)*Math.sin(a))};
}
export function hitSwingDelay(e,reduced=false){
 if(reduced||e.type!=='hit'||e.target==='player')return 0;
 return (e.weight??1)>1.12?3:2;
}
export function impactAccent(e){
 const weight=clamp(e.weight??1,.35,1.45), received=e.target==='player';
 return {angle:Math.atan2(e.dx||0,e.dz||0),received,radius:.53+weight*.50};
}

// Same horizontal/vertical screen basis as the fixed isometric camera at
// (22, 32.31, 30) looking at (0, .31, 0). Perspective is never in the input path.
export function screenDirection(dx,dz){
  const x=30*dx-22*dz,y=(22*dx+30*dz)*32/Math.hypot(22,32,30);
  const n=Math.hypot(x,y);
  return n>1e-8?{x:x/n,y:y/n}:{x:0,y:-1};
}
// The incoming cue points back at the source. Use viewport pixels first:
// treating 50% of width and 50% of height as equal distorts diagonal hits.
export function sourceEdge(direction,width,height){
  const x=direction.x/width,y=direction.y/height;
  const k=50/Math.max(Math.abs(x),Math.abs(y));
  return {x:50-k*x,y:50-k*y};
}

// Pick just one focal point for a connecting finisher even if several enemies
// are struck on the same input. The original simulation events are immutable.
export function skylightFocus(events){
  const swing=events.find(e=>e.type==='attack'&&e.combo===3);
  if(!swing)return null;
  const dx=Math.sin(swing.facing),dz=Math.cos(swing.facing);
  let best=-Infinity,focus=null;
  for(const e of events){
    if(!isFinisherContact(e))continue;
    const alignment=e.dx*dx+e.dz*dz;
    if(alignment>best){best=alignment;focus=e;}
  }
  return focus;
}

const still=Object.freeze({x:0,y:0});
function force(hit){
  if(hit.type!=='hit'||!(hit.amount>0))return 0;
  if(hit.target==='player')return hit.weight>1.1?.0078:.00485;
  return hit.kind==='resonance'?.0066:hit.kind==='finisher'?.00555:
    hit.kind==='flame'?.0034:.00166;
}
// Milliseconds, not frame count. Hold the first few milliseconds for legibility
// at low frame rates, then articulate one reverse note and a tiny settling tail.
export function createImpactCamera(){
  let start=-Infinity,direction=still,gain=0,span=0;
  const reset=()=>{start=-Infinity;gain=span=0;};
  function step(events,now,short,enabled){
    if(!enabled){reset();return still;}
    const focus=events.length>1?skylightFocus(events):null;
    let best=0,hit;
    for(const e of events){
      const strength=force(e);
      if(!strength)continue;
      // The player being struck must win over a concurrent outgoing AoE.
      const received=e.target==='player';
      const sameSide=received===(hit?.target==='player');
      const preferred=sameSide ? strength>best||(strength===best&&e===focus) : received;
      if(!hit||preferred){
        best=strength;hit=e;
      }
    }
    if(hit&&(now-start>=52||best>gain||hit.target==='player')){
      start=now;gain=best;span=gain<.003?112:178;
      direction=screenDirection(hit.dx,hit.dz);
    }
    const age=now-start;
    if(!gain||age<0||age>=span){reset();return still;}
    const u=clamp((age-8)/(span-8));
    const amplitude=Math.min(9,short*gain)*(1-u)**2;
    const along=amplitude*Math.cos(2.77*Math.PI*u),side=.175*amplitude*Math.sin(2.77*Math.PI*u);
    return {x:direction.x*along-direction.y*side,y:direction.y*along+direction.x*side};
  }
  return {step,reset};
}

// Always put the exact live value in front. A separate bright layer records
// the last health lost, never health gained. Rebase a second hit on its tail.
export function lifeEcho(){
  let prior,from=0,born=-Infinity;
  function sample(now){
    const u=clamp((now-born-100)/310);
    return prior+(from-prior)*(1-u)**2*(1+2*u);
  }
  return {
    reset(){prior=undefined;},
    step(value,now,noEcho=false){
      if(noEcho||prior===undefined||value>prior){from=prior=value;born=-Infinity;return value;}
      if(value<prior){from=sample(now);prior=value;born=now;}
      return sample(now);
    }
  };
}

export function numberPose(e,t,low=false){
  const heavy=e.kind==='finisher'||e.kind==='resonance';
  const u=clamp(t/.36), rise=1-(1-t)**3;
  const punch=Math.sin(Math.min(1,u*1.9)*Math.PI)*(1-u);
  const scale=low?1:(heavy?1.27:1.03)+(heavy?.60:.34)*punch;
  return {scale,lift:low?.74:.51+.88*rise,alpha:1-clamp((t-.54)/.46)**1.45};
}

// Only a presentation copy is changed here. On compact views a 25 can
// otherwise cover the 15 from the previous cut for several frames.
export function placeNumber(hit,older,unit,low){
  if(hit.type!=='hit'||hit.target==='player'||(!low&&unit<.035))return;
  const ground=Math.hypot(22,30),height=Math.hypot(ground,32);
  const gap=unit*(low?16:24);
  for(const other of older){
    if(other.type!=='hit'||other.target==='player'||other.hideNumber)continue;
    if(other.target===hit.target){other.hideNumber=true;continue;}
    if(other.born!==hit.born)continue;
    // Project just the separation onto the camera's right and up axes.
    const x=hit.x-other.x,z=hit.z-other.z;
    if(Math.abs((30*x-22*z)/ground)>unit*(low?24:40))continue;
    const dy=((hit.head-other.head)*ground-(22*x+30*z)*32/ground)/height
             +(hit.labelRise||0)-(other.labelRise||0);
    if(Math.abs(dy)>=gap)continue;
    const upper=dy<0?other:hit;
    upper.labelRise=Math.min(2*gap,(upper.labelRise||0)+gap-Math.abs(dy));
  }
}
