import * as T from 'three';
import { createModels } from './models.mjs';
import { recoilPose, hitSwingDelay } from './visual-impact.mjs';
import { createEffects } from './visual-effects.mjs';
import { createCrypt, createFrontispiece } from './visual-crypt.mjs';

export function createView(){
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,110);
  const point=new T.Vector3(), ray=new T.Raycaster(), plane=new T.Plane(new T.Vector3(0,1,0),0);
  const impactCamera=camera.clone();
  let frame,unit;
  function fit(rect,title=false) {
    const {width,height}=rect;
    frame=rect;
    const aspect=width/height;
    const h=title?Math.max(10.82,7.7/aspect):Math.max(22.44,31.73/aspect);
    const w=h*aspect;
    unit=h/height;
    Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});
    if(title){
      const x=-w*Math.max(0,Math.min(.191,(aspect-.81)*.48)),y=aspect<.88?2.5:4.68;
      camera.position.set(x, y-3.46,32);
      camera.lookAt(x,y,0);
    }else{
      camera.position.set(22,32.31,30);
      camera.lookAt(0,.31,0);
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    impactCamera.copy(camera);
  }
  // Clip-shift only the world submission. The logical view used by mouse,
  // pad and touch stays bit-stable, even during a diagonal screen kick.
  function forDraw(offset){
    if(!offset||(!offset.x&&!offset.y))return camera;
    const matrix=impactCamera.projectionMatrix;
    matrix.elements[12]=camera.projectionMatrix.elements[12]+2*offset.x/frame.width;
    matrix.elements[13]=camera.projectionMatrix.elements[13]-2*offset.y/frame.height;
    impactCamera.projectionMatrixInverse.copy(matrix).invert();
    return impactCamera;
  }
  function project(x,z,y=0){
    point.set(x,y,z).project(camera);
    return {x:frame.left+(point.x+1)*frame.width/2,y:frame.top+(1-point.y)*frame.height/2};
  }
  function unproject(x,y){
    point.set(2*(x-frame.left)/frame.width-1, 1-2*(y-frame.top)/frame.height,0);
    ray.setFromCamera(point,camera);
    const ground=ray.ray.intersectPlane(plane,point);
    return {x:ground?.x??0,z:ground?.z??0};
  }
  return {camera,fit,project,unproject,forDraw,get unit(){return unit;}};
}

export function createRenderer(canvas,{pixelRatioCap=1.5}={}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  const view=createView(), models=createModels();
  const world=new T.Scene(), titleScene=new T.Scene();
  world.background=new T.Color(0x0e151b);titleScene.background=new T.Color(0x151216);
  const crypt=createCrypt(world), cover=createFrontispiece(titleScene,models);
  const effects=createEffects(world), active=new Map(),pool=new Map();
  let lastTick=-1,room=-1,title=false,screen,dpr=1,frames=0;

  function resize(){
    const box=canvas.getBoundingClientRect();
    screen={width:Math.max(1,box.width),height:Math.max(1,box.height),left:box.left,top:box.top};
    const {width,height}=screen;
    dpr=Math.min(pixelRatioCap,window.devicePixelRatio||1,Math.sqrt(2770000/(width*height)));
    renderer.setPixelRatio(dpr);
    renderer.setSize(width,height,false);
    view.fit(screen,title);
  }
  resize();

  function release(id,rec) {
    rec.root.visible=false;active.delete(id);
    pool.get(rec.kind).push(rec);
  }
  function clear(){
    for(const [id,r] of active) release(id,r);
    effects.clear();lastTick=-1;
  }
  function stage(id,state,kind,tick) {
    let r=active.get(id);
    if(r&&r.kind!==kind){release(id,r);r=null;}
    if(!r){
      if(!pool.has(kind))pool.set(kind,[]);
      r=pool.get(kind).pop();
      if(!r){r={...models.actor(kind),kind};world.add(r.root);}
      Object.assign(r,{x:state.x,z:state.z,phase:0,move:0,swing:-100,combo:0,freezeAt:-100,freezeUntil:-100,seen:tick});
      r.root.visible=true;active.set(id,r);
    }
    const dt=tick-r.seen;
    if(dt>0) {
      const d=Math.hypot(state.x-r.x,state.z-r.z);
      r.phase+=d*(kind==='boss'?1.12:3.62);
      r.move+=(Math.min(1,d*30/dt)-r.move)*Math.min(1,.46*dt);
    }
    r.seen=tick;r.x=state.x;r.z=state.z;
    r.root.position.set(state.x,0,state.z);
    return r;
  }
  function render(snapshot,ui={}){
    const s=snapshot, low=!!ui.reducedMotion;
    if(title!==!!ui.title) {
      title=!!ui.title;
      view.fit(screen,title);clear();
    }
    if(title){
      cover.update(low?0:ui.time??performance.now()/1000,low);
      renderer.render(titleScene,view.camera);frames++;return;
    }
    if(s.tick<lastTick||s.room!==room){clear();room=s.room;}
    const tick=s.tick;
    const p=stage('player',s.player,'player',tick);
    for(const e of s.enemies)stage(e.id,e,e.kind,tick);
    for(const event of s.events||[]){
      if(event.type==='attack'||event.type==='skill'){
        p.swing=tick;p.combo=event.type==='attack'?event.combo:0;p.freezeUntil=-100;
      }
      if(event.type==='dodge'){p.combo=0;p.swing=-100;p.freezeUntil=-100;}
      if(event.type==='hit'){
        const hold=hitSwingDelay(event,low);
        if(hold&&tick>p.freezeUntil){
          // Lock the *end* of a connecting stroke, not its raised guard.
          p.freezeAt=tick+(p.combo===2?7:p.combo?6:0);p.freezeUntil=p.freezeAt+hold;
        }
      }
      if(event.type==='impact'&&active.has(event.source))active.get(event.source).swing=tick;
    }
    for(const [id,r] of active) {
      const state=id==='player'?s.player:s.enemies.find(e=>e.id===id);
      if(!state){release(id,r);continue;}
      const poseTick=!low&&tick>=r.freezeAt&&tick<=r.freezeUntil?r.freezeAt:tick, swing=(poseTick-r.swing+1)/14; const {pitch,bank}=recoilPose(state,r.kind,low);r.root.rotation.order="YXZ";r.root.rotation.x=pitch;r.root.rotation.z=bank;
      r.pose(state,{time:tick/60+(Number(id)||0)*.68,move:r.move,phase:r.phase,
         attack:swing<=1?swing:0,combo:r.combo,cutAge:poseTick-r.swing,reduced:low,dead:id==='player'&&s.phase==='dead'});
    }
    crypt.update(s,low);
    effects.draw(s,low,view.unit,ui);
    lastTick=tick;
    renderer.render(world,view.forDraw(low?null:ui.kick));frames++;
  }

  // Warm the common scene variants before the first interactive frame.
  renderer.compile(world,view.camera);renderer.compile(titleScene,view.camera);
  function stats() {
    const {render,memory,programs}=renderer.info;
    return {frames,drawCalls:render.calls,triangles:render.triangles,programs:programs?.length,
      geometries:memory.geometries,textures:memory.textures,actors:active.size,
      width:canvas.width,height:canvas.height,pixelRatio:dpr,three:T.REVISION};
  }
  function dispose(){
    effects.dispose();models.dispose();crypt.dispose();cover.dispose();renderer.dispose();
  }
  return {render,resize,project:view.project,unproject:view.unproject,stats,dispose};
}

