import * as T from 'three';
import {TAU,PI,dice,METAL as M,GILT as G,LIGHT as L,SILK as S} from './visual-forge.mjs';
import {bell} from './models.mjs';

const granite=0x404753,stone=0x51565f,rim=0x767472,lightStone=0x8a8475,basalt=0x242c37;
const shade=0x131927, iron=0x282532, brass=0x906138, gold=0xc69853, fire=0xff9334;
const sides=[-1,1];

// Composite shafts and interlocking pointed archivolts. The near walls have
// their entire ornament BELOW the playable plane; no camera cutaway necessary.
function pier(f,h,r) {
  f.box(0,.137,0,r*2.81,.274,r*2.81,basalt);
  f.drum(0,.343,0,r*1.049,r*1.53,.205,stone,M);
  f.drum(0,.515,0,r,r*1.15,.15,rim,M);
  f.drum(0,h/2,0,r*.863,r,h-.83,granite,0,8);
  for(const d of sides)f.drum(d*r*.744,h*.511,r*.523,r*.272,r*.337,h-.705,stone,M,6);
  for(const [y,radius,height,c] of [[.584,1.173,.067,brass],[.678,1.04,.071,basalt],
    [h-.457,.988,.121,brass],[h-.292,1.12,.196,rim],[h-.118,1.345,.133,basalt]])
    f.drum(0,y,0,r*radius,r*radius,height,c,M);
  f.box(0,h,0,r*2.842,.128,r*2.842,stone);
  f.box(0,h+.104,0,r*2.597,.081,r*2.597,brass,M);
}

function vault(f,w,h,c,z,width=.13,cap=0,fill=0) {
  const point=(s,i,r)=> {
    const a=(i/8)*Math.acos(1/3);
    return [s*(1.5*Math.cos(a)-.5)*r,h+1.5*Math.sin(a)*r,z];
  };
  for(const s of sides) {
    const v=s*(w+width*.5);
    f.box(v,h*.5,z,width,h,width,c,M);
    if(fill)f.quad([0,0,z-.057],[s*w,0,z-.057],[s*w,h,z-.057],[0,h,z-.057],fill,cap);
    for(let i=0;i<8;i++){
      const a=point(s,i,w),b=point(s,i+1,w),e=point(s,i,w+width),d=point(s,i+1,w+width);
      f.quad(a,b,d,e,c,M);
      f.quad(a,b,[b[0],b[1],z-.175],[a[0],a[1],z-.175],basalt);
      if(fill)f.face([0,h,z-.059],[a[0],a[1],z-.059],[b[0],b[1],z-.059],fill,cap);
    }
  }
}

function lancet(f,w,gate) {
  f.box(0,2.48,-.45,w*2+.08,5.48,.76,basalt);
  f.box(0,.21,-.061,w*2+.03,.613,.482,granite);
  f.box(0,.55,-.026,w*2+.084,.135,.481,rim,M);
  f.box(0,5.053,-.096,w*2+.12,.382,.52,granite);
  f.box(0,5.276,-.052,w*2+.132,.104,.641,rim,M);
  vault(f,w*.796,2.542,stone,.154,.238,0,shade);
  vault(f,w*.759,2.54,brass,.179,.044);
  if(gate){
    // A black passage, outlined by the portcullis and two nested tracery arcs.
    vault(f,w*.639,2.343,basalt,.202,.164,0,0x07090f);
    for(const s of sides)f.box(s*1.037,1.21,.304,.123,2.403,.24,brass,M);
    f.hoop(0,3.628,.245,.386,.046,gold,G,0,0,0,12);
    f.gem(0,3.633,.325,.287,.644,.114,0xffae4c,L);
    return;
  }
  const tint=0x498fa6, tall=w*.255;
  for(const s of sides) f.at(s*w*.287,.713,.183,0,b=>{
    vault(b,tall,1.816,granite,.065,.071,L,tint);
    b.box(0,.914,.07,.051,1.831,.065,iron);
    for(const y of [.61,1.24,1.813])b.box(0,y,.078,tall*2,.049,.058,iron);
    for(let j=0;j<3;j++){
      const y=j*.603+.325;
      b.gem(0,y,.083,tall*.921,.56,.032,j===1?0x82d4d5:0x4a6f85,L);
    }
  });
  f.hoop(0,3.531,.214,.408,.073,stone,M,0,0,0,12);
  f.hoop(0,3.531,.232,.303,.024,brass,G,0,0,0,12);
  for(let i=0;i<6;i++) f.at(0,3.531,.201,0,b=>b.gem(0,.181,0,.121,.231,.029,0x7ccbd9,L),0,i*PI/3);
  f.gem(0,3.531,.228,.15,.193,.061,gold,G);
}

function pennant(f,w,h,c) {
  f.rod([-w*.656,0,0],[w*.656,0,0],.048,gold,M);
  for(let i=0;i<7;i++){
    const p=j=>[(j/7-.5)*w,-h*(1-.329*Math.abs(j/7-.5)*2),.043*(j%2)+.066];
    const a=p(i),b=p(i+1);
    f.quad([a[0],0,a[2]],a,b,[b[0],0,b[2]],c,S);
    f.rod(a,b,.014,gold,G);
  }
  for(const s of sides) {
    f.rod([w*.438*s,0,.102],[w*.438*s,-h*.68,.113],.019,brass,M);
    f.rod([0,-.21*h,.133],[w*.29*s,-h*.394,.133],.021,gold,M);
    f.rod([0,-.625*h,.133],[w*.29*s,-h*.394,.133],.021,gold,M);
  }
  f.gem(0,-h*.415,.141,w*.21,h*.252,.048,gold,G);
}

function cresset(f,x,y,z,great=false) {
  f.at(x,y,z,0,b=>{
    b.drum(0,.173,0,.199,.275,.349,basalt,M);
    b.drum(0,.607,0,.105,.143,.556,brass,M);
    b.drum(0,.873,0,.331,.12,.267,brass,M);
    b.drum(0,1.032,0,.343,.339,.084,iron,M);
    b.drum(0,1.075,0,.292,.331,.036,0xff7233,L);
    for(let j=0;j<5;j++)b.at(0,1.08,0,j*TAU/5,v=>{
      v.gem(0,.104,.291,.105,.391,.115,gold,G,-.313);
      v.gem(0,.193,.114,.182,.552,.204,fire,L,.22);
    });
    b.gem(0,.341,0,.269,.759,.233,0xffec9c,L,.037,0,-.169);
  },0,0,great?1.275:1);
}

function strand(f,a,b,sag,count=24,r=.086) {
  // Open chain links step along a catenary, with alternating rolled faces.
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  const yaw=Math.atan2(-dz,dx);
  for(let i=0;i<count;i++) {
    const t=(i+.5)/count, q=4*sag*t*(1-t);
    const angle=Math.atan2(dy-4*sag*(1-2*t),Math.hypot(dx,dz));
    f.at(a[0]+t*dx,a[1]+t*dy-q,a[2]+t*dz,yaw,k=>{
      k.hoop(0,0,0,r,r*.321,i%2?0x555064:0x3b3442,M,0,i%2?1.06:.17,0,8,1.67);
    },0,angle-PI/2);
  }
}

// Through the lancets beneath the floor, a much lower procession of lights.
// These are flat panes, not a collection of point lights or shadow maps.
function lowerGallery(b,i) {
  const y=2.157, z=.158;
  b.face([-.592,.1,z],[0,3.748,z],[.592,.1,z],0x101c28);
  for(const d of sides) {
    const a=d*.198;
    b.quad([a-.048,y-.72,z+.02],[a,y+.61,z+.02],[a+.048,y-.72,z+.02],[a,y-1.18,z+.02],0x326480,L);
    b.gem(a,y+.68,z+.027,.109,.284,.049,0x8ba8a3,L);
  }
  b.gem(0,y+.272,z+.028,.103,2.413,.062,0x568ea8,L);
  b.gem(0,y+1.07,z+.039,.221,.278,.063,0xdb8b44,L);
  // Broad hanging loops with bevels remain readable when each arch is <50px.
  const p=(u,offset)=>[u*1.615,4.765-.994*(1-u*u)+offset,.42];
  for(let j=0;j<8;j++){
    const a=j/4-1,c=a+.25;
    b.quad(p(a,0),p(c,0),p(c,-.082),p(a,-.082),iron);
    b.quad(p(a,0),p(c,0),p(c,.024),p(a,.024),brass,M);
  }
  b.gem(0,3.606,.42,.179,.472,.123,brass,M);
  if(i%2===0) {
    b.gem(0,3.456,.489,.079,.286,.048,0xffb05c,L);
    b.face([-1.937,4.59,.416],[-1.605,1.681,.434],[-1.271,4.59,.416],0x612336,S);
    b.gem(-1.606,3.636,.463,.133,.785,.047,brass,M);
  }
}

function wall(f,n,spacing,north) {
  for(let j=0;j<n;j++){
    const i=j-(n-1)*.5, x=i*spacing;
    f.at(x,0,0,0,b=>lancet(b,spacing/2,north&&i===0));
    // Two projecting tracery ribs in front of the otherwise flat coping.
    for(const d of sides){
      const a=[x+d*spacing*.452,5.287,.204],top=[x,5.943,.204];
      f.rod(a,top,.089,basalt,M,1,4);
      f.rod([a[0],5.36,.227],[x,6.016,.227],.027,brass,M,1,4);
      f.face(a,top,[x,5.252,.198],granite);
    }
    f.gem(x,5.578,.288,.229,.523,.119,brass,G);
    f.gem(x,5.581,.344,.086,.307,.057,0x7fa2a9,L);
    if((north&&Math.abs(i)===2)||(!north&&i===0))f.at(x,4.253,.481,0,b=>pennant(b,1.36,3.441,0x782632));
  }
  for(let i=0;i<=n;i++){
    const x=(i-n/2)*spacing;
    f.at(x,-.08,.301,0,b=>{
      pier(b,5.311,.379);
      b.drum(0,5.662,0,.037,.376,.865,granite,M);
      b.gem(0,6.073,0,.103,.353,.103,gold,G);
    });
  }
}
export const torches=[
  [-8.49,0,-9.263],[-1.718,0,-9.263],[1.718,0,-9.263],[8.49,0,-9.263],
  [-11.414,0,-5.774],[-11.414,0,1.923],[-11.414,0,5.774]
];

export function sanctuary(f) {
  f.box(0,-6.012,0,23.521,12,19.392,basalt);
  for(const sign of sides){
    for(let i=-11;i<=11;i++){
      f.box(i,-.212,sign*9.62,.983,.469,.42,stone,M);
      f.box(i,-.13,sign*9.826,.979,.071,.059,brass,M);
    }
    for(let i=-9;i<=9;i++){
      f.box(sign*11.71,-.212,i,.42,.469,.973,stone,M);
      f.box(sign*11.917,-.13,i,.059,.071,.979,brass,M);
    }
  }
  f.at(0,0,-10.106,0,b=>wall(b,7,3.396,true));
  f.at(-12.261,0,0,PI/2,b=>wall(b,5,3.851,false));
  for(const [x,y,z] of torches)cresset(f,x,y,z);
  // Side galleries inside the shadowed drop beneath the terrace.
  for(const [x,z,yaw,n] of [[0,9.751,0,7],[11.838,0,PI*.5,6]]) {
    f.at(x,-5.4,z,yaw,b=>{
      b.box(0,4.835,0,n*3.25,.221,.381,granite,M);
      for(let i=0;i<n;i++)b.at((i-(n-1)*.5)*3.253,0,.086,0,q=>{
        vault(q,1.39,2.206,granite,.074,.141,0,shade);
        lowerGallery(q,i);
        q.drum(-1.605,2.37,.024,.244,.327,4.657,stone,M,7);
        q.drum(-1.605,4.496,.024,.44,.305,.372,rim,M,7);
      });
    });
  }
  const rng=dice(811);
  for(let i=0;i<124;i++){
    const north=rng()>.48, x=north?22.1*rng()-11:-11.29+rng()*.908,z=north?-9.382+rng()*.91:18.46*rng()-9.23;
    if(Math.abs(x)<2.011)continue;
    const k=.073+rng()*.197;
    f.orb(x,.031,z,k*1.42,k*.628,k,stone,0,rng(),rng()*PI);
  }
  // Outer belfries lie outside all lines of sight into the walkable rectangle.
  for(const [x,z,angle] of [[-15.084,8.75,.33],[15.514,-8.047,.89]]) f.at(x,-4.86,z,angle,b=>{
    b.box(0,-2.564,0,4.69,11.952,4.539,basalt);
    b.box(0,3.513,0,5.015,.327,4.938,granite,M);
    for(const s of sides)for(const d of sides) b.at(s*1.549,3.608,d*1.204,0,t=>pier(t,6.872,.379));
    b.box(0,10.618,0,4.214,.438,3.975,granite);
    b.drum(0,11.574,0,.0,2.75,1.531,basalt,0,4,0,PI/4);
    // Bronze seams climb the roofs; open finials break the square silhouette.
    for(const d of sides)for(const h of sides){
      b.rod([d*1.95,10.839,h*1.95],[0,12.385,0],.041,brass,M,1,4);
      b.drum(d*1.937,11.036,h*1.937,.0,.177,.779,granite,M,5);
      b.gem(d*1.937,11.414,h*1.937,.114,.227,.113,gold,G);
    }
    b.drum(0,12.344,0,.242,.491,.297,brass,M);
    b.drum(0,12.933,0,.056,.306,1.06,basalt,M,6);
    b.hoop(0,13.431,0,.292,.047,brass,G,0,.16,0,12);
    b.gem(0,13.441,0,.147,.91,.19,0xe1af6b,G);
    b.at(0,7.354,0,0,t=>bell(t),0,0,1.419);
    strand(b,[0,9.659,0],[0,10.427,0],0,5,.059);
    b.at(0,3.726,1.44,0,t=>cresset(t,0,0,0,true));
    b.at(-1.51,9.941,1.647,0,t=>pennant(t,.895,3.68,0x692232));
  });
  strand(f,[-16.193,6.047,7.586],[-12.231,5.43,1.56],1.72,31,.117);
  strand(f,[14.242,5.671,-7.699],[8.831,5.403,-10.577],1.275,27,.109);
}


// Secondary nave glimpsed beyond the playable gallery. Dark buttresses and
// receding lancets tie the undercroft to the towers instead of a floating slab.
export function recess(f) {
  for(const [x,z,angle,n] of [[0,-16.798,0,12],[-17.969,0,PI/2,10],[0,17.52,0,14],[19.33,-1,PI/2,11]]){
    f.at(x,-12.8,z,angle,b=>{
      const far=z<0&&x<1||x<0;
      const h=far?17.729:7.251;
      b.box(0,h/2,-.91,n*3.96,h,1.08,shade);
      // Portrait cameras see past the edge of the first tier. Continue the
      // wall in shadow above and below, with recessed clerestory lights.
      b.box(0,far?h+13:-13,-1.93,n*3.96,26,1.08,0x0b1019);
      for(let i=0;i<n;i++){
        const u=(i-(n-1)/2)*3.96;
        b.at(u,-.52,0,0,t=>{
          t.box(-1.881,h*.518,0,.727,h+.313,.817,basalt);
          t.drum(-1.877,h+.614,0,0,.592,1.44,shade);
          t.box(0,h-.105,0,3.99,.568,.577,basalt);
          if(far)vault(t,1.492,h-2.761,basalt,.196,.181,0,0x17222c);
          t.box(0,h-4.51,.253,.115,4.526,.051,0x597080,M);
          t.box(-1.877,far?h+12.6:-12.6,-1.067,.614,26,.656,0x141a26);
          if(far)for(const side of sides) {
            t.gem(side*.391,h+6.198,-1.073,.363,9.498,.14,0x23394a,L);
            t.gem(side*.391,h+10.095,-1.021,.249,1.977,.147,0x506273,L);
            t.gem(side*.391,h+2.81,-1.009,.161,1.678,.139,0x655248,L);
            t.gem(side*.341,h-2.528,.333,.097,2.75,.056,0x264358,L);
            t.gem(side*.341,h-1.317,.356,.126,.376,.068,0xba7746,L);
          }
        });
      }
    });
  }
}

export function apse(f) {
  // Circular bronze retable framing the free-hanging bell.
  f.at(0,5.02,-2.841,0,b=>{
    for(const [r,width,color,finish] of [
      [4.65,.167,basalt,M],[4.588,.031,brass,M],[4.31,.051,brass,G],
      [4.11,.032,0xf9b753,L],[3.506,.082,0x644032,M],[3.43,.022,0xffc16b,L]
    ])b.hoop(0,0,0,r,width,color,finish,0,0,0,80);
    for(let i=0;i<32;i++) b.at(0,0,0,0,t=>{
      const tall=i%4===0;
      t.gem(0,4.39,.028,tall?.258:.126,tall?1.087:.436,.183,tall?gold:brass,M);
      t.gem(0,4.34,.154,.081,tall?.498:.262,.063,tall?0xffdb88:0xf7a84b,L);
      if(!(i%2)){
        t.rod([0,3.491,0],[-.697,4.029,0],.031,0x684738,M);
        t.rod([0,3.491,0],[.697,4.029,0],.031,0x684738,M);
        t.gem(0,3.649,.132,.107,.462,.071,0xffac50,L);
      }
    },0,i*PI/16);
  });
  // Six broad, bronze-lipped stairs on the approach.
  for(let i=0;i<7;i++){
    const y=-i*.239-.137,w=8.816+i*.577,z=2.221+i*.526;
    f.box(0,y,z,w,.238,3.981,granite);
    f.box(0,y+.027,z+1.997,w,.021,.074,brass,M);
    f.box(0,y,z+2.059,2.798,.216,.049,0x63232b,S);
    for(const d of sides){
      f.box(d*1.336,y,z+2.093,.089,.226,.034,brass,G);
      f.box(d*3.606,y,z+1.993,.054,.199,.075,shade);
    }
  }
  for(const s of sides) {
    f.at(s*5.287,-.768,-1.466,0,b=>{
      pier(b,11.551,.794);
      for(let j=0;j<4;j++)b.drum(0,j*1.641+2.363,0,.763,.793,.121,brass,M);
      b.at(s*.847,9.858,.41,0,t=>pennant(t,1.516,6.415,0x632331));
    });
    f.at(s*7.682,-.359,-2.826,0,b=>{
      lancet(b,2.71,false);
      b.at(0,5.33,0,0,t=>lancet(t,2.71,false));
    });
    f.at(s*8.743,-1.085,.218,0,t=>pier(t,14,.976));
    f.at(s*3.72,.004,1.879,0,b=>{
      b.box(0,.079,0,.989,.146,.957,basalt,M);
      b.box(0,.224,0,.822,.172,.806,stone,M);
      cresset(b,0,.275,0,true);
    });
    // The high chains carry the bell; the low swags hang behind the pilgrim.
    strand(f,[.321+s*.206,8.728,0],[s*3.81,12.749,-1.02],.56,21,.121);
    strand(f,[s*4.897,8.722,-1.11],[s*1.362,10.807,-.977],1.324,21,.106);
    strand(f,[s*5.245,6.57,-1.519],[s*2.628,1.029,-.942],1.271,24,.119);
    strand(f,[s*5.149,3.107,-.941],[s*1.443,.341,-.521],.712,20,.116);
    f.box(s*1.443,.088,-.521,.386,.545,.397,basalt);
    f.hoop(s*1.443,.394,-.521,.161,.037,brass,M);
    for(let j=0;j<8;j++)f.at(s*(3.047+j*.204),-.03,2.819+Math.sin(j*.99)*.272,0,b=>{
      const h=.188+(j*7%11)*.051;
      b.drum(0,h*.5,0,.051,.061,h,0xc19a71,0,7);
      b.gem(0,h+.08,0,.066,.188,.089,0xffc25b,L);
    });
  }
}


// In the last room there is no way out. The north portcullis is eclipsed by
// a many-rayed iron sun. This is a shallow relief; even the tip nearest the
// camera stays north of the playable floor (-9). It shares the chapel batch.
function blackSun(f) {
  f.at(0,3.48,-9.32,0,b=>{
    const dark=0x171422, ember=0xff8c32;
    const radial=(r,a,z)=>[Math.sin(a)*r,Math.cos(a)*r,z];
    for(let i=0;i<48;i++){
      const a=i*TAU/48, da=TAU/48, major=i%4===0;
      b.face([0,0,.004],radial(1.84,a,.004),radial(1.84,a+da,.004),i%2?dark:0x221823);
      // Alternating tall gilded spires and short hot slivers outlined in dark iron.
      const tip=major?3.24:i%2?2.28:2.71;
      b.face(radial(1.65,a-da*.72,0),radial(tip,a,.062),radial(1.65,a+da*.72,0),0x38222b,M);
      b.face(radial(1.74,a-da*.47,.068),radial(tip-.11,a,.072),radial(1.74,a,.082),gold,G);
      b.face(radial(1.74,a,.082),radial(tip-.11,a,.072),radial(1.74,a+da*.47,.068),brass,M);
      if(major) b.face(radial(1.98,a-da*.151,.096),radial(tip-.34,a,.097),radial(1.98,a+da*.151,.096),0xffda74,L);
      // A broken rim of light hugs the black disk; the centre is left quiet.
      b.face(radial(1.54,a,.069),radial(1.74,a+da*.5,.073),radial(1.54,a+da,.069),i%4?ember:0xffe692,L);
      if(i%2===0)b.face(radial(1.44,a-.069,.033),radial(i%4?.98:.67,a,.035),radial(1.44,a+.069,.033),0x623423,M);
    }
    for(const [r,t,c,m] of [[2.21,.045,brass,M],[2.13,.013,ember,L],[1.82,.063,0x8e5633,G],
        [1.59,.068,ember,L],[1.534,.027,0xffeca7,L],[1.42,.042,0xbe7840,G],[1.364,.014,0xffc867,L]]){
      b.hoop(0,0,.105,r,t,c,m,0,0,0,48);
    }
    // The four-point thorn continues the pilgrim's seal from the pavement.
    for(const d of sides)for(const h of sides) {
      b.rod([0,h*1.28,.105],[d*.647,0,.105],.037,brass,G,.93,5);
      b.rod([0,h*.887,.119],[d*.523,0,.119],.024,0xffbb51,L,1,4);
    }
    b.gem(0,0,.149,.557,2.48,.18,0x45212a,G);
    b.gem(0,0,.207,.253,2.398,.097,0xffdb70,L);
    b.gem(0,0,.192,2.204,.124,.078,0xff9d30,L);
    b.gem(0,0,.258,.124,.822,.033,0xfffbde,L);
    for(const d of sides) {
      // Fanned pipes of the ruined organ project a serrated outer silhouette.
      for(let j=0;j<5;j++){
        const x=d*(1.77+j*.192),length=2.97-j*.447;
        b.box(x,1.091+length*.5,-.411,.175,length,.189,0x2a2330,M);
        b.box(x,1.072+length,-.411,.228,.115,.262,brass,G);
        b.gem(x,1.361+length,-.411,.197,.621,.19,gold,M);
      }
    }
  });
}

// The coloured glass and reliefs change with the room, never with collision.
export function chapel(f,room) {
  if(room===3)blackSun(f);
  function shrine(b) {
    if(room===1) {
      // Bone reliquaries set into the lower light of the windows.
      b.box(0,1.345,0,2.371,1.768,.132,shade);
      for(let j=0;j<3;j++){
        const y=.571+j*.597;
        b.box(0,y,.173,2.457,.098,.423,stone,M);
        b.box(0,y,.398,2.407,.023,.034,brass,M);
        if(j===2)break;
        for(let i=-2;i<=2;i++) b.at(i*.442,y+.293,.173,i*.08,t=>{
          t.orb(0,.041,0,.338,.316,.321,0xb9ae8e);
          t.box(0,-.084,.07,.213,.119,.133,0xb8a783);
          for(const d of sides)t.gem(d*.067,.039,.139,.118,.131,.074,shade);
          t.gem(0,-.041,.151,.041,.083,.029,basalt);
        });
      }
      b.hoop(0,2.002,.193,.341,.032,gold,G,0,0,0,16);
      b.gem(0,2.109,.211,.162,.563,.113,0x87e9c5,L);
    }else if(room===2) {
      // Tuned pairs of bells and nested planetary dials.
      b.hoop(0,2.739,.035,1.022,.051,brass,G,0,0,0,24);
      b.hoop(0,2.739,.035,.912,.021,0xd6acff,L,0,0,0,24);
      for(const d of sides){
        const y=d>0?1.8:1.332, scale=d>0?.561:.437;
        b.rod([.477*d,y+scale*1.64,0],[.477*d,3.693,0],.031,brass,G);
        b.at(.477*d,y,.047,0,t=>bell(t),0,d*.156,scale);
      }
      for(let j=0;j<8;j++)b.at(0,2.739,.076,0,t=>t.gem(0,1.004,0,.133,.281,.097,gold,G),0,j*PI/4);
    }else {
      // Obsidian fan crowned with a sunburst and a red silk drop.
      b.at(0,4.572,-.179,0,t=>pennant(t,1.626,3.972,0x6a1c28));
      b.hoop(0,2.698,.244,.738,.058,gold,G,0,0,0,24);
      for(let j=0;j<12;j++)b.at(0,2.698,.258,0,t=>{
        t.gem(0,.776,0,.179,j%2?.641:1.147,.128,brass,M);
        t.gem(0,.967,.068,.071,j%2?.281:.497,.031,0xff9e35,L);
      },0,j*PI/6);
      b.at(0,2.312,.158,0,t=>bell(t),0,0,.479);
    }
  }
  for(const d of sides){
    for(const i of [1,3])f.at(3.396*d*i,0,-9.705,0,shrine);
    for(const i of [1,2])f.at(-11.864,0,3.851*d*i,PI/2,shrine);
  }
}

export function portcullis(f) {
  for(let i=-3;i<=3;i++) {
    f.box(i*.286,1.417,-9.771,.057,2.811,.088,brass,M);
    f.gem(i*.286,.127,-9.776,.132,.287,.193,gold,M);
  }
  for(const y of [.682,1.898,2.784])f.box(0,y,-9.758,2.096,.077,.117,iron,M);
  f.gem(0,1.322,-9.659,.718,1.375,.167,brass,G);
  f.gem(0,1.322,-9.573,.476,1.054,.085,iron,M);
  f.gem(0,1.322,-9.517,.115,.661,.057,0xffb469,L);
}
