// Inserted into the shared projected-mark program. Mode 2 remains the sole
// source of danger extent; these narrow windup marks stop short of its rim.
// arc=0: winding up; arc=1: released. bold=1 freezes motion, not visibility.
export const enemyVfxGLSL = `
    } else if(mode>=19.5 && mode<23.5){
      bool charging = arc < .5;
      bool quiet = bold > .5;
      float life = quiet ? (charging ? .68 : .43) : t;
      float runout = 1.-pow(max(0.,1.-life),3.);
      float envelope = charging ? (.50+.38*life) : 1.-smoothstep(.43,1.,t);
      vec2 q = vec2(p.x*cos(dir)-p.y*sin(dir),p.x*sin(dir)+p.y*cos(dir));
      vec3 white = vec3(1.,.982,.889);
      float heat = 0.;
      if(mode<20.5){
        // Three talons sweep from the caster's side, not from the camera.
        if(charging){
          float aim = q.y+abs(q.x)*.82+.56-life*.31;
          float shape = max(line(aim,0.,.024,aa),line(aim,-.15,.012,aa));
          alpha = shape*(1.-smoothstep(.26,.39,abs(q.x)));
          col = vec3(1.,.82,.55);
        }else{
          float blade = q.y+.72*q.x*q.x-.25*q.x+.35-1.07*runout;
          float tip = 1.-smoothstep(.68,.99,abs(q.x));
          float hot = line(blade,0.,.068*tip,aa);
          float back = max(line(blade,-.204,.034,aa),line(blade,-.393,.023,aa));
          float wake = smoothstep(-.58,0.,blade)*(1.-smoothstep(0.,.06,blade));
          // Side cuts stay visible even when the actor covers the centre.
          float lead = q.y+.42-.58*runout;
          float lengthwise = 1.-smoothstep(.19,.64,abs(lead));
          float side = abs(q.x)-.735+.28*lead*lead;
          float wings = line(side,0.,.039*lengthwise,aa)*lengthwise;
          float trail = line(side,.124,.016,aa)*lengthwise;
          alpha = max(max(hot,max(back*.98,wake*.83))*tip,max(wings,trail*.9));
          col = mix(vec3(1.,.086,.065),vec3(1.,.999,.957),
                    max(hot,max(back*.55,wings*.79)));
        }
      }else if(mode<21.5){
        // Angular, branching fault lines and a bright pressure front.
        float front = charging ? .35+life*.34 : .39+runout*.59;
        float jitter = .043*sin(r*23.+3.*cos(a*7.))+.023*sin(r*57.+a*7.);
        float seam = fract(a*1.1140846+.5+jitter)-.5;
        float split = abs(seam+.5*max(0.,r-.375))*.90*max(.2,r);
        float dist = min(abs(seam)*.90*max(.2,r),split);
        float crack = 1.-smoothstep(.009,.016+aa,dist);
        float glow = 1.-smoothstep(.0,.075,dist);
        float ridge = line(r,front,.019,aa);
        float opened = (1.-smoothstep(front-.025,front+.02,r));
        if(charging){
          alpha = crack*opened*smoothstep(.30,.53,r)*.92;
          col = vec3(1.,.655,.211);
        }else{
          heat = max(crack*opened,ridge);
          alpha = max(heat,max(glow*.55,.10)*opened);
          col = mix(vec3(.94,.156,.009),vec3(1.,.851,.406),heat);
          col = mix(col,white,ridge*.8);
        }
      }else if(mode<22.5){
        // A six-point seal contracts as a violet lance lands.
        float turn = a + (charging ? life*.34 : .34+runout*.32);
        vec2 s = vec2(abs(sin(turn)),cos(turn))*r;
        float tri1 = max(s.y,.8660254*s.x-.5*s.y);
        float tri2 = max(-s.y,.8660254*s.x+.5*s.y);
        float scale = charging ? .29 : .415-.084*runout;
        float star = max(line(tri1,scale,.013,aa),line(tri2,scale,.013,aa));
        float marks = 1.-smoothstep(.05,.13,abs(sin(turn*6.)));
        float seal = line(r,charging?.635:.87,.016,aa);
        float glyph = marks*line(r,charging?.638:.87,.084,aa);
        float core = charging ? 0. : 1.-smoothstep(.0,.34,r);
        heat = max(max(star*.78,glyph),core);
        alpha = max(heat,seal*.91);
        if(!charging)alpha=max(alpha,.26*(1.-smoothstep(.68,.91,r)));
        col = mix(vec3(.485,.078,1.),vec3(.966,.834,1.),heat*.9);
      }else{
        // Twelve brass teeth precede a double shock front. The inner flank
        // goes ember-red so the white-hot line is distinct from player gold.
        float front = charging ? .63 : .29+.664*runout;
        float teeth = pow(max(0.,cos(a*12.)),11.);
        float ray = teeth*line(r,front-.086,.136,aa);
        float rim = line(r,front,.029,aa);
        float echo = line(r,front*.727,.012,aa);
        float hot = 1.-smoothstep(.025,.155,abs(r-front));
        if(charging){
          col = vec3(1.,.822,.467);
          alpha = max(ray*.94,echo*.77);
        }else{
          heat = max(rim,max(echo*.72,ray*.87));
          col = mix(vec3(1.,.102,.043),vec3(1.,.602,.231),hot);
          col = mix(col,white,heat);
          alpha = max(heat,hot*.69);
        }
      }
      alpha *= envelope*(charging ? 1.-smoothstep(.73,.82,r) : inside);
    }else if(mode>=23.5 && mode<26.5){
      // Boss-only: a pointed rose window, then a fracture field and two
      // independently lifted pressure lips. All three reuse the floor shader.
      bool quiet = bold>.5;
      vec3 ivory = vec3(1.,.975,.84);
      vec3 brass = vec3(1.,.58,.108);
      vec3 lava  = vec3(1.,.117,.018);
      vec3 soot  = vec3(.044,.017,.029);
      float sector = fract(a*1.27323954+.5)-.5;
      float facet = abs(sector)*.78539816;
      float index8 = floor(a*1.27323954+.5);
      float variation = .5+.5*cos(index8*2.35619449+.9);
      if(mode<24.5){
        // The outer fifth and current fuse belong to the actual warning.
        float charge = quiet ? .76 : smoothstep(.17,.96,t);
        vec2 arch = vec2(sin(facet),cos(facet))*r;
        float along = (arch.y-.476)*3.84;
        float blade = .105*max(0.,1.-along*along);
        float window = 1.-smoothstep(.94,1.,abs(along));
        float tracery = line(arch.x,blade,.009,aa)*window;
        float mullion = line(arch.x,0.,.007,aa)*line(arch.y,.483,.116,aa);
        float key = line(abs(arch.y-.693)+arch.x*.73,.060,.009,aa);
        float collar = max(line(r,.207,.009,aa),line(r,.756,.008,aa));
        float foil = max(max(tracery,key),max(mullion*.78,collar));
        float shadow = line(arch.x,blade,.035,aa)*window;
        float lit = smoothstep(.20,.28,charge+.81-r);
        float preserve = 1.-line(r,t*.942,.014,aa);
        col = mix(soot,mix(brass,ivory,lit*.84),foil);
        alpha = max(shadow*.65,foil*(.52+.43*lit))*preserve;
        alpha *= 1.-smoothstep(.756,.80,r);
      }else{
        float age = quiet?.42:t;
        float drive = 1.-pow(1.-min(1.,age*1.41),3.);
        float rough = .013*sin(8.*a+.36)+.008*cos(17.*a-.71)+.004*sin(39.*a);
        float front = .183+.749*drive+rough;
        float strike = quiet?0.:1.-smoothstep(.04,.245,age);
        float glow = 1.-smoothstep(.42,1.,t);
        if(mode<25.5){
          // Piecewise-linear, split veins. Their silhouettes stay fixed while
          // heat races along them and cools from ivory to red to black.
          float seed = variation*4.07;
          float zig = abs(fract(r*(5.8+variation*2.)+seed)-.5)-.25;
          float jog = abs(fract(r*13.13+seed*.73)-.5)-.25;
          float cut = sector + .26*zig+.103*jog+.19*(variation-.5)*r;
          float split = .273*abs(r-.427)+.099*zig;
          float branch = min(abs(cut+split),abs(cut-split*1.95));
          float d = min(abs(cut),branch+.022*(1.-smoothstep(.21,.47,r)))*max(.16,.7854*r);
          float width = .004+.011*(1.-r);
          float shard = 1.-smoothstep(width,width+aa,d);
          float hot = 1.-smoothstep(width,.048+width,d);
          float core = 1.-smoothstep(.04,.244,r);
          float seam = (1.-smoothstep(.79+variation*.12,.95,r))*
                       (1.-smoothstep(front-.02,front+.13,r));
          float rim = line(r,front,.019,aa);
          float under = line(r,front-.053,.078,aa);
          float ripple = line(r,front*(.59+.12*drive),.009,aa);
          float echo = ripple*smoothstep(.24,.82,abs(sin(4.*a+.2)));
          float sootMask = (1.-smoothstep(.0,.139,d))*seam;
          float broken = smoothstep(.074,.31,r)*shard*seam;
          float splinter = pow(max(0.,cos(a*8.)),32.)*(1.-smoothstep(.21,.84,r));
          float blast = max(core,splinter)*strike;
          float fire = max(hot*seam*.84,under*.69);
          float band = max(rim,echo*.67)*(1.-smoothstep(.49,.83,age));
          float flare = max(blast,max(broken,band));
          col = mix(soot,lava,fire);
          col = mix(col,mix(lava,brass,1.-smoothstep(.37,.82,age)),flare);
          col = mix(col,ivory,max(blast,max(band,broken*(.91-.73*age))));
          alpha = max(max(sootMask*.83,under*.54),max(flare,fire))*inside*glow;
        }else{
          // The offset upper edge breaks into vaulted scallops rather than
          // a second flat warning circle. The lower edge casts a dark trough.
          float high = arc;
          float vault = pow(max(0.,cos(8.*a+.19)),4.);
          float rise = smoothstep(.015,.175,age)*(1.-smoothstep(.46,.78,age));
          float ridge = front-.033-high*(.044+.038*vault)*rise;
          float offset = r-ridge;
          float notch = smoothstep(.01,.19,abs(sin(4.*a+.28)));
          float body = line(offset,0.,.041-.016*high,aa);
          float lip = line(offset,.014,.012,aa);
          float haze = 1.-smoothstep(.0,.122,abs(offset));
          float fleck = line(offset,-.059,.007,aa)*vault;
          float broken = mix(.62,1.,notch)*(1.-high*.39*(1.-notch));
          col = mix(lava,brass,body);
          col = mix(col,ivory,max(lip,body*.71+fleck*.24));
          alpha = max(body,max(haze*.53,fleck))*rise*broken*inside;
        }
      }
`;

// Linear RGB triples feed the existing billboard batch, not CSS strings.
// Unknown future enemy types visibly fall back to talons, never undefined tint.
const TALON = {mode:20, color:[1,.215,.105], count:22, quiet:6};
const STOMP = {mode:21, color:[1,.602,.143], count:22, quiet:6};
const SEAL  = {mode:22, color:[.766,.411,1], count:18, quiet:6};
const TOLL  = {mode:23, color:[1,.885,.539], count:24, quiet:8};
const WHITE = [1,.975,.859], LILAC = [.951,.823,1], COAL = [.58,.296,.157];
const TAU = Math.PI*2;
const clamp01 = t => Math.min(1,Math.max(0,Number.isFinite(t)?t:0));


// The keeper only casts one ground slam at a time. Use three pooled planes
// and at most 66 quads in the existing batch; nothing outlives the event.
function keeperSlam(e,t,charging,low,r,dir,width,layer,particles) {
  const {x,z}=e;
  if(charging) {
    layer(24,x,z,r,t,dir,0,+low,.076,11);
    return;
  }
  layer(25,x,z,r,t,dir,0,+low,.053,5);
  if(low)return;
  if(t>0 && t<.78) {
    const lift=Math.sin(Math.PI*t/.78);
    layer(26,x,z,r,t,dir,0,0,.083+.281*lift,6);
    layer(26,x,z,r,t,dir,1,0,.109+.554*lift,7);
  }

  // A tiny, rapidly collapsing glint at the impact point keeps the contact
  // readable even when the keeper's cloak occludes the floor.
  if(t<.22) {
    const pulse=(1-t/.22)**2;
    for(let i=0;i<4;i++){
      const tilt=i*Math.PI*.25+.08;
      const ray=(i===0?2.78:i===2?2.12:1.26)*(.32+.68*pulse);
      particles.paint(x,.36,z,0,0,width*5.9,ray*.76,1,.236,.035,.43*pulse,-1,tilt);
      particles.paint(x,.36,z,0,0,width*2.6,ray*.54,1,.671,.173,.93*pulse,-1,tilt);
      particles.paint(x,.36,z,0,0,width*1.08,ray,1,.995,.956,pulse,-1,tilt);
    }
  }

  // Chips have a charred face, a thin incandescent bevel and a ground shadow.
  // Fixed irrational strides keep the trajectories reproducible on replay.
  for(let i=0;i<10;i++){
    const phase=(i*.61803399+.17)%1, f=(i*.3753+.87)%1;
    const age=(t-.018*phase)/(.69+.30*f);
    if(age<0 || age>=1)continue;
    const flight=4*age*(1-age);
    const ang=dir+i*2.39996+.14*phase;
    const dist=r*(.12+(.49+.27*phase)*(1-(1-age)**2));
    const px=x+Math.sin(ang)*dist, pz=z+Math.cos(ang)*dist;
    const y=.11+flight*(.88+1.32*f);
    const size=(.091+phase*.137)*(1-.39*age);
    const tilt=ang+age*(2.35+f*3.4);
    const alpha=Math.min(1,(1-age)*5.2);
    particles.paint(px,.075,pz,0,0,size*1.26,size*.37,.041,.012,.016,.53*alpha,-1,0);
    particles.paint(px,y,pz,0,0,size,size*(.64+f*.44),.151,.064,.044,alpha,-1,tilt);
    particles.paint(px,y,pz,-Math.sin(tilt)*size*.36,Math.cos(tilt)*size*.36,
      size*.98,size*.27,1,.401+.34*phase,.087,alpha,-1,tilt);
  }

  for(let i=0;i<18;i++){
    const size=(i*.7320508+.23)%1, nonce=(i*.41421356+.63)%1;
    const age=t/(.62+.38*nonce);
    if(age>=1) continue;
    const angle=dir+i*2.39996+.33*nonce, dx=Math.sin(angle), dz=Math.cos(angle);
    const travel=1-(1-age)**3;
    const dist=r*(.11+(.58+.235*size)*travel);
    const px=x+dx*dist, pz=z+dz*dist;
    const y=.13+4*age*(1-age)*(.53+nonce*1.48);
    const w=width*(.69+.46*size), h=.065+(.19+.36*size)*(1-age)**2;
    const tilt=Math.atan2(-(.806*dx-.591*dz),.98*(1-2*age)-.385*dx-.526*dz);
    const fade=1-age*age;
    if(i%3===0)particles.paint(px,y,pz,0,0,w*3,h*1.58,1,.13,.024,.34*fade,-1,tilt);
    particles.paint(px,y,pz,0,0,w,h,1,.48+.44*nonce,.103+.252*size,fade,-1,tilt);
  }
}

// Standard attacks add one pooled plane and at most 24 marks to the existing batch.
// No replay state: the same event, age and accessibility setting draw identically.
export function drawEnemyVfx(e,t,low,{layer,particles,unit}) {
  const {x,z,kind}=e;
  const charging=e.type==='windup' || (e.type==null && Number.isFinite(e.ticksLeft));
  if ((!charging && e.type!=='impact') || !Number.isFinite(x) || !Number.isFinite(z)) return;
  t=clamp01(t);
  if(!charging && t>=1) return;
  const r=Number.isFinite(e.radius) && e.radius>0 ? e.radius : 1.32;
  const style=kind==='slam'?STOMP:kind==='sigil'?SEAL:kind==='bell'?TOLL:TALON;
  const sx=x-e.sourceX, sz=z-e.sourceZ;
  const aimed=Number.isFinite(sx) && Number.isFinite(sz) && Math.hypot(sx,sz)>.001;
  const a=aimed ? Math.atan2(sx,sz) : Number.isFinite(e.sourceFacing)?e.sourceFacing:0;
  const dx=Math.sin(a), dz=Math.cos(a);
  const width=Math.max(.032,Math.min(.088,Number.isFinite(unit)?unit*1.75:.045));
  if(kind==='slam' && e.sourceKind==='boss') {
    const dir=Number.isFinite(e.sourceFacing)?e.sourceFacing:a;
    return keeperSlam(e,t,charging,low,r,dir,width,layer,particles);
  }
  const life=low ? (charging?.68:.43) : t;
  const ease=1-(1-life)**3;
  const air=Math.sin(Math.PI*life);
  const fade=charging?.56+.33*life:1-t*t;
  const [cr,cg,cb]=style.color;
  layer(style.mode,x,z,r,t,a,charging?0:1,low?1:0,charging?.078:.055,charging?11:5);

  if(charging) {
    // A short strand locates the caster; it is not a projectile or a second hitbox.
    const reach=aimed ? Math.min(Math.hypot(sx,sz),r*2.2) : r*.70;
    const strands=low?2:3;
    for(let j=0;j<strands;j++) {
      const f=.20+.50*life-j*.073;
      const back=reach*(1-f);
      particles.paint(x-dx*back,.28+.58*(1-f),z-dz*back,0,0,
        width*(j?1:1.9),width*(j?1.9:3),cr,cg,cb,fade*(1-.20*j),-1,.785);
    }
    return;
  }

  const n=low?style.quiet:style.count;
  for(let i=0;i<n;i++) {
    const f=i/n;
    const jitter=((i*37+11)%67)/67;
    let angle=a+TAU*f, dist, y, w=width, h, tilt=0;
    let color=style.color;
    if(style===TALON) {
      // Canted parallel sparks carry the sweep through the miss position.
      const spray=i>=(low?4:10);
      const lateral=spray ? (i%2?-1:1)*(.44+ease*.31+.095*jitter)
                          : (i/(low?3:9)-.5)*1.29;
      const forward=spray ? -.29+.5*ease+.37*(jitter-.5)
                          : -.38+ease*.98-.37*lateral*lateral+.24*(jitter-.5);
      const px=x+r*(dx*forward+dz*lateral), pz=z+r*(dz*forward-dx*lateral);
      tilt=Math.atan2(-(.806*dx-.591*dz),-.385*dx-.525*dz)+.34;
      if(i%3===1)color=WHITE;
      const granule=spray && i%4<2;
      particles.paint(px,.22+air*(.31+(spray?1.03:.57)*jitter),pz,0,0,
        width*(granule?1.86:1.24),granule?width*2.1:.16+.29*jitter,
        color[0],color[1],color[2],fade*.95,-1,tilt+(spray?Math.sign(lateral)*.53:0));
      continue;
    }
    if(style===STOMP) {
      angle+=jitter*.22;
      dist=r*(.23+.52*ease+.18*jitter);
      const block=i%3===1;
      y=.08+air*(block?.56+jitter*.84:1.04+jitter*.98);
      w=block?.098+.099*jitter:width*1.46;
      h=block?w*.93:.24+(.38+.43*jitter)*air;
      tilt=block?life*3.8+jitter*7:.23*Math.sin(angle*5.);
      if(block)color=COAL;
      else if(i%4===2)color=WHITE;
    }else if(style===SEAL) {
      angle=a+TAU*(i%6)/6-.34-ease*.32;
      const ring=Math.floor(i/6);
      dist=r*(ring===0?.87:ring===1?.60:.235);
      y=.29+air*(.55+ring*.45)+ring*.23;
      w=ring===0?width*1.35:width;
      h=ring===0?.21:Math.max(.20,1.69*(1-life));
      tilt=ring===0?.785:0;
      if(ring===1)color=LILAC;
    }else{
      // Raised white rim alternating with longer red-gold pressure jets.
      dist=r*(.29+.664*ease)*(i%2?.97:.86);
      y=.12+air*(i%2?.35:.65+jitter*.59);
      w=width*1.37;
      h=i%2?.124+.16*jitter:.244+.68*air;
      tilt=i%2?.785:.27*Math.sin(angle);
      if(i%2)color=WHITE;
    }
    particles.paint(x+Math.sin(angle)*dist,y,z+Math.cos(angle)*dist,
      0,0,w,h,color[0],color[1],color[2],fade*.91,-1,tilt);
  }
  if(style===SEAL && !low) {
    // Twin strokes, no full-screen flash or extra geometry/material.
    const h=.24+2.45*(1-ease);
    particles.paint(x,.24+h*.5,z,0,0,width*3,h,cr,cg,cb,fade*.58,-1,0);
    particles.paint(x,.24+h*.5,z,0,0,width,h,LILAC[0],LILAC[1],LILAC[2],fade*.97,-1,0);
  }
}
