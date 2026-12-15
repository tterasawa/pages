import * as T from 'three';
import { stroke, swordLine } from './visual-sword.mjs';
import { PI, TAU, clamp, dice } from './visual-forge.mjs';

const ICE=0x28edff, BLUE=0x127cfd, IVORY=0xfff6dc, WHITE=0xedffff;
const EMBER=0xff7621, SUN=0xffbd32, LEMON=0xffed82;
// Same fixed orthographic basis as the camera and the splinters below.
const eye=new T.Vector3(11,16,15).normalize();
const right=new T.Vector3(15,0,-11).normalize(), up=new T.Vector3().crossVectors(eye,right);
const glide=t=>1-(1-clamp(t))**3;
function smooth(x){const t=clamp(x);return t*t*(3-2*t);}

export function isFinisherContact(e){
  return e.type==='hit'&&e.kind==='finisher'&&e.source==='player'&&e.target!=='player';
}

// Only the luminous strokes are rasterized. The same ribbon batch handles the
// slash, glints, the bell and its wave fronts, without a full-screen glow pass.
export function createPlayerVfx(group){
  const max=12288;
  const geometry=new T.BufferGeometry();
  const position=new T.BufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage);
  const ink=new T.BufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage);
  const indices=new T.BufferAttribute(new Uint16Array(max*3),1).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',position);geometry.setAttribute('ink',ink);geometry.setIndex(indices);
  geometry.setDrawRange(0,0);
  const material=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
    depthTest:true,depthWrite:false,
    vertexShader:`
      attribute vec4 ink;
      varying vec4 lightInk;
      void main(){
        lightInk=ink;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec4 lightInk;void main(){gl_FragColor=lightInk;}`
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.name='player-vfx';mesh.frustumCulled=false;mesh.renderOrder=6;group.add(mesh);
  let written=0,count=0,gain=1,x=0,z=0;
  // Consecutive pairs form a triangle strip with independent edge transparencies.
  function span(ax,ay,az,bx,by,bz,colour,a,b,connect) {
    if(written+2>max)return;
    const start=written;
    const red=(colour>>16)/255,green=(colour>>8&255)/255,blue=(colour&255)/255;
    position.setXYZ(written,x+ax,ay,z+az);ink.setXYZW(written++,red,green,blue,a*gain);
    position.setXYZ(written,x+bx,by,z+bz);ink.setXYZW(written++,red,green,blue,b*gain);
    if(!connect)return;
    const ids=indices.array;
    ids[count++]=start-2;ids[count++]=start-1;ids[count++]=start;
    ids[count++]=start;ids[count++]=start-1;ids[count++]=start+1;
  }
  // Tapered, camera-facing shard. The tip and tail can be placed anywhere in
  // world space, including behind a target, without rotating the camera.
  function splinter(ax,ay,az,bx,by,bz,width,colour,alpha,peak=.46) {
    const vx=bx-ax,vy=by-ay,vz=bz-az;
    const sx=16*vz-15*vy,sy=15*vx-11*vz,sz=11*vy-16*vx;
    const k=width/Math.max(.0001,Math.sqrt(sx*sx+sy*sy+sz*sz));
    const mx=ax+vx*peak,my=ay+vy*peak,mz=az+vz*peak;
    span(ax,ay,az,ax,ay,az,colour,.035*alpha,.035*alpha,false);
    span(mx-k*sx,my-k*sy,mz-k*sz,mx+k*sx,my+k*sy,mz+k*sz,colour,alpha,alpha,true);
    span(bx,by,bz,bx,by,bz,colour,.23*alpha,.23*alpha,true);
  }

  function flare(cx,cy,cz,size,colour,alpha){
    splinter(cx-size,cy,cz+.733*size,cx+size,cy,cz-.733*size,.052*size,colour,alpha);
    splinter(cx,cy-size*.85,cz,cx,cy+size*.85,cz,.057*size,IVORY,alpha);
  }

  // Pull the glint just in front of the torso along the viewing axis. This
  // keeps it on the contact point, underneath the damage number and HP bar.
  function fracture(e,t,low){
    const chest=(e.head??1.67)*.51, bias=.71+chest*.29;
    const ox=eye.x*bias,oy=chest+eye.y*bias,oz=eye.z*bias;
    const flash=low?.86:1-smooth((t-.067)/.273);
    if(flash){
      const side=right.x*e.dx+right.z*e.dz<0?-1:1;
      const size=low?.48:1-.18*glide(t/.34);
      // A tapered cross-cut reads immediately. Keep the hot core narrow so
      // the intersecting gold sweep does not erase the enemy silhouette.
      function cut(u,v,width,colour,alpha){
        const h=u*size*side,k=v*size;
        const dx=right.x*h+up.x*k,dy=up.y*k,dz=right.z*h+up.z*k;
        splinter(ox-dx,oy-dy,oz-dz,ox+dx,oy+dy,oz+dz,width,colour,alpha*flash,.5);
      }
      cut(.66,.94,low?.057:.087,EMBER,.76);
      cut(.71,.99,.032,IVORY,1);
      cut(-.72,.32,.036,LEMON,.87);
    }
    if(low)return;
    const rand=dice(e.born*53+e.target*271), heading=Math.atan2(e.dx,e.dz);
    const travel=1-(1-t)**2, intensity=.25+.75*smooth(t/.16);
    for(let j=0;j<13;j++){
      const a=heading+((j+rand())/13-.5)*2.38,s=Math.sin(a),c=Math.cos(a);
      const hot=j%4===1;
      const length=((hot?1.17:.31)+rand()*.47)*(1-.82*t);
      const near=.08+(.96+rand()*1.37)*travel,far=near+length;
      const slope=(.1+rand()*.31)*(1-1.56*t);
      const width=(.025+rand()*.028)*(1-.47*t);
      const x0=ox+s*near,y0=oy+near*slope,z0=oz+c*near;
      const x1=ox+s*far,y1=oy+far*slope,z1=oz+c*far;
      splinter(x0,y0,z0,x1,y1,z1,width,hot?EMBER:j%5===0?ICE:SUN,.9*intensity,.71);
      if(hot)splinter(x0,y0,z0,x1,y1,z1,width*.37,IVORY,intensity,.86);
    }
  }

  // Tilted lancets converge on a single struck enemy, not the player's shoes.
  // The glint is immediate, the moving tips close the gap and a stained-glass
  // rosette stays on the stone. Transparent gaps keep damage digits readable.
  const panes=[0,.16,.46,.74,.91,1], levels=[.67,.94,.24,.68,.35,.018];
  function skylight(t){
    const strike=smooth(t/.245), decay=1-smooth((t-.31)/.47);
    const energy=(.32+.68*strike)*decay;
    if(energy>0){
      const drift=1.04+.78*(1-strike);
      function lancet(band,width,top,colour,power){
        const bottom=.086+(1-strike)*(top-1.3);
        const edge=band*(.49+.31*(1-strike));
        const alpha=energy*power;
        for(let j=0;j<=5;j++){
          const k=panes[j];
          const y=bottom+(top-bottom)*k;
          const mid=drift*y*.213+edge*(1+y*.094);
          const w=width*(.62+.53*k)*(j===5?0:1);
          const gain=levels[j]*alpha;
          span(right.x*(mid-w),y,right.z*(mid-w),right.x*(mid+w),y,right.z*(mid+w),
            colour,gain,gain,j);
        }
      }
      lancet(0,.77,6.67,SUN,.148);
      lancet(.06,.266,6.84,LEMON,.37);
      lancet(0,.063,6.93,IVORY,.94);
      lancet(-.77,.097,6.09,ICE,.58);
      lancet(.69,.152,6.46,SUN,.68);
      lancet(.97,.035,5.19,WHITE,.76);
      lancet(-.48,.033,6.3,IVORY,.79);
      // Tiny pieces of light between the shafts; no texture or alpha sorting.
      for(let i=0;i<12;i++){
        const k=(i*.618+1-.54*t)%1, y=.24+5.4*k;
        const h=drift*y*.213+Math.sin(i*14.3)*(.39+.62*k);
        const w=i%3?.098:.193;
        splinter(h*right.x,y+w,h*right.z,h*right.x-.034,y-w,h*right.z+.025,
          w*.29,i%3?IVORY:ICE,Math.sin(k*PI)*decay);
      }
    }
    const bloom=smooth((t-.057)/.25), r=.43+.86*bloom;
    for(let i=0;i<12;i++){
      const a=i*PI/6+.11, sx=Math.sin(a),sz=Math.cos(a), odd=i%2;
      const far=r*(odd?.73:1),mid=far*.61,w=r*.129;
      const edge=odd?ICE:SUN,alpha=bloom*(odd?.59:.87);
      // Open diamond panes, rather than a filled disc like a danger marker.
      for(const d of [-1,1]){
        const ax=sx*mid+sz*w*d,az=sz*mid-sx*w*d;
        span(sx*.13,.094,sz*.13,sx*.14,.094,sz*.14,edge,.1*alpha,.2*alpha,false);
        span(ax,.094,az,ax-sz*w*d*.71,.094,az+sx*w*d*.71,edge,alpha,.19*alpha,true);
        span(sx*far,.094,sz*far,sx*far,.094,sz*far,IVORY,.47*alpha,alpha,true);
      }
    }
  }

  const line={};
  function slash(e,t,low){
    const combo=e.combo||1, heavy=combo===3, reverse=combo===2;
    const r=e.radius, arc=e.angle||1.327, spin=arc>3.1;
    const accent=heavy?SUN:ICE, dark=heavy?EMBER:BLUE;
    const wake=heavy&&!low?.25+.75*smooth((t-.045)/.293):1;
    const tip=low?1:Math.max(.38,Math.min(1,stroke(combo,t*18)+.038));
    const tail=low?0:.87*smooth((t-.39)/.61);
    const fx=Math.sin(e.facing), fz=Math.cos(e.facing);
    // Thin ground echo: tell the original area even when the blade's plane
    // becomes vertical. This is the only part widened by the spin relic.
    function echo(length,radius,width,colour,alpha){
      const n=spin?54:heavy?36:25;
      for(let i=0;i<=n;i++){
        const k=i/n,a=e.facing+arc*(1-2*k)*length,dx=Math.sin(a),dz=Math.cos(a);
        const taper=spin?1:Math.sin(k*PI)**.56;
        const reach=radius*(spin?1:.81+.19*taper),w=width*taper;
        span(dx*(reach-w),.106,dz*(reach-w),dx*reach,.127,dz*reach,colour,0,alpha*taper,i);
      }
    }
    const rim=spin?r:r*(low?.98:.93+.07*glide(t/.36));
    echo(1,rim,.51,dark,(low?.43:.51)*wake);
    echo(1,rim,.104,accent,spin?.9:.61);
    if(!low)echo(spin?1:.82,rim-.211,.054,heavy?IVORY:ICE,.44);
    // The ridge and its painted shoulder follow the exact same polar arc as
    // the steel. Its outer edge extends just past the mesh in the hero's frame.
    const steps=heavy?43:35;
    function band(start,end,inner,outer,colour,ai,ao,offset=0,across=false){
      if(end<=start)return;
      for(let j=0;j<=steps;j++){
        const k=j/steps, u=start+(end-start)*k, taper=Math.sqrt(Math.sin(k*PI));
        const s=swordLine(combo,u,line);
        const sn=Math.sin(s.yaw),cs=Math.cos(s.yaw),ct=Math.cos(s.elevation);
        const nx=(sn*fz+cs*fx)*ct, ny=Math.sin(s.elevation), nz=(cs*fz-sn*fx)*ct;
        const side=.323*Math.cos(s.turn),front=-.347*Math.sin(s.turn)+.365*s.lean;
        const px=fz*side+fx*front, pz=-fx*side+fz*front, py=1.26+.34*s.bank;
        const rr=2.132+offset, a=rr+inner*taper,b=rr+outer*taper;
        if(across){
          const x=px+nx*rr,y=py+ny*rr,z=pz+nz*rr;
          span(x+right.x*inner*taper,y,z+right.z*inner*taper,
            x+right.x*outer*taper,y,z+right.z*outer*taper,colour,ai*taper,ao*taper,j);
        }else span(px+nx*a,py+ny*a,pz+nz*a,px+nx*b,py+ny*b,pz+nz*b,colour,ai*taper,ao*taper,j);
      }
    }
    band(tail,tip,-1.08,.01,dark,0,(low?.37:.64)*wake);
    band(tail,tip,-.493,0,accent,0,.84*wake);
    band(tail,tip,0,.189,accent,.79*wake,0);
    band(tail,tip,-.068,.044,heavy?IVORY:WHITE,.97,1);
    // An edge-on vertical sheet has almost no projected area. Only while
    // looking along that plane, flare the ridge out across camera-right.
    const edge=heavy?1-smooth((Math.abs(fx*right.x+fz*right.z)-.12)/.42):0;
    if(edge>0){
      band(tail,tip,-.224*edge,0,SUN,0,.96*wake,0,true);
      band(tail,tip,0,.224*edge,SUN,.96*wake,0,0,true);
      band(tail,tip,-.044*edge,.044*edge,IVORY,.76,.89,0,true);
    }
    if(low)return;
    band(tail+.033,tip-.03,-.035,.016,accent,.54,.81,-.291);
    band(tail+.082,tip-.116,-.027,.029,heavy?LEMON:IVORY,.6,.85,.134);
    band(tail+.05,tip-.07,-.053,.021,accent,.04,.67,-.596);
    // Broken pen strokes peel away tangentially, not around a second flat disc.
    const rand=dice((e.born||0)*53+combo*7);
    for(let j=0;j<(heavy?19:13);j++){
      const u=tail+(tip-tail)*(j?rand():.98),s=swordLine(combo,u,line);
      const a=e.facing+s.yaw, d=2.102+(.22-.38*t)*rand();
      const h=1.254+Math.sin(s.elevation)*d;
      const radial=Math.cos(s.elevation)*d;
      const px=Math.sin(a)*radial+.32*fz-.32*fx*Math.sin(s.turn);
      const pz=Math.cos(a)*radial-.32*fx-.32*fz*Math.sin(s.turn);
      if(!j){flare(px,h,pz,Math.min(h,(heavy?.79:.54)*(1-.46*t)),accent,.96);continue;}
      const w=.016+rand()*.033,length=.08+.57*rand(),side=(rand()-.5)*.42;
      const tx=heavy?fx*side:Math.cos(a)*length*(reverse?-1:1);
      const tz=heavy?fz*side:-Math.sin(a)*length*(reverse?-1:1);
      const ty=heavy?length:reverse?-length*.65:side;
      splinter(px+tx,Math.max(.05,h+ty),pz+tz,px+fx*.123,h,pz+fz*.123,
        w,j%3?accent:IVORY,.86,.72);
    }
  }

  function hoop(radius,y,inside,outside,rise,colour,ai,ao,steps=72){
    for(let j=0;j<=steps;j++){
      const a=TAU*j/steps,dx=Math.sin(a),dz=Math.cos(a);
      const ri=radius+inside,ro=radius+outside;
      span(dx*ri,y,dz*ri,dx*ro,y+rise,dz*ro,colour,ai,ao,j);
    }
  }
  function flameBurst(e,t,low){
    const r=e.radius, accent=EMBER;
    const front=low?r:r*(.29+.71*glide(t/.538));
    const crest=low?.131:.143+.326*Math.sin(Math.min(1,t/.737)*PI);
    const inner=low?r*.72:r*(.138+.77*glide(Math.max(0,t-.095)/.693));
    // Two sloping fronts move independently. Only the narrow crests are white.
    hoop(front,.117,-Math.min(front*.58,.81),0,crest,EMBER,0,.69);
    hoop(front,.117+crest,-.063,.042,0,WHITE,.97,1);
    hoop(front,.117+crest,0,.248,-.079,accent,.8,0);
    hoop(inner,.163,-.524,0,.088,SUN,0,.62);
    hoop(inner,.25,-.047,.035,0,LEMON,.96,.97);
    if(low)return;
    hoop(inner+.216,.172,-.015,.019,0,IVORY,.78,.947);
    const rise=Math.sin(PI*Math.min(1,t*1.161)), rays=9;
    for(let j=0;j<rays;j++){
      const a=j*TAU/rays+.142,dx=Math.sin(a),dz=Math.cos(a);
      const len=j%2?.716:1.276;
      const far=front-.049;
      const base=front*.572;
      const h=(.56+rise*1.21)*len;
      // Golden rune spires, each with a paired sliver and its floor reflection.
      splinter(dx*base,.131,dz*base,dx*far,.147,dz*far,.091*len,SUN,.84,.747);
      splinter(dx*far,.167,dz*far,dx*(far+.21),h+.341,dz*(far+.21),.132*len,EMBER,.79,.254);
      splinter(dx*far,.146,dz*far,dx*(far+.127),h+.23,dz*(far+.127),.041*len,IVORY,.98,.223);
      if(j%2)continue;
      const cx=dx*far,cz=dz*far;
      for(const D of [-1,1]){
        const mx=cx+D*dz*.189,mz=cz-D*dx*.189;
        splinter(cx,.257,cz,mx,.689,mz,.032,LEMON,1);
        splinter(mx,.689,mz,cx,1.19,cz,.033,SUN,1);
      }
      flare(cx,.486,cz,.306,SUN,.95);
    }
  }
  // A blue, eight-pointed seal marks the *actual* area of effect on input.
  // Its runes pull inwards while the outer edge stays pinned to the hit radius.
  function bellSeal(r,t,low){
    const alpha=low?.92:1-smooth((t-.119)/.406);
    if(!alpha)return;
    const wind=low?.62:smooth(t/.162);
    const y=.068, dial=.18+wind*.086;
    function rule(ax,az,bx,bz,width,colour,strength){
      const dx=bx-ax,dz=bz-az,k=width/Math.hypot(dx,dz),ox=k*dz,oz=-k*dx;
      const a=alpha*strength;
      span(ax-ox,y,az-oz,ax+ox,y,az+oz,colour,a,a,false);
      span(bx-ox,y,bz-oz,bx+ox,y,bz+oz,colour,a,a,true);
    }
    hoop(r,y,-.37,0,0,BLUE,0,.62*alpha);
    hoop(r,y,-.037,.01,0,ICE,.95*alpha,.91*alpha);
    hoop(r,y,-.139,-.115,0,BLUE,.97*alpha,.98*alpha);
    const ring=r*(.818-.069*wind);
    hoop(ring,y,-.032,.028,0,BLUE,.79*alpha,.93*alpha);
    hoop(ring,y,-.012,.02,0,ICE,.54*alpha,.69*alpha);
    for(let j=0;j<8;j++){
      const a=dial+TAU*j/8,dx=Math.sin(a),dz=Math.cos(a);
      // The two interwoven squares meet at the bases of the pointed glyphs.
      rule(dx*ring,dz*ring,dz*ring,-dx*ring,.021,BLUE,.93);
      rule(dx*ring,dz*ring,dz*ring,-dx*ring,.009,ICE,.64);
      const waist=(ring+r)*.49;
      for(const side of [-1,1]){
        const px=dx*waist+dz*.199*side,pz=dz*waist-dx*.199*side;
        rule(dx*(r-.036),dz*(r-.036),px,pz,.025,ICE,.87);
        rule(px,pz,dx*(ring-.16),dz*(ring-.16),.021,ICE,.8);
      }
      splinter(dx*ring,y,dz*ring,dx*r,y,dz*r,.044,WHITE,alpha);
      if(low)continue;
      for(let k=1;k<=5;k++){
        const b=a+k*TAU/48,s=Math.sin(b),c=Math.cos(b),inner=r-(k===3?.48:.281);
        rule(s*inner,c*inner,s*(r-.092),c*(r-.092),k===3?.031:.017,ICE,.85);
      }
    }
  }

  // Revolve a curved bronze profile. Grazing edges catch the strongest light;
  // the middle remains translucent, so enemies show through the apparition.
  function toll(t,hit,low){
    const drop=low?1:smooth((t-.039)/.109);
    const lift=low?0:smooth((t-.187)/.566);
    const base=low?2.67:3.42-.81*drop+.66*lift;
    const s=low?.87:.82+.21*drop+.113*hit;
    const light=low?.89:(.472+.448*smooth(t/.132))*(1-smooth((t-.219)/.436));
    if(!light)return;
    function skin(ri,hi,ro,ho,colour,ai,ao){
      for(let i=0;i<=40;i++){
        const a=TAU*i/40,dx=Math.sin(a)*s,dz=Math.cos(a)*s;
        const edge=Math.abs(.806*dx-.591*dz)/s;
        const l=light*(.51+.49*edge**4);
        span(dx*ri,base+s*hi,dz*ri,dx*ro,base+s*ho,dz*ro,colour,ai*l,ao*l,i);
      }
    }
    // Mouth, flared skirt, waist, shoulder and crown. Alternating bright and
    // unlit steps preserve the bell's outline even at the peak of the strike.
    skin(1.34,-.04,1.055,0,EMBER,0,.72);
    skin(1.06,0,1.01,.094,IVORY,1,.91);
    skin(1.076,-.042,1.06,0,SUN,.8,.98);
    skin(1.01,.094,.84,.324,SUN,.66,.28);
    skin(.885,.269,.845,.316,LEMON,.92,.82);
    skin(.84,.324,.696,.609,EMBER,.28,.73);
    skin(.696,.609,.613,1.194,0xff9427,.73,.39);
    skin(.635,1.064,.626,1.126,LEMON,.79,.91);
    skin(.613,1.194,.513,1.392,SUN,.31,.58);
    skin(.513,1.392,.282,1.511,SUN,.49,.76);
    skin(.282,1.511,.168,1.549,IVORY,.98,.84);
    const top=base+s*1.51, crown=top+s*.534;
    for(const side of [-1,1]){
      const u=.194*side*s;
      splinter(0,top,0,u,top+s*.307,-u*.733,.064,LEMON,light,.69);
      splinter(u,top+s*.307,-u*.733,0,crown,0,.057,IVORY,light,.42);
    }
    // Set the ribs *on* the shell: a few strong lines, not a wire cage.
    for(let j=-2;j<=2;j++){
      const a=.633+j*.732,dx=Math.sin(a)*s,dz=Math.cos(a)*s;
      splinter(dx,base+.11*s,dz,dx*.692,base+.61*s,dz*.692,.041,LEMON,light);
      splinter(dx*.692,base+.61*s,dz*.692,dx*.596,base+1.23*s,dz*.596,.033,IVORY,light);
    }
    splinter(0,base-.47*s,0,0,base+.25*s,0,.146*s,SUN,light,.27);
    if(low)return;
    // A displaced lip fades behind the falling shell, then rings outwards.
    const echo=(1-lift)*drop;
    if(echo){
      hoop(s*(1.15+.54*lift),base+.44-.52*lift,-.09,.02,-.021,EMBER,0,.65*echo,48);
      hoop(s*(1.15+.54*lift),base+.419-.52*lift,-.02,.012,0,LEMON,.82*echo,.72*echo,48);
    }
    flare(-.69*s,base+.29*s,.56*s,.48+.54*hit,IVORY,light);
    // Contact is instantaneous; the following white-gold crest belongs to
    // the visible aftershock, not an additional casting or damage window.
    if(hit>0){
      const y=base+1.38*s;
      // A tapered side-light crosses the crown; the much narrower core
      // reads as a descending slash rather than a column through the player.
      splinter(.82,base-.04,-.42,-1.09,6.79,.37,.302,EMBER,.59*hit);
      splinter(.82,base-.04,-.42,-1.09,6.79,.37,.118,LEMON,.68*hit);
      splinter(.82,base-.04,-.42,-1.09,6.79,.37,.059,WHITE,hit);
      splinter(-1.42,base-.02,1.04,1.42,base+.02,-1.04,.16,SUN,.826*hit);
      splinter(-2.43,y-.26,1.78,2.43,y+.26,-1.78,.091,LEMON,hit);
      flare(.09,y,-.05,1.14,IVORY,hit);
      for(let j=0;j<9;j++){
        const a=j*TAU/9+.31,dx=Math.sin(a),dz=Math.cos(a);
        splinter(.95*dx,base+.09,.95*dz,dx*1.52,base+1.96+(j%3)*.15,dz*1.52,
          .038,LEMON,.84*hit,.29);
      }
    }
  }

  // A sloped, broken front. The thin hot edge outruns a cooler blue echo;
  // each brushstroke has its own taper, lift and angular gap.
  function corona(r,t,secondary){
    const age=t-(secondary?.217:.083);
    if(age<=0)return;
    const f=glide(age/(secondary?.536:.467));
    const amp=smooth(age/.098)*(1-smooth((age-.354)/.331));
    if(!amp)return;
    const reach=r*(.249+(secondary?.683:.755)*f);
    const twist=(secondary?-.68:.519)*f;
    const n=secondary?6:8;
    for(let j=0;j<n;j++){
      const mid=twist+TAU*j/n, arc=TAU/n*(j%2?.735:.904);
      const lift=(secondary?.31:.69)*(j%3===1?.68:1);
      function stroke(inner,outer,offset,colour,ai,ao){
        for(let k=0;k<=12;k++){
          const u=k/12,a=mid+u*arc,dx=Math.sin(a),dz=Math.cos(a);
          const taper=Math.sqrt(Math.max(0,Math.sin(PI*u)));
          const edge=reach+(.159*u-.091)*f, h=.184+lift*(.24+.76*u)*taper;
          const ri=edge+inner*taper,ro=edge+outer*taper,scale=taper*amp;
          span(dx*ri,h+offset*taper,dz*ri,dx*ro,h,dz*ro,colour,ai*scale,ao*scale,k);
        }
      }
      stroke(secondary?-.62:-.89,0,-lift*.45,secondary?BLUE:EMBER,0,.84);
      stroke(-.276,0,-.046,secondary?ICE:SUN,0,.96);
      stroke(0,.212,.012,secondary?BLUE:SUN,.71,0);
      stroke(-.076,.033,-.035,secondary?ICE:IVORY,.98,1);
      if(!secondary){
        stroke(.112,.149,-.022,LEMON,.61,.94);
        stroke(-.557,-.528,-.008,LEMON,.36,.86);
      }
    }
  }

  function bellStrike(e,t,low){
    const r=e.radius;
    bellSeal(r,t,low);
    const hit=low?0:smooth((t-.049)/.082)*(1-smooth((t-.157)/.154));
    toll(t,hit,low);
    if(low)return;
    if(t<.21)flare(0,1.04,0,1.09-.77*smooth(t/.211),IVORY,1-smooth(t/.21));
    if(t<.37){
      const floorGlow=1-smooth((t-.097)/.273);
      const shadow=r*(.39+.20*glide(t/.37));
      hoop(shadow,.103,-shadow*.59,0,0,BLUE,.48*floorGlow,0,48);
      hoop(shadow*.71,.107,-.191,.001,0,ICE,0,.62*floorGlow,48);
      hoop(shadow*.71,.107,0,.241,0,BLUE,.64*floorGlow,0,48);
    }
    corona(r,t,false);
    corona(r,t,true);
    if(t<.109)return;
    // Windblown flakes follow ballistic arcs. Their timing and paths depend
    // only on the cast tick, never the frame rate or order of other effects.
    const rand=dice((e.born||0)*23+197);
    for(let j=0;j<42;j++){
      const age=clamp((t-.109-rand()*.171)/.721);
      const a=j*2.39996+rand()*.39+age*.117,dx=Math.sin(a),dz=Math.cos(a);
      const d=(.41+.59*glide(age/.676))*r*(.77+.38*rand());
      const h=.19+(rand()*1.84+.56)*Math.sin(PI*age);
      const length=(.146+.829*rand())*(1-.66*age);
      const rise=length*(1.76-2.53*age);
      const width=.023+rand()*.036;
      const alpha=smooth(age/.115)*(1-smooth((age-.718)/.282));
      if(!alpha)continue;
      splinter(dx*(d-length),Math.max(.047,h-rise*.29),dz*(d-length),dx*d,Math.max(.047,h+rise*.71),dz*d,
        width,j%4===0?ICE:j%3===0?IVORY:SUN,alpha,.68);
      if(j%6===0)flare(dx*d,h,dz*d,Math.min(.29,h),SUN,alpha);
    }
  }
  return {
    start(){written=0;count=0;},
    draw(e,t,low=false) {
      if(t>=1||written>=max)return;
      x=e.x;z=e.z;
      gain=low?.71*(1-t*t):1-smooth((t-.472)/.528);
      if(isFinisherContact(e)){
        if(!low&&e.skylight)skylight(t);
        return fracture(e,t,low);
      }
      if(!(e.radius>0))return;
      if(e.type==='attack')slash(e,t,low);
      if(e.type==='skill'){
        if(e.kind==='flame')flameBurst(e,t,low);else bellStrike(e,t,low);
      }
    },
    end(){
      geometry.setDrawRange(0,count);
      if(!count)return;
      for(const attr of [position,ink,indices]){
        attr.clearUpdateRanges();
        attr.addUpdateRange(0,attr===indices?count:written*attr.itemSize);
        attr.needsUpdate=true;
      }
    },
    dispose(){group.remove(mesh);geometry.dispose();material.dispose();}
  };
}



