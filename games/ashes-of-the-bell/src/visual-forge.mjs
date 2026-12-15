// Small, flat-shaded sculpture kit. A batch is a single draw call, not a mesh per brick.
import * as T from 'three';

export const PI = Math.PI, TAU = 2*PI;
export const clamp = x => Math.max(0, Math.min(1,x));
export function dice(seed) {
  return () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296;
}

const primitive = new Map(), up = new T.Vector3(0,1,0);
function shape(key, create) {
  let g = primitive.get(key);
  if (!g) {
    g = create();
    if (g.index) g = g.toNonIndexed();
    primitive.set(key,g);
  }
  return g;
}
function transform(x,y,z,rx,ry,rz,w=1,h=1,d=1) {
  const r = rx?.isQuaternion ? rx : new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
  return new T.Matrix4().compose(new T.Vector3(x,y,z),r,new T.Vector3(w,h,d));
}
const v = new T.Vector3();
export class Forge {
  constructor(){
    this.mat = new T.Matrix4(); this.xyz=[]; this.rgba=[];
  }
  // Rotation is local Y followed by X/Z for all the radial ornamentation.
  at(x,y,z,ry,fn,rx=0,rz=0,s=1){
    const m = this.mat;
    this.mat = m.clone().multiply(transform(x,y,z,rx,ry,rz,s,s,s));
    fn(this);
    this.mat = m;
    return this;
  }
  _put(x,y,z,m,c,f) {
    v.set(x,y,z).applyMatrix4(m);
    this.xyz.push(v.x,v.y,v.z);
    this.rgba.push(c >> 16 & 255,c >> 8 & 255,c & 255,f);
  }
  _shape(g,x,y,z,w,h,d,c,f,rx,ry,rz){
    const m = this.mat.clone().multiply(transform(x,y,z,rx,ry,rz,w,h,d));
    const positions = g.attributes.position.array;
    for(let i=0; i<positions.length; i+=3) this._put(positions[i],positions[i+1],positions[i+2],m,c,f);
  }
  face(a,b,c,col,f=0) {
    for(const p of [a,b,c]) this._put(...p,this.mat,col,f);
  }
  quad(a,b,c,d,col,f=0) { this.face(a,b,c,col,f);this.face(a,c,d,col,f); }
  box(x,y,z,w,h,d,c,f=0,rx=0,ry=0,rz=0) {
    this._shape(shape('box',()=>new T.BoxGeometry()),x,y,z,w,h,d,c,f,rx,ry,rz);
  }
  gem(x,y,z,w,h,d,c,f=0,rx=0,ry=0,rz=0) {
    this._shape(shape('gem',()=>new T.OctahedronGeometry(.5)),x,y,z,w,h,d,c,f,rx,ry,rz);
  }
  orb(x,y,z,w,h,d,c,f=0,rx=0,ry=0,rz=0) {
    this._shape(shape('orb',()=>new T.DodecahedronGeometry(.53)),x,y,z,w,h,d,c,f,rx,ry,rz);
  }
  drum(x,y,z,rt,rb,h,c,f=0,n=8,rx=0,ry=0,rz=0,depth=1) {
    const g = shape('c'+n+':'+rt+':'+rb,()=>new T.CylinderGeometry(rt,rb,1,n));
    this._shape(g,x,y,z,1,h,depth,c,f,rx,ry,rz);
  }
  rod(a,b,r,c,f=0,taper=1,n=6) {
    const dir = new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const len = dir.length();
    if(len<1e-6) return;
    const q = new T.Quaternion().setFromUnitVectors(up,dir.normalize());
    const g = shape('r'+n+':'+taper,()=>new T.CylinderGeometry(taper,1,1,n));
    this._shape(g,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,c,f,q,0,0);
  }
  hoop(x,y,z,r,t,c,f=0,rx=0,ry=0,rz=0,n=24,scaleY=1) {
    const g = shape('t'+n+':'+t+':'+r,()=>new T.TorusGeometry(r,t,4,n));
    this._shape(g,x,y,z,1,scaleY,1,c,f,rx,ry,rz);
  }
  // Each entry is [height, radius, colour of the band above, finish].
  profile(levels,n=24) {
    for (let j=1;j<levels.length;j++) {
      const [h,r,c,f=0] = levels[j-1], [top,rt] = levels[j];
      for (let i=0;i<n;i++) {
        const a=i*TAU/n, b=(i+1)*TAU/n;
        const p=(t,y,d)=>[Math.sin(t)*d,y,Math.cos(t)*d];
        this.quad(p(a,h,r),p(b,h,r),p(b,top,rt),p(a,top,rt),c,f);
      }
    }
  }
  bake() {
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    g.setAttribute('pigment',new T.Uint8BufferAttribute(this.rgba,4,true));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    this.xyz=[]; this.rgba=[];
    return g;
  }
}

// Pigment RGB is an artist's display-space palette. A separates patina, polished
// facets and self-lit enamel. No conversion or postprocess pass is necessary.
export const METAL=130, GILT=174, LIGHT=255, SILK=46;
export function enamel({architecture=false}={}) {
  return new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{hit:{value:0},heat:{value:0},spectrum:{value:new T.Vector3(1,1,1)}},
    defines: architecture ? { ARCH:1 } : {},
    vertexShader:`
      attribute vec4 pigment;
      varying vec4 dye;
      varying vec3 n;
      varying vec3 world;
      void main(){
        world = (modelMatrix*vec4(position,1.)).xyz;
        n = normalMatrix*normal;
        dye = pigment;
        gl_Position = projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec4 dye;
      varying vec3 n;
      varying vec3 world;
      uniform vec3 spectrum;
      uniform float hit,heat;
      void main(){
        vec3 N = normalize(n)*(gl_FrontFacing?1.:-1.);
        vec3 key = vec3(-.56,.78,.28);
        vec3 halfLight = normalize(key+vec3(0,0,1));
        float metal = min(1.,dye.a*1.42);
        float spec = pow(max(dot(N,halfLight),0.),7. + 20.*metal);
        float side = max(0.,dot(N,vec3(.81,.2,-.54)));
        float rim = pow(max(0.,1.-abs(N.z)),3.);
        float light = max(0.,dot(N,key));
        vec3 shade = vec3(.51,.54,.63) + vec3(.62,.67,.72)*light;
        shade += vec3(.61,.33,.13)*side;
        vec3 rgb = dye.rgb*shade + vec3(.85,.92,1.)*spec*(.055+.4*metal);
        rgb += vec3(.88,.61,.33)*rim*(.08+.21*metal);
        rgb += metal*.095*max(.0,sin(N.x*7.+N.y*3.))*vec3(.9,.89,.78);
        #ifdef ARCH
          float veins = fract(52.982*fract(dot(floor(world.xz*16.+world.y*11.),vec2(.06711,.005837))));
          rgb *= (.91+.14*veins);
          rgb *= spectrum;
          rgb *= mix(.16,1.,smoothstep(-6.3,1.8,world.y));
          rgb += vec3(.017,.021,.032);
        #else
          rgb *= mix(.74,1.11,smoothstep(.0,1.2,world.y));
          rgb += heat*vec3(.4,.07,.035)*(.28+rim);
          rgb = mix(rgb,vec3(1.,.9,.65),hit*.76);
        #endif
        if (dye.a>.9){
          rgb = dye.rgb;
          #ifdef ARCH
            if(dye.b>dye.r){
              if(spectrum.g>1.08)rgb*=vec3(.64,1.145,.79);
              if(spectrum.b>1.15)rgb=rgb.brg*vec3(.88,1.03,1.41);
              if(spectrum.r>1.2)rgb=rgb.bgr*vec3(1.17,.718,.641);
            }
          #endif
        }
        gl_FragColor=vec4(rgb,1.);
      }`
  });
}

export function sculpt(build,material){
  const f = new Forge();
  build(f);
  return new T.Mesh(f.bake(),material);
}

