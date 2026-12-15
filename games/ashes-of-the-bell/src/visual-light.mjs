import * as T from 'three';
import {dice} from './visual-forge.mjs';
import {torches} from './visual-sanctuary.mjs';

// Small translucent sources in the world, not a full-frame bloom filter.
// Three.js keeps the translucent planes depth-tested against the architecture.
export function atmosphere(scene,title=false) {
  const seed=dice(title?135:1389), time={value:0}, stage={value:0};
  const verts=[], attrs=[], colors=[];
  function lamp(x,y,z,r,g,b,w,h,kind){
    for (const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
      verts.push(x,y,z);attrs.push(u,v,w,h);colors.push(r,g,b,kind);
    }
  }
  function beam(x,z,west){
    // Project directly onto the sill's patch on the floor. Real world
    // coordinates let actors, mouldings and the wall occlude the shaft.
    for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
      const along=6.21*v, offset=u*(.91+.43*v);
      verts.push(x+(west?along:offset+.472*along),3.45*(1-v)+.012,z+(west?.41*along-offset:along));
      attrs.push(u,v,0,0);
      colors.push(.174,.392,.483,5);
    }
  }
  function flame(x,y,z,scale=1){
    lamp(x,y,z,1,.35,.069,1.86*scale,1.746*scale,1);
    lamp(x,y,z,1,.63,.168,.714*scale,.884*scale,1);
  }
  if(title) {
    lamp(0,3.056,1.203,.81,.239,.024,5.1,1.24,1);
    lamp(0,3.26,1.15,1,.347,.058,4.21,.173,1);
    for(const s of [-1,1]){
      flame(s*3.723,2.019,2.336,1.521);
      lamp(s*4.11,5.047,-2.039,.218,.32,.39,1.15,5.06,0);
    }
  } else {
    for(const [x,y,z] of torches)flame(x+.179,y+1.49,z+.17,1.217);
    for (const [x,z] of [[-14.617,10.114],[16.633,-7.142]])flame(x,.671,z+.344,1.593);
    for(let i=-3;i<=3;i++){
      if(i!==0&&Math.abs(i)!==2)lamp(i*3.396,2.58,-9.586,.115,.31,.389,2.59,3.212,0);
    }
    for(let i=-2;i<=2;i++)if(i!==0)lamp(-11.685,2.58,i*3.851,.094,.29,.36,2.506,3.459,0);
    lamp(0,.91,-9.368,.126,.419,.341,2.683,2.995,2);
    // The lower gallery glows from within. Each lamp stays behind the lip
    // of the terrace; none of these touches the playable surface.
    for(let i=0;i<7;i++)lamp((i-3)*3.253,-2.836,10.263,.063,.164,.206,1.879,3.338,3);
    for(let i=0;i<6;i++)lamp(12.337,-2.836,(2.5-i)*3.253,.066,.17,.219,1.792,3.338,3);
    // A corona on the last room's black sun, kept off in ordinary rooms.
    lamp(.132,3.48,-9.012,.833,.275,.031,2.641,2.739,4);
    lamp(.112,3.48,-8.856,1.,.537,.151,1.921,.147,4);
    lamp(.112,3.48,-8.856,1.,.537,.151,.161,1.977,4);
    for(const d of [-1,1]){
      for(const i of [1,3])beam(d*i*3.396,-9.615,false);
      for(const i of [1,2])beam(-11.679,d*i*3.851,true);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('data',new T.Float32BufferAttribute(attrs,4));g.setAttribute('tint',new T.Float32BufferAttribute(colors,4));
  const glowMat=new T.ShaderMaterial({
    uniforms:{time,stage,opened:{value:0},toll:{value:0}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      attribute vec4 data,tint;
      varying vec2 st;
      varying vec4 col;
      void main(){st=data.xy;col=tint;
        gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.)+vec4(data.xy*data.zw,0.,0.));
      }`,
    fragmentShader:`
      varying vec2 st;
      varying vec4 col;
      uniform float time,stage,opened,toll;
      void main(){
        float t=clamp(1.-length(st),0.,1.);
        float a=t*t*(.81+.044*sin(8.1*time)+.047*sin(17.3*time+st.y));
        vec3 hue=col.rgb;
        if(col.a<.5 || col.a>4.5 || (col.a>2.5 && col.a<3.5)){
          if(stage==1.)hue=hue*vec3(.64,1.12,.759);
          if(stage==2.)hue=hue.brg;
          if(stage==3.)hue=hue.bgr;
          if(col.a>4.5){
            float streak=.71+.29*smoothstep(.07,.21,abs(st.x));
            a=.327*streak*(1.-smoothstep(.49,1.,abs(st.x)))*(1.-smoothstep(.0,1.,st.y));
          }
        }else if(col.a>3.5) {
          a*=stage==3.?.362+.283*toll:0.;
        }else if(col.a>1.5) a*=opened;
        gl_FragColor=vec4(hue,a);
      }`
  });
  const glow=new T.Mesh(g,glowMat);glow.renderOrder=2;glow.frustumCulled=false;scene.add(glow);

  const points=new T.BufferGeometry(), data=[];
  for(let i=0;i<(title?290:190);i++)data.push((seed()-.5)*(title?24:37),seed(),(seed()-.5)*(title?7:27));
  points.setAttribute('position',new T.Float32BufferAttribute(data,3));
  const ash=new T.ShaderMaterial({
    uniforms:{time,cover:{value:Number(title)}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float time,cover;
      varying float glow,hot;
      void main(){
        vec3 p=position;
        float k=fract(p.x*2.17+p.z*.137);
        float t=fract(p.y+time*(.033+.036*k));
        p.x+=.399*sin(3.*t+p.z*2.711);
        p.y=t*(8.+cover*2.)-1.;
        glow=sin(t*3.14159)*(.52+.31*cover)*(.611+.37*cos(k*5.21+time*2.));
        hot=k;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=1.+k*2.2+cover*1.6;
      }`,
    fragmentShader:`
      varying float glow,hot;
      void main(){
        float a=1.-smoothstep(.08,.48,length(gl_PointCoord-.5));
        gl_FragColor=vec4(mix(vec3(.579,.67,.73),vec3(1.,.484,.102),hot),a*glow);
      }`
  });
  const dust=new T.Points(points,ash);dust.frustumCulled=false;dust.renderOrder=20;scene.add(dust);
  return {update(t,room,open=false,toll=0){
    time.value=t;stage.value=room;
    glowMat.uniforms.opened.value=Number(open);
    glowMat.uniforms.toll.value=toll;
  }};
}

export function backdrop(scene,title) {
  const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{cover:{value:Number(title)},stage:{value:0},aspect:{value:1.777}},
    depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,.99,1.);}`,
    fragmentShader:`
      varying vec2 st;
      uniform float cover,stage,aspect;
      void main(){
        vec3 c=vec3(.043,.061,.087);
        if(cover>.5){
          vec2 p=st-vec2(.5+clamp((aspect-.81)*.48,.0,.191),.531);
          p.x*=aspect;
          float r=length(p);
          float a=atan(p.y,p.x);
          float ray=pow(abs(cos(a*16.)),24.)*.107+pow(abs(cos(a*32.)),32.)*.073;
          float halo=1.-smoothstep(.2,.78,r);
          c+=mix(vec3(.06,.119,.159),vec3(.66,.228,.042),halo)*(halo+ray);
          c+=vec3(.191,.167,.121)*exp(-r*2.9);
        }else{
          float fog=exp(-abs(st.y-.586)*3.64);
          vec3 haze=stage==3.?vec3(.191,.069,.031):vec3(.089,.136,.165);
          c+=haze*fog;
          c+=vec3(.108,.053,.018)*exp(-abs(st.y-.153)*9.42);
        }
        gl_FragColor=vec4(c,1.);
      }`
  }));
  bg.renderOrder=-100;bg.frustumCulled=false;scene.add(bg);
  bg.onBeforeRender=(_,__,camera)=>{bg.material.uniforms.aspect.value=(camera.right-camera.left)/(camera.top-camera.bottom);};
  return bg.material.uniforms.stage;
}
