import * as T from 'three';
import { createChorus } from './vfx-chorus.mjs';
import { impactAccent, lifeEcho, numberPose, screenDirection, skylightFocus, placeNumber } from './visual-impact.mjs';
import { createPlayerVfx, isFinisherContact } from './vfx-player.mjs';
import { drawEnemyVfx, enemyVfxGLSL } from './vfx-enemy.mjs';
import { PI, clamp, dice } from './visual-forge.mjs';

export {skylightFocus};

export function warningState(w) {
  return {radius:w.radius,progress:clamp(1-w.ticksLeft/Math.max(1,w.duration))};
}

export function resolveVfxSource(event,enemies) {
  const actor=enemies.find(a=>a.id===event.source);
  return actor?{...event,sourceKind:actor.kind,sourceX:actor.x,sourceZ:actor.z,sourceFacing:actor.facing}:event;
}

// A terminal simulation has no more ticks. Wind down only transient effects,
// without making the camera, actors, or gameplay clock advance.
export function createEffectClock() {
  let terminal,elapsed=0,last=0;
  return (tick,phase,now,paused)=>{
    if(phase!=='won'&&phase!=='dead'){terminal=null;return tick;}
    if(terminal!==phase){terminal=phase;last=now;elapsed=0;}
    if(!paused)elapsed=Math.min(106,elapsed+Math.max(0,now-last)*60);
    last=now;return tick+elapsed;
  };
}

// All projected markings share one program. In particular attacks and the first
// nova cannot trigger a late shader variant. X points right and +Z is forward.
const vertex = `
  varying vec2 p;
  void main(){
    p = (uv-.5)*vec2(2.08,-2.08);
    gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const fragment = `
  varying vec2 p;
  uniform float mode,t,dir,arc,bold;
  float line(float x,float c,float width,float aa){
    return 1.-smoothstep(width,width+aa,abs(x-c));
  }
  void main(){
    float r=length(p);
    float a=atan(p.x,p.y)-dir;
    float k=abs(atan(sin(a),cos(a)));
    float aa=max(fwidth(r),.002);
    float edge=line(r,.981,.012,aa);
    float inside=1.-smoothstep(.979,1.,r);
    float spoke=abs(fract(a*1.27323955+.5)-.5);
    vec3 gold=vec3(1.,.747,.302);
    vec3 ice=vec3(.39,.959,1.);
    vec3 col=gold;
    float alpha=0.;
    if(mode<.5){
      vec2 q=p+vec2(.16,-.14);
      float base=1.-smoothstep(.0,.71,length(q));
      alpha=.54*base+.38*pow(max(0.,1.-r),1.1);
      col=vec3(.025,.025,.052);
    } else if(mode<1.5){
      // Open ring and directional lozenge.
      float ring=line(r,.784,.019,aa)*smoothstep(.17,.23,k);
      float arrow=1.-smoothstep(.12,.15,abs(r-.877)*1.07+k*.66);
      alpha=max(ring*.85,arrow);
      col=mix(vec3(1.,.89,.59),ice,bold);
    } else if(mode<2.5){
      // Fixed hot outline and hatch; the INNER fuse grows, never the footprint.
      float fuse=line(r,t*.942,.014,aa);
      float dash=1.-smoothstep(.16,.25,spoke);
      float hatch=smoothstep(.67,.73,fract((p.x+p.y)*8.));
      float chevrons=(1.-smoothstep(.05,.085,spoke))*line(r,.866,.075,aa);
      float border=max(edge,line(r,.908,.009,aa)*dash);
      alpha=inside*(.145+.145*t+.06*hatch+.074*step(r,t*.942));
      alpha=max(alpha,max(border,max(chevrons*.95,fuse*.72)));
      col=mix(vec3(.921,.043,.082),vec3(1.,.4,.157),border);
      col=mix(col,vec3(1.,.91,.6),max(chevrons,fuse*.77)*t);
      if(t>.83)col=mix(col,vec3(1.,.52,.23),border*.54);
    } else if(mode<3.5){
      float u=clamp(k/arc,0.,1.);
      float radius=(.843+.14*(1.-u*u))*(.83+.17*smoothstep(0.,.23,t));
      float width=(1.-u*u)*(.093+.045*bold);
      float trail=(1.-smoothstep(radius,radius+aa,r))*smoothstep(radius-.49,radius,r);
      float blade=line(r,radius,width*.38,aa);
      float wisp=line(r,radius-.153,.011,aa)*smoothstep(.1,.49,u);
      alpha=max(blade,max(wisp*.89,trail*.47))*(1.-smoothstep(arc-.12,arc,k))*(1.-t*t);
      col=mix(gold,vec3(1.,.995,.912),blade);
    } else if(mode<4.5){
      float reach=.09+.91*(1.-pow(1.-t,4.));
      float flash=line(r,reach,.019,aa);
      float wake=line(r,reach*.904,.006,aa);
      float halo=1.-smoothstep(.0,.29,abs(r-reach));
      float streak=pow(max(0.,cos(a*16.)),24.)*line(r,reach*.818,.167,aa);
      col=mix(gold,vec3(1.,.988,.79),flash+.33*streak);
      alpha=max(max(flash,wake*.73),max(halo*.31,streak*.71))*(1.-t*t);
    } else if(mode<5.5){
      float shock=line(r,.49+.492*sqrt(t),.036,aa);
      float crack=pow(max(0.,cos(a*9.+r*4.)),16.)*inside;
      col=mix(vec3(1.,.225,.095),vec3(1.,.65,.32),shock);
      alpha=max(shock,inside*.28+crack*.5)*(1.-t);
    } else if(mode<6.5){
      col=mix(ice,vec3(.94,1.,.98),edge);
      alpha=max(edge,max(line(r,.86,.008,aa),(1.-r)*.29));
      alpha=max(alpha,(1.-smoothstep(.02,.064,spoke))*line(r,.708,.079,aa));
    } else if(mode<7.5){
      col=ice;
      alpha=(line(r,.38+.56*t,.049,aa)+.34*(1.-r))*(1.-t);
    } else if(mode<8.5){
      col=mix(gold,vec3(1.,.986,.789),edge);
      alpha=(edge+line(r,.861,.009,aa)+max(0.,1.-r)*.25)*(.98-.34*t);
    } else if(mode<9.5){
      col=bold>.5?ice:gold;
      alpha=pow(max(0.,1.-r),2.)*t;
    ${enemyVfxGLSL}
    } else {
      float ray=pow(max(0.,cos(a*5.)),20.)*(.32+.68*smoothstep(-.2,.85,cos(a)));
      float spark=line(r,.37+.59*t,.043,aa)*ray;
      float core=(1.-smoothstep(.018,.47,r))*pow(1.-t,3.);
      float edgeHit=line(r,.2+.75*t,.028,aa);
      col=mix(mix(gold,vec3(1.,.24,.13),bold),vec3(1.,.96,.79),core*.72+spark*.20);
      alpha=max(core*.93,max(spark*.95,edgeHit*.63))*(1.-t)*(1.-t);
    }
    if(alpha<.003)discard;
    gl_FragColor=vec4(col,alpha);
  }`;

function digitAtlas(){
  const c=document.createElement('canvas');c.width=512;c.height=64;
  const g=c.getContext('2d');
  g.font='bold 46px Georgia, serif';g.textAlign='center';g.lineJoin='round';
  g.lineWidth=7;g.strokeStyle='#180e0c';g.fillStyle='#ffedbf';
  for(let d=0;d<10;d++){
    g.strokeText(String(d),25.6+d*51.2,48);
    g.fillText(String(d),25.6+d*51.2,48);
  }
  return new T.CanvasTexture(c);
}

// Single dynamic batch for screen-facing health bars, hit numerals and flecks.
function motes(group){
  const geo=new T.BufferGeometry(), atlas=digitAtlas(), capacity=704;
  const a=new Float32Array(capacity*6*3), b=new Float32Array(capacity*6*4), c=new Float32Array(capacity*6*4);
  const pv=new T.BufferAttribute(a,3), uv=new T.BufferAttribute(b,4), color=new T.BufferAttribute(c,4);
  for(const attr of [pv,uv,color])attr.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',pv);geo.setAttribute('mark',uv);geo.setAttribute('hue',color);
  const mat=new T.ShaderMaterial({
    uniforms:{atlas:{value:atlas}},transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`
      attribute vec4 mark,hue;
      varying vec4 tint;
      varying vec2 st;
      void main(){
        tint=hue;st=mark.zw;
        vec4 v=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*(v+vec4(mark.xy,0.,0.));
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      varying vec4 tint;
      varying vec2 st;
      void main(){
        vec4 d=texture2D(atlas,st);
        gl_FragColor=st.x<0.?tint:d*tint;
      }`
  });
  const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=60;group.add(mesh);
  let count=0;
  const quad=[0,0,1,0,1,1,0,0,1,1,0,1];
  function paint(x,y,z,sx,sy,w,h,r,g,bl,alpha,digit=-1,tilt=0){
    if(count>=capacity*6)return;
    const cs=Math.cos(tilt), sn=Math.sin(tilt);
    for(let j=0;j<12;j+=2){
      const u=quad[j],v=quad[j+1], ox=(u-.5)*w, oy=(v-.5)*h;
      pv.setXYZ(count,x,y,z);
      uv.setXYZW(count,sx+ox*cs-oy*sn,sy+oy*cs+ox*sn,digit<0?-1:(digit+u)/10,v);
      color.setXYZW(count++,r,g,bl,alpha);
    }
  }
  return {paint,start(){count=0;},end(){
    geo.setDrawRange(0,count);
    for(const attr of [pv,uv,color]){attr.clearUpdateRanges();attr.addUpdateRange(0,count*attr.itemSize);attr.needsUpdate=true;}
  },dispose(){atlas.dispose();geo.dispose();mat.dispose();}};
}

const heights={wretch:1.57,brute:2.46,seer:2.32,boss:4.5};
const durations={attack:18,skill:36,dodge:16,impact:18,kill:31,hit:30,bell:58,heal:42,won:106};
export function createEffects(group) {
  const plane=new T.PlaneGeometry(1,1), clock=createEffectClock();
  const echoes=new Map(), layers=[], particles=motes(group), playerVfx=createPlayerVfx(group), chorus=createChorus(group), bursts=[];
  let cursor=0;
  function layer(mode,x,z,r,t=0,dir=0,arc=1,bold=0,y=.038,order=4,flat=1){
    if(cursor>=80)return;
    let m=layers[cursor++];
    if(!m) {
      const mat=new T.ShaderMaterial({
        uniforms:{mode:{value:0},t:{value:0},dir:{value:0},arc:{value:0},bold:{value:0}},
        vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false
      });
      m=new T.Mesh(plane,mat);m.rotation.x=-PI/2;group.add(m);layers.push(m);
    }
    m.visible=true;m.position.set(x,y,z);m.scale.set(r*2.08,r*2.08*flat,1);m.renderOrder=order;
    const u=m.material.uniforms;
    u.mode.value=mode;u.t.value=t;u.dir.value=dir;u.arc.value=arc;u.bold.value=bold;
  }

  function draw(s,low,unit,ui) {
    const fxTick=clock(s.tick,s.phase,ui.time??performance.now()/1000,ui.paused);
    particles.start();playerVfx.start();chorus.begin();cursor=0; const pipe={layer,particles,unit};
    const p=s.player;
    for(const e of s.enemies){
      layer(0,e.x+.13,e.z+.07,(e.radius||.5)*2.18,0,0,1,0,.023,1,.79);
      if(e.kind==='boss')continue;
      const w=Math.max(unit*29,e.kind==='brute'?1.37:1.04), h=Math.max(unit*3.1,.06);
      const v=clamp(e.hp/e.maxHp), y=heights[e.kind]||2;
      if(!echoes.has(e.id))echoes.set(e.id,lifeEcho());
      const echo=echoes.get(e.id).step(v,fxTick*1000/60,low||ui.paused);
      particles.paint(e.x,y,e.z,0,.141,w+.067,h+.062,.048,.029,.032,.94);
      if(echo>v)particles.paint(e.x,y,e.z,(v+echo-1)*w*.5,.141,w*(echo-v),h,1,.84,.52,1);
      particles.paint(e.x,y,e.z,(v-1)*w*.5,.141,w*v,h,.905,.246,.145,1);
      if(e.windup>0)particles.paint(e.x,y,e.z,0,.299,.104,.104,1,.633,.27,1,-1,.785);
    }
    layer(0,p.x+.16,p.z+.085,1.093,0,0,1,0,.023,1,.76);
    if(s.phase!=='dead')layer(1,p.x,p.z,.882,0,p.facing,1,Number(p.iframes>0),.079,12);
    if(s.exit?.open){
      layer(6,s.exit.x,s.exit.z,1.65,s.tick*.012,s.tick*.009,1,0,.043,3);
      for(let j=0;j<10;j++){
        const f=(j*.37+(low?0:s.tick*.007))%1;
        particles.paint(s.exit.x+Math.sin(j*3.05),f*2,s.exit.z+Math.cos(j*3.05),0,0,.035,.135,.48,1,1,Math.sin(f*PI));
      }
    }

    for(const w of s.warnings){
      const {radius,progress}=warningState(w);
      layer(2,w.x,w.z,radius,progress,0,1,0,.061,10);
      drawEnemyVfx(resolveVfxSource({...w,type:'windup'},s.enemies),progress,low,pipe);
    }
    const focus=!low&&s.events?.length?skylightFocus(s.events):null;
    const mark=focus||s.events?.find(e=>e.type==='hit'&&e.target!=='player'&&e.amount>0);
    for(const e of s.events||[]){
      if(!durations[e.type])continue;
      if(bursts.length===64)bursts.shift();
      const kind=e.type==='hit'?(s.enemies.find(a=>a.id===e.target)?.kind??s.events.find(a=>a.type==='kill'&&a.target===e.target)?.kind):null;
      const burst={...(e.type==='impact'?resolveVfxSource(e,s.enemies):e),born:s.tick,skylight:e===focus,focus:e===mark,head:heights[kind]||1.67};
      placeNumber(burst,bursts,unit,low);
      bursts.push(burst);
    }
    for(let i=bursts.length-1;i>=0;i--){
      const e=bursts[i], span=e.type==='impact'?({slash:18,slam:25,sigil:26,bell:30}[e.kind]||18):durations[e.type], t=clamp((fxTick-e.born)/span);
      if(t>=1){bursts.splice(i,1);continue;}
      const {x,z,radius,type}=e;
      const ease=1-(1-t)*(1-t);
      if(type==='attack'||type==='skill')playerVfx.draw(e,t,low);
      if(type==='skill')chorus.draw(e,fxTick-e.born,low);
      if(type==='impact')drawEnemyVfx(e,t,low,pipe);
      if(type==='heal'){
        layer(6,x,z,.47+ease*.44,t,0,1,0,.051,4);
        for(let j=0;j<6;j++){
          const a=j*PI/3;
          particles.paint(x+.49*Math.sin(a),.7+(low?0:ease*1.03),z+.49*Math.cos(a),0,0,.048,.157,.54,1,.49,1-t*t);
        }
      }
      if(type==='dodge'){
        layer(7,x,z,1.013,t,0,1,0,.097,4);
        if(!low)for(let j=0;j<4;j++)layer(9,x+Math.sin(e.facing)*j*.69,z+Math.cos(e.facing)*j*.69,.719,Math.max(0,.65-t),0,1,1,.127,3);
      }
      if(type==='bell'||type==='won')layer(8,x,z,1+ease*7,t,0,1,0,.053,4);
      // A connected third cut replaces the generic ground ring and square
      // particles. Its short glint expires separately from the damage digits.
      const finisher=isFinisherContact(e);
      if(finisher)playerVfx.draw(e,(fxTick-e.born)/(low?7:15),low);
      else if(type==='hit'){
        const hit=impactAccent(e),localT=(fxTick-e.born)/(low?7:11);
        if(localT<1)layer(10,x,z,hit.radius*(low?.82:1),localT,hit.angle,1,+hit.received,.69,8);
      }
      if(type==='hit'&&e.target!=='player'&&!e.hideNumber){
        const pose=numberPose(e,t,low),digits=String(e.amount),w=Math.max(.301,unit*16)*pose.scale;
        const drift=low?0:screenDirection(e.dx,e.dz).x*(.11+ease*.45);
        const lift=pose.lift+Math.max(.13,unit*25-.31)+(e.labelRise||0);
        for(let j=0;j<digits.length;j++)particles.paint(x,e.head,z,
          (j-(digits.length-1)*.5)*w*.58+drift,lift,w,w*1.31,1,1,1,pose.alpha,+digits[j]);
        // One point of focus even on a crowd hit. Small engraved chevrons
        // tighten around the *number*, never across the target's warning.
        if(e.focus&&!low&&t<.365){
          const age=t/.365,alpha=1-age*age;
          const offset=w*(digits.length*.29+.11)+unit*(3+11*(1-age)**3);
          for(let side=-1;side<=1;side+=2)for(let end=-1;end<=1;end+=2){
            particles.paint(x,e.head,z,drift+side*offset,lift+end*unit*2.45,
              unit*7.4,unit*1.8,1,.86,.52,alpha,-1,-side*end*.83);
          }
        }
      }
      if(low||finisher)continue;
      const count=type==='kill'?18:type==='hit'?((e.weight??1)>1.12?16:10):type==='won'?97:type==='bell'?39:0;
      if(!count)continue;
      const rand=dice(e.born*53+(Number(e.target)||13));
      for(let j=0;j<count;j++){
        const a=type==='hit'?Math.atan2(e.dx||0,e.dz||0)+(rand()-.5)*2.5:rand()*6.283, dist=(radius||((type==='bell'||type==='won')?5:1))*ease*(.31+rand());
        const h=type==='hit'?.55:type==='won'?3.2:1.49, alpha=1-t*t;
        const red=type==='kill'||e.target==='player';
        particles.paint(x+Math.sin(a)*dist,.43+Math.sin(t*PI)*h*rand(),z+Math.cos(a)*dist,
           0,0,.041+rand()*.061,.071+rand()*.199,1,red?.315:.843,red?.13:.51,alpha,-1,a-t*2);
      }
    }
    for(let j=cursor;j<layers.length;j++)layers[j].visible=false;
    playerVfx.end();particles.end();
  }
  return {draw,clear(){echoes.clear();bursts.length=0;chorus.begin();},dispose(){
    plane.dispose();playerVfx.dispose();chorus.dispose();particles.dispose();for(const m of layers)m.material.dispose();
  }};
}

