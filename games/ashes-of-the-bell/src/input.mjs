const norm=Math.hypot(11,15);
export function moveVector(keys){
 const u=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
 const v=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
 return screenVector(u,v);
}
function screenVector(u,v){
 const l=Math.max(1,Math.hypot(u,v))*norm;
 return {moveX:(u*15+v*11)/l,moveZ:(-u*11+v*15)/l};
}
export function toAction(code){return ({KeyF:'attack',KeyQ:'skill',Space:'dodge',ShiftLeft:'dodge',ShiftRight:'dodge',KeyW:'move',KeyA:'move',KeyS:'move',KeyD:'move',ArrowUp:'move',ArrowDown:'move',ArrowLeft:'move',ArrowRight:'move'})[code]??null;}
export function inputWhenInactive({aimX,aimZ}){return {moveX:0,moveZ:0,aimX,aimZ,attack:false,skill:false,dodge:false,choose:0};}
export function qtile(data,p){if(!data.length)return null;const d=[...data].sort((a,b)=>a-b);return d[Math.min(d.length-1,Math.max(0,Math.ceil(p*d.length)-1))];}

const axesDeadZone=.22;
function stick(axes,index){
 const axis=i=>Number.isFinite(axes?.[i])?Math.max(-1,Math.min(1,axes[i])):0;
 const x=axis(index),y=axis(index+1),d=Math.hypot(x,y);
 if(d<=axesDeadZone)return null;
 const scale=(Math.min(1,d)-axesDeadZone)/(1-axesDeadZone)/d;
 return screenVector(x*scale,y*scale);
}
const inactive=Object.freeze({status:'waiting',layout:null,connected:false,active:false,attack:false,move:null,look:null,press:Object.freeze({}),nav:null});
function controllerLayout(pad){
 const id=String(pad.id??'');
 return /(?:^|[^a-f\d])057e\s*(?:[-:/]|product:\s*)\s*2009(?:$|[^a-f\d])|\b(?:nintendo\s+)?switch\s+pro\s+controller\b|^pro controller(?:\s*\(|$)/i.test(id)?'switch':'standard';
}
export function createGamepadInput(getPads=()=>globalThis.navigator?.getGamepads?.()){
 let index=null, id=null, gate=false, previous={}, previousNav=null;
 function poll(){
  let seen=[],blocked=false;
  try{const raw=getPads();blocked=raw==null;seen=Array.from(raw??[]).filter(p=>p?.connected);}catch{blocked=true;}
  const pads=seen.filter(p=>p.mapping==='standard');
  let pad=pads.find(p=>p.index===index&&p.id===id);
  if(!pad){
   if(index!==null)gate=true;
   pad=pads[0];index=pad?.index??null;id=pad?.id??null;previous={};previousNav=null;
  }
  if(!pad)return blocked?{...inactive,status:'blocked'}:seen.length?{...inactive,status:'unmapped'}:inactive;
  const layout=controllerLayout(pad),isSwitch=layout==='switch';
  const down=i=>!!(pad.buttons?.[i]?.pressed||pad.buttons?.[i]?.value>.55);
  const move=stick(pad.axes,0),look=stick(pad.axes,2);
  const now={confirm:down(isSwitch?1:0),dodge:down(isSwitch?0:1),attack:down(2)||down(5),skill:down(3)||down(4),pause:down(9)};
  const x=pad.axes?.[0]||0,y=pad.axes?.[1]||0;
  const dir=down(12)?'up':down(13)?'down':down(14)?'left':down(15)?'right':
   Math.max(Math.abs(x),Math.abs(y))<.63?null:
   Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up');
  const active=Boolean(move||look||dir||Object.values(now).some(Boolean));
  if(gate){
   if(!active){gate=false;previous={};previousNav=null;}
   return {...inactive,status:'ready',layout,connected:true};
  }
  const press={};
  for(const key in now)press[key]=!!now[key]&&!previous[key];
  const nav=dir===previousNav?null:dir;
  previous=now;previousNav=dir;
  return {status:'ready',layout,connected:true,active,attack:now.attack,move,look,press,nav};
 }
 return {poll,suppress:()=>{gate=true;}};
}
