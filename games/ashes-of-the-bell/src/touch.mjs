import {moveVector} from './input.mjs';

// One camera basis for keys, touch movement and independently aimed swipes.
const right=moveVector(new Set(['KeyD'])), down=moveVector(new Set(['KeyS']));
export function stickVector(u,v,range,aim=false){
  const distance=Math.hypot(u,v), dead=aim?10:Math.min(8,range*.16);
  if(!Number.isFinite(distance)||distance<=dead||!(range>dead))return null;
  const scale=(aim?1:Math.min(1,(distance-dead)/(range-dead)))/distance;
  const dx=u*scale,dy=v*scale;
  return {moveX:dx*right.moveX+dy*down.moveX,moveZ:dx*right.moveZ+dy*down.moveZ};
}

export function createTouchInput(host,fire){
  const nodes={move:host.querySelector('[data-pad]')};
  for(const b of host.querySelectorAll('[data-touch]'))nodes[b.dataset.touch]=b;
  const owned=new Map(), state={move:null,attack:false,look:null};
  const cooldowns={};
  function update(name,e){
    const owner=owned.get(name);
    if(!owner||owner.id!==e.pointerId)return;
    const x=e.clientX-owner.x, y=e.clientY-owner.y;
    if(name==='move'){
      const old=state.move;
      state.move=stickVector(x,y,owner.radius);
      const scale=state.move?Math.min(1,owner.radius/Math.hypot(x,y)):0;
      nodes.move.style.setProperty('--dx',(x*scale).toFixed(1)+'px');
      nodes.move.style.setProperty('--dy',(y*scale).toFixed(1)+'px');
      if(!old&&state.move)fire('move',e);
    }else if(name==='attack'){
      state.look=stickVector(x,y,owner.radius,true);
      nodes.attack.classList.toggle('aiming',!!state.look);
      if(state.look)nodes.attack.style.setProperty('--bearing',Math.atan2(y,x)+'rad');
    }
  }
  function release(name,id){
    if(owned.get(name)?.id!==id)return;
    owned.delete(name);
    const el=nodes[name];
    el.classList.remove('held','aiming');
    if(name==='move'){
      state.move=null;el.style.removeProperty('--dx');el.style.removeProperty('--dy');
    }else if(name==='attack'){
      state.attack=false;state.look=null;
    }
    if(el.hasPointerCapture(id))el.releasePointerCapture(id);
  }
  for(const [name,el] of Object.entries(nodes)){
    el.addEventListener('contextmenu',e=>e.preventDefault());
    el.addEventListener('pointerdown',e=>{
      if(host.hidden||e.button!==0||owned.has(name))return;
      e.preventDefault();
      const rect=el.getBoundingClientRect();
      // Move is absolute within its base; aim is relative to the initial thumb
      // position, so an off-centre press still gives automatic target selection.
      const x=name==='move'?rect.left+rect.width/2:e.clientX;
      const y=name==='move'?rect.top+rect.height/2:e.clientY;
      el.setPointerCapture(e.pointerId);
      owned.set(name,{id:e.pointerId,x,y,radius:rect.width*.31});
      el.classList.add('held');
      if(name==='attack')state.attack=true;
      if(name!=='move')fire(name,e);
      update(name,e);
    });
    el.addEventListener('pointermove',e=>update(name,e));
    for(const type of ['pointerup','pointercancel','lostpointercapture'])
      el.addEventListener(type,e=>release(name,e.pointerId));
  }
  function clear(){
    for(const [name,owner] of owned)release(name,owner.id);
  }
  function setCooldown(name,remaining,total,empty=false){
    const pct=Math.max(0,Math.min(100,Math.ceil(100*remaining/total)));
    const key=pct+':'+empty;
    if(cooldowns[name]===key)return;
    cooldowns[name]=key;
    const el=nodes[name];
    el.style.setProperty('--remaining',pct+'%');
    el.classList.toggle('cooling',pct>0||empty);
    el.setAttribute('aria-disabled',String(pct>0||empty));
  }
  return {state,clear,setCooldown};
}
