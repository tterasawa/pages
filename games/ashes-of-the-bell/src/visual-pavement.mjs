import * as T from 'three';
import {TAU, dice} from './visual-forge.mjs';

// Low-frequency marbling with a finer grain on top. All strata share one tiny
// deterministic source. This is baked once, not a full-screen noise pass.
function weather(g){
  const stone=document.createElement('canvas');
  stone.width=256;stone.height=208;
  const paint=stone.getContext('2d'),sample=paint.createImageData(256,208),rng=dice(412);
  for(let j=0;j<sample.data.length;j+=4){
    const t=255*rng();
    sample.data.set([t,t,t,255],j);
  }
  paint.putImageData(sample,0,0);
  const pattern=g.createPattern(stone,'repeat');
  g.save();g.globalCompositeOperation='overlay';g.fillStyle=pattern;
  for(const [scale,opacity] of [[1.5,.087],[3.1,.062],[12,.056],[39,.106],[96,.084]]){
    g.save();g.scale(scale,scale);g.globalAlpha=opacity;
    g.fillRect(-1024/scale,-832/scale,2048/scale,1664/scale);g.restore();
  }
  g.restore();
}

// One linear RGB mask shared by every floor. Red is cast light through the
// actual windows. Green is the inlaid procession route and choir stalls.
// Blue holds fractures that kindle as the Bellkeeper's health falls.
function relief(){
  const atlas=document.createElement('canvas');
  atlas.width=1024;atlas.height=832;
  const g=atlas.getContext('2d'),rand=dice(73);
  g.fillStyle='#000';g.fillRect(0,0,1024,832);
  g.translate(512,416);g.scale(1024/23.58,832/19.393);
  g.globalCompositeOperation='lighter';
  function path(points,color,width=0){
    g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
    if(width){g.strokeStyle=color;g.lineWidth=width;g.stroke();}
    else{g.closePath();g.fillStyle=color;g.fill();}
  }
  // A pair of lancets projected at an angle. The tilt follows the wall,
  // so each reflection meets its sill, including those on the west side.
  function glass(x,z,west){
    g.save();g.translate(x,z);if(west)g.rotate(-Math.PI/2);
    g.transform(1,0,west?-.41:.472,1,0,0);
    const spill=g.createLinearGradient(0,0,0,7.82);
    spill.addColorStop(0,'#780000');spill.addColorStop(.37,'#390000');spill.addColorStop(1,'#000000');
    path([[-.868,0],[.868,0],[1.35,6.26],[0,8.02],[-1.35,6.26]],spill);
    for(const d of [-1,1]){
      for(let i=0;i<4;i++){
        const top=.58+i*1.139,bottom=top+1.037;
        const u=(q,y)=>d*(q+.046*y);
        const strength=['#3c0000','#650000','#4d0000','#270000'][i];
        path([[u(.011,top),top],[u(.625,top),top],[u(.625,bottom),bottom],[u(.011,bottom),bottom]],strength);
        path([[u(.321,top),top],[u(.611,top+.526),top+.526],[u(.321,bottom),bottom],[u(.032,top+.526),top+.526]],'#240000');
      }
      path([[d*.234,5.107],[d*.855,5.107],[d*.545,6.23]],'#230000');
    }
    g.restore();
  }
  for(const d of [-1,1]){
    for(const i of [1,3])glass(d*i*3.396,-9.615,false);
    for(const i of [1,2])glass(-11.679,d*i*3.851,true);
  }
  for(const d of [-1,1]){
    g.save();if(d<0)g.rotate(Math.PI);
    // Split approach at either end of the seal. Canted corners and an
    // inner shadow keep this a stone inlay rather than a second warning.
    path([[-1.67,9.24],[-1.67,6.13],[0,5.82],[1.67,6.13],[1.67,9.24]],'#003a00');
    for(const side of [-1,1]){
      const x=side*1.536;
      path([[x,9.22],[x,6.237],[0,5.925]],'#007500',.076);
      path([[x*.912,9.22],[x*.912,6.331],[0,6.104]],'#007000',.025);
      for(let i=0;i<6;i++){
        const y=6.593+i*.414;
        path([[x*.965,y-.158],[x*1.045,y],[x*.965,y+.158],[x*.893,y]],'#005d00');
      }
    }
    for(let i=0;i<3;i++){
      const y=6.99+i*.878;
      path([[-.353,y],[0,y-.57],[.353,y],[0,y+.219],[-.353,y]],'#004900',.053);
      path([[0,y-.359],[0,y+.127]],'#007300',.098);
    }
    // Four inlaid side vaults, broken by the aisle at the centre.
    for(const side of [-1,1])for(const level of [1,2]){
      g.save();g.translate(side*8.223,level*3.013);
      const slab=[[-1.251,-.728],[-.849,-1.156],[.849,-1.156],[1.251,-.728],
        [1.251,.728],[.849,1.156],[-.849,1.156],[-1.251,.728],[-1.251,-.728]];
      path(slab,'#002d00');path(slab,'#004200',.085);
      g.scale(.87,.87);path(slab,'#004900',.036);
      path([[0,-.884],[0,.79]],'#008900',.104);
      path([[-.46,-.267],[.46,-.267]],'#007500',.081);
      path([[-.124,.08],[0,.574],[.124,.08]],'#005600',.043);
      g.restore();
    }
    g.restore();
  }
  // Choir: the otherwise unused centre of the green channel is an orrery.
  // Interrupted ellipses and brass stars, not a circular danger boundary.
  for(let i=0;i<3;i++){
    g.save();g.rotate(i*TAU/3+.181);
    for(const sign of [-1,1]){
      g.beginPath();g.ellipse(0,0,5.08,2.194,0,sign*.18,sign*1.38,sign<0);
      g.strokeStyle='#006f00';g.lineWidth=.048;g.stroke();
    }
    path([[4.753,0],[5.077,-.134],[5.397,0],[5.077,.134]],'#00c500');
    path([[5.071,-.26],[5.071,.26]],'#00cb00',.077);
    g.restore();
  }
  // Broken mineral veins: no regular radial lines that could resemble an attack.
  for(let j=0;j<18;j++){
    g.save();g.rotate((j+rand()*.5)*TAU/18);
    let x=0,y=4.2+rand()*2.41;
    for(let k=0;k<21;k++){
      const u=x+(rand()-.5)*.722,v=y+.105+rand()*.436;
      const w=.014+rand()*.057;
      path([[x,y],[u,v]],'#0000ac',w);
      path([[x,y],[u,v]],'#000018',w*3.81);
      if(rand()>.68)path([[x,y],[x-.331,y+.176],[x-.442,y+.456]],'#000068',w*.72);
      x=u;y=v;
    }
    g.restore();
  }
  return new T.CanvasTexture(atlas);
}

function pavement(){
  const c=document.createElement('canvas');c.width=2048;c.height=1664;
  const g=c.getContext('2d'), rand=dice(98132);
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
  const line=(points,c,width=1)=>{
    g.strokeStyle=c;g.lineWidth=width;g.beginPath();
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
  };
  const circle=(r,color,width=1,a=0,b=TAU)=>{
    g.beginPath(); g.arc(0,0,r,a,b); g.strokeStyle=color;g.lineWidth=width;g.stroke();
  };
  rect(0,0,c.width,c.height,'#1a2028');
  g.translate(1024,832);
  for(let j=-8;j<8;j++) for(let i=-9;i<9;i++){
    const x=i*128+(j%2?64:0), y=j*104;
    const light=Math.floor(rand()*15);
    const shade=g.createLinearGradient(x,y,x+58,y+107);
    shade.addColorStop(0,'rgb('+(77+light)+','+(83+light)+','+(89+light)+')');
    shade.addColorStop(1,'rgb('+(58+light)+','+(65+light)+','+(74+light)+')');
    rect(x+1,y+1,126,102,shade);
    line([[x+2,y+101],[x+2,y+2],[x+124,y+2]],'#b3b7b157',2);
    line([[x+1,y+102],[x+126,y+102],[x+126,y+4]],'#090e153a',3);
    if(rand()>.43){
      const edge=rand()>.5?x+2:x+126;
      for(let k=0;k<6;k++){
        const a=edge+(x+64-edge)*rand()*.218,b=y+7+rand()*88;
        line([[edge,b-2],[a,b+rand()*7],[edge,b+5]],'#15192166',2.1);
      }
    }
    if(rand()>.54){
      let a=x+rand()*125,b=y;
      const pts=[[a,b]];
      for(let k=0;k<6;k++){a+=rand()*24-12;b+=rand()*16;pts.push([a,b]);}
      line(pts,'#181e2899',1.4);
    }
  }
  for(let i=0;i<32000;i++){
    const x=rand()*2048-1024,y=rand()*1664-832;
    rect(x,y,rand()*7,rand()*3,rand()<.5?'#0b111717':'#e6d9b711');
  }
  function inset(w,h){
    g.strokeStyle='#151b25bd';g.lineWidth=17;g.strokeRect(-w,-h,2*w,2*h);
    g.strokeStyle='#988465b0';g.lineWidth=2.5;g.strokeRect(-w,-h,2*w,2*h);
  }
  inset(978,790);inset(932,742);
  for(let i=-10;i<=10;i++)for(const d of [-1,1]){
    const x=i*86;
    line([[x-26,d*761],[x,d*782],[x+26,d*761],[x,d*748],[x-26,d*761]],'#b2945f94',4.5);
    if(Math.abs(i)<=8){
      line([[d*951,x-22],[d*969,x],[d*951,x+22],[d*935,x],[d*951,x-22]],'#b2945f94',4);
    }
  }
  // Alternating stone, inset bronze and narrow edge highlights give the
  // compass a shallow bevel without geometry above a character's feet.
  function leaf(points,fill){
    g.fillStyle=fill;g.beginPath();
    for(const p of points)g.lineTo(...p);g.closePath();g.fill();
  }
  g.save();
  for(let i=0;i<24;i++){
    const w=i%2?24:53;
    leaf([[-w,-450],[0,-484],[w,-450],[0,-247]],i%2?'#1324376f':'#18344899');
    leaf([[0,-445],[w,-450],[0,-247]],'#8371582e');
    leaf([[-w*.63,-411],[0,-434],[w*.63,-411],[0,-288]],'#16202a5c');
    if(i%2===0){
      leaf([[-29,-478],[0,-542],[29,-478],[0,-407]],'#453423ad');
      leaf([[0,-539],[26,-478],[0,-416]],'#b7985878');
      leaf([[-23,-474],[0,-520],[0,-425]],'#dbc3813b');
      leaf([[-42,-271],[0,-167],[42,-271],[0,-316]],'#14202f6b');
    }
    g.rotate(TAU/24);
  }
  for(let i=0;i<48;i++){
    const r=i%2?0:29;
    line([[-6,-564-r],[0,-566-r],[6,-564-r]],'#9e85568f',3.14);
    if(i%4===2)line([[0,-545],[-42,-507],[0,-549],[42,-507]],'#a98b5c72',2.81);
    g.rotate(TAU/48);
  }
  g.restore();
  for(const [r,a] of [[513,.41],[454,.32],[248,.27],[123,.47]]){
    circle(r,'rgba(5,11,18,'+a+')',12);
    circle(r+6,'#e3cc994e',1.71);
    circle(r-6,'#d7b47676',2.59);
  }
  for(const [r,w,col] of [[481,45,'#19253388'],[506,6,'#baa174bb'],[498,2,'#b6a184'],[462,5,'#ae925dbb'],
          [443,2,'#272837'],[383,3,'#ada18382'],[224,34,'#19313d75'],[246,5,'#ae935885'],[199,2,'#c3a67499'],
          [119,5,'#ba966ab0'],[106,3,'#251c18a1']])circle(r,col,w);
  for(let i=0;i<96;i++){
    line([[0,-467],[0,i%4?-479:-493]],'#927f60',i%4?2:5);
    if(i%8===0){
      line([[-32,-476],[0,-550],[32,-476],[0,-399],[-32,-476]],'#b39764',4);
      line([[0,-524],[0,-438]],'#d1a764',7);
      line([[0,-370],[54,-281],[0,-137],[-54,-281],[0,-370]],'#c6a97e64',3);
      line([[-92,-228],[0,-415],[92,-228]],'#c0a06c5e',4);
    }
    g.rotate(TAU/96);
  }
  line([[0,-101],[72,0],[0,101],[-72,0],[0,-101]],'#d4b786aa',8);
  line([[0,-72],[0,61]],'#e7c48aae',8);line([[-32,-11],[32,-11]],'#e7c48aae',7);
  const shade=g.createRadialGradient(0,-36,105,0,-36,1124);
  shade.addColorStop(0,'#4960701d');shade.addColorStop(.57,'#15233830');shade.addColorStop(1,'#080a18bf');
  rect(-1024,-832,2048,1664,shade);
  weather(g);
  const tex=new T.CanvasTexture(c);tex.anisotropy=2;return tex;
}

export function createPavement(scene,spectrum){
  const stone=pavement(),cast=relief();
  const material=new T.ShaderMaterial({
    uniforms:{map:{value:stone},casts:{value:cast},spectrum,hero:{value:new T.Vector2()},room:{value:0},toll:{value:0}},
    vertexShader:`varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D map,casts;uniform vec3 spectrum;uniform vec2 hero;
      uniform float room,toll;varying vec2 st;
      void main(){
        vec2 p=(st-.5)*vec2(23.58,-19.393);
        vec3 marble=texture2D(map,st).rgb;
        vec3 masks=texture2D(casts,st).rgb;
        vec3 c=marble*spectrum;
        vec3 glass=vec3(.113,.39,.552);
        vec3 inlay=vec3(.182,.144,.086);
        if(room==1.){
          glass=vec3(.083,.473,.31);
          inlay=vec3(.351,.374,.288);
        }else if(room==2.){
          glass=vec3(.399,.218,.606);
          inlay=vec3(.431,.302,.163);
        }else if(room==3.){
          c=mix(c,marble*vec3(.714,.683,.816),.69);
          glass=vec3(.577,.22,.045);
          inlay=vec3(.578,.287,.091);
        }
        float veins=clamp(1.73*marble.g,.19,.81);
        float path=masks.g;
        float gold=smoothstep(.251,.475,path);
        float field=smoothstep(.0,.13,path);
        float aisle=1.-smoothstep(1.5,2.5,abs(p.x));
        float outer=smoothstep(5.49,5.83,length(p));
        float visible=room==2.?mix(.688,aisle,outer):outer*(room==1.?1.:aisle);
        c*=1.-field*visible*.32;
        c+=visible*(gold*inlay*.66+field*.058*spectrum);
        if(room==3.){
          c+=vec3(.114,-.029,-.033)*aisle*field*outer;
          c+=vec3(.357,.154,.035)*masks.b*(.36+.32*toll);
        }
        c+=masks.r*glass*(.31+veins);
        float glow=max(.0,1.-length(p-hero)/3.);
        c+=vec3(.119,.103,.054)*glow*glow;
        vec2 n=vec2(min(abs(abs(p.x)-8.49),abs(abs(p.x)-1.718)),p.y+9.263);
        vec2 m=vec2(p.x+11.414,min(min(abs(p.y+5.774),abs(p.y-1.923)),abs(p.y-5.774)));
        float torch=max(0.,1.-sqrt(min(dot(n,n),dot(m,m)))/3.68);
        float bounce=1.-smoothstep(-.81,.49,sin(p.x*1.04+p.y*.714));
        c*=.861+.126*bounce;
        c+=vec3(.588,.24,.037)*torch*torch*(.501+veins);
        c+=vec3(.018,.049,.079)*bounce*max(.0,(-p.x-p.y)/13.);
        c*=.639+.361*smoothstep(.0,1.7,min(11.7-abs(p.x),9.69-abs(p.y)));
        gl_FragColor=vec4(c,1.);
      }`
  });
  const floor=new T.Mesh(new T.PlaneGeometry(23.58,19.393),material);
  floor.rotation.x=-Math.PI/2;
  scene.add(floor);
  return {
    update(s,toll){
      material.uniforms.hero.value.set(s.player.x,s.player.z);
      material.uniforms.room.value=s.room;
      material.uniforms.toll.value=toll;
    },
    dispose(){stone.dispose();cast.dispose();}
  };
}
