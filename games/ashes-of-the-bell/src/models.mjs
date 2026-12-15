import * as T from 'three';
import { createForwardRoll } from './visual-roll.mjs';
import { createSwordDance } from './visual-sword.mjs';
import {Armorer, armorFinish} from './visual-armor.mjs';
import {TAU, PI, clamp, METAL as M, GILT as G, LIGHT as L, SILK as S} from './visual-forge.mjs';

const gold=0xf4bb60, brass=0xb77a38, bronze=0x81502e, slate=0x2b313f, iron=0x596275;
const silk=0x126979, night=0x13293b, white=0xfff3d6, scarlet=0xbe3027, fire=0xff7136, voidInk=0x170f21;
const sides=[-1,1];

// The same silhouette recurs on sanctuary bells, the Bellkeeper and the title.
export function bell(f, detail=false, radial=18) {
  const n=detail?64:radial;
  f.profile([
    [.18,.02,0x32130d],[.00,.86,0xdda44e,G],[.00,.99,brass,G],
    [.035,1.02,0x5d3524,M],[.074,1.01,0xdc9a42,G],[.096,1.01,0x986537,M],
    [.145,.96,0x67412c,M],[.2,.9,0xb68b52,M],[.22,.907,0x463329,M],
    [.29,.847,0x845c34,M],[.315,.842,0x33292a,M],[.39,.78,0xb18143,G],
    [.41,.786,0x6d553c,M],[.48,.74,0x63513b,M],[.68,.68,0x405053,M],
    [.98,.62,0x4a4a3d,M],[1.13,.6,0xae783a,M],[1.155,.606,0x302624,M],
    [1.22,.595,brass,G],[1.24,.608,0x46332c,M],[1.31,.58,0x6d4a2b,M],
    [1.39,.515,0xc08945,M],[1.43,.44,0x523828,M],[1.465,.3,brass,G],
    [1.5,.25,0x3a2020,M],[1.515,.01]
  ],n);
  f.rod([0,.7,0],[0,-.18,0],.072,0x4c2b1d,M);
  f.orb(0,-.165,0,.3,.34,.3,brass,G);
  f.hoop(0,1.59,0,.146,.049,brass,M,0,0,0,16);
  for(let i=0;i<(detail?12:6);i++) f.at(0,0,0,i*TAU/(detail?12:6),b=>{
    b.rod([0,.414,.778],[0,1.13,.591],.017,brass,M);
    b.gem(0,.742,.675,.11,.32,.041,gold,M,-.19);
    b.gem(0,.74,.697,.052,.16,.023,detail?fire:0xff5129,L,-.19);
    if(!detail) return;
    for(const d of sides) {
      b.rod([d*.023,1.07,.61],[d*.14,.952,.615],.013,0xb49154,G);
      b.rod([d*.14,.952,.615],[d*.15,.575,.675],.012,0x9e6e40,M);
      b.rod([d*.15,.575,.675],[d*.02,.477,.745],.014,0x9e773f,M);
      b.rod([0,.98,.635],[d*.092,.775,.661],.01,0x906842,M);
      b.rod([0,.522,.74],[d*.092,.775,.661],.011,0xa87842,M);
      b.gem(d*.098,.737,.666,.027,.106,.031,0xff9c3f,L,-.16);
    }
    b.orb(0,1.33,.571,.064,.061,.059,gold,M);
    for(const y of [.25,1.18]) {
      const r=y<1?.877:.607;
      for(let j=-2;j<=2;j++) b.at(0,0,0,j*.102,k=>{
        k.gem(0,y,r,.037,.06,.027,brass,G);
      });
    }
  });
  if(detail) {
    for(const [y,r] of [[.045,1.019],[.193,.913],[.384,.791],[1.151,.612],[1.24,.613]])
      f.hoop(0,y,0,r,.006,0xffba55,L,PI/2,0,0,n);
    for(let i=0;i<8;i++) f.at(0,0,0,i*PI/4,b=>{
      b.rod([0,1.317,.59],[0,1.488,.286],.022,brass,G);
      b.rod([0,1.48,.286],[0,1.655,.15],.042,0x956139,G);
    });
  }
}

function cloak(f,color,trim,length,width,tail) {
  // Cloth, not a grid of capped cylinders. Side seams wrap over the back,
  // and the embroidered hem follows each tear in the silhouette.
  const rows=[0,.14,.42,.68,.88,.932,1], count=16;
  function point(i,k){
    const u=i/count*2-1;
    const tear=1-(.08+.17*Math.abs(Math.sin(5*i)))*k*k*k;
    return [width*u*(.52+.48*k),-length*k*tear,
      -.125-tail*k+.12*u*u+(.036+.048*k)*Math.cos(i*2.17)];
  }
  for(let i=0;i<count;i++)for(let j=0;j<rows.length-1;j++){
    const a=rows[j],b=rows[j+1],c=i===0||i===count-1||j===4;
    f.quad(point(i,a),point(i+1,a),point(i+1,b),point(i,b),c?trim:color,c?G:S);
  }
  const p=(x,y)=>[width*x,-length*y,-.205-tail*y];
  for(const d of sides)for(const [x,y,u,v] of [[0,.18,.27,.36],[.27,.36,0,.66]]){
    f.quad(p(x*d,y),p(u*d,v),p((u+.043)*d,v),p((x+.043)*d,y),trim,G);
  }
  f.gem(0,-length*.381,-.218-tail*.38,.106,.264,.047,trim,G,.4);
}

function armoredLeg(f,d,plate,accent) {
  // A continuous knee, greave and arched sabaton instead of a block foot.
  const q=d*.061;
  f.shell([
    [-.758,.096,.155,0x24212a,0,.082,.001,q],
    [-.727,.122,.191,0x485061,M,.085,.002,q],
    [-.655,.116,.177,plate,M,.081,.002,q],
    [-.595,.096,.098,accent,G,.008,.008,q],
    [-.566,.099,.106,plate,M,.009,.008,q],
    [-.393,.122,.117,0x343345,M,.059,.014,q],
    [-.369,.125,.134,accent,G,.071,.014,q],
    [-.321,.114,.115,0x393744,0,.073,.003,q],
    [.014,.126,.118,0,0,0,0,0]
  ],8,0x231a1b);
  f.gem(q,-.346,.19,.152,.188,.068,plate,M);
  f.gem(q,-.34,.215,.049,.092,.023,accent,G);
}

// Ridged, hand-cut plates. The edge, inset and spine are baked into the
// existing arm/body batches, so fine trim does not add materials or draw calls.
function plate(f,base,left,tip,right,ridge,bright,shade,edge=gold) {
  f.face(base,left,ridge,shade,M); f.face(left,tip,ridge,bright,M);
  f.face(tip,right,ridge,shade,M); f.face(right,base,ridge,edge,G);
}

// A woven border follows the folds rather than floating on a flat decal.
// The gathered train has a split hem; the crest stays attached as it pitches.
function vestment(f,keeper) {
  const width=keeper?1.087:.526, length=keeper?1.445:1.043, tail=keeper?.823:.516;
  const tabs=keeper?[.88,1,.8,.9,.67,.84,.96,.86,.92]:[.92,1,.91,.96,.8,.78,.72,.68,.66];
  const hues=keeper?[0x43152c,0x941c31,0x611b2b,0x9a2b30]:[0x0c3551,0x166780,0x144565,0x247788];
  const weave=[0,.18,.245,.398,.56,.724,.835,.94,1];
  function at(i,k){
    const j=Math.abs(i), u=Math.sign(i)*weave[j];
    const split=1-(1-tabs[j])*k*k*k;
    return [width*(u*(.53+.48*k)+(keeper?0:.075*k*k)),
      -length*k*split,-.129-tail*k+.116*u*u+.047*(j%2)*(.52+k)];
  }
  const rows=[0,.174,.414,.679,.88,.907,.964,1];
  for(const d of sides)for(let i=0;i<8;i++)for(let j=0;j<rows.length-1;j++){
    const a=i*d,b=(i+1)*d, k=rows[j], l=rows[j+1];
    const braid=i===7||j===6||i===1&&j>=2;
    const dye=braid?gold:j===4?brass:j===5?night:hues[[0,2,1,2,1,3,0,0][i]];
    f.quad(at(a,k),at(b,k),at(b,l),at(a,l),dye,braid||j===4?G:S);
  }
  // Central sigil: two broken ribs supporting a suspended, faceted drop.
  const p=(x,y)=>[width*(x+(keeper?0:.075*y*y)),-length*y,-.153-tail*y];
  for(const d of sides){
    for(const [x,y,r,s] of [[0,.076,.338,.319],[.338,.319,.085,.576],[.085,.576,0,.765]]){
      f.quad(p(d*x,y),p(d*r,s),p(d*(r+.052),s),p(d*(x+.052),y),gold,G);
    }
    f.face(p(.07*d,.52),p(.195*d,.33),p(.082*d,.39),keeper?scarlet:0x7ce9ec,S);
    f.face(p(.36*d,.235),p(.49*d,.087),p(.425*d,.257),brass,G);
  }
  plate(f,p(0,.15),p(-.124,.332),p(0,.538),p(.124,.332),
    [0,-length*.324,-.22-tail*.324],keeper?0xff9959:0xbdffff,keeper?scarlet:0x37b7ce);
}

// The visor is open only at the front. A solid fluted nape matters because
// the title and the regular north-facing gameplay view show the pilgrim's back.
function sallet(f){
  const bands=[
    [.408,.154,.189],[.548,.207,.244],[.566,.214,.262],
    [.644,.234,.276],[.672,.241,.277],[.785,.216,.213],
    [.868,.142,.143],[.903,.037,.051]
  ];
  function point(i,j){
    const [y,w,z]=bands[j],a=i*PI/8,front=Math.max(0,Math.cos(a));
    const brow=j>=1&&j<=4?.068*(1-front):0;
    return [Math.sin(a)*w,y+brow,.019+Math.cos(a)*z];
  }
  for(let i=-8;i<8;i++)for(let j=0;j<bands.length-1;j++){
    const front=i>=-3&&i<3;
    const c=[0x637894,brass,front?0x081222:0x798da2,gold,0x9bb0c5,0xc0d0dc,0x94aebd][j];
    f.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),c,j===3?G:M);
  }
  for(const d of sides){
    f.quad([d*.023,.597,.293],[d*.185,.647,.221],[d*.149,.621,.256],[d*.045,.579,.287],0x8bfcff,L);
    // Swept ear fins, less than a shoulder wide even from behind.
    for(const i of [0,1]){
      const x=.219+i*.021,y=.622+i*.064;
      plate(f,[d*x,y,.072],[d*(x+.026),y+.065,.082],
        [d*(.334+i*.029),.772+i*.126,-.246+i*.03],
        [d*(x+.02),y+.012,-.125],[d*(x+.055),y+.061,-.047],
        i?white:0xb6d1de,i?0xa5b9c4:0x77959e);
    }
    f.gem(d*.241,.667,.016,.081,.132,.123,brass,G);
    f.gem(d*.273,.675,.015,.035,.073,.067,0x30c5d8,M);
    // The brass comb follows the convex shell, not the chord under it.
    const lip=[[.91,.039,.012],[.877,.172,.022],[.789,.249,.031],[.672,.317,.041],[.544,.31,.005]];
    for(let i=1;i<lip.length;i++){
      const [y,z,r]=lip[i-1],[t,w,h]=lip[i];
      f.quad([0,y,z],[r*d,y,z-.02],[h*d,t,w-.02],[0,t,w],d<0?gold:brass,G);
    }
    f.face([0,.887,-.12],[d*.061,.768,-.227],[0,.524,-.244],brass,G);
  }
  f.gem(0,.72,.308,.064,.104,.069,0x3ac6d0,M,-.4);
  f.drum(0,.889,-.024,.072,.102,.076,brass,G,6,0,0,0,1.27);
  // A curling, asymmetric two-tone plume. Preserve the tuck clearance.
  const sweep=[[0,.918,-.024,.042,.052],[.018,.98,-.103,.071,.051],
    [.027,.985,-.206,.086,.044],[-.017,.94,-.312,.078,.047],
    [-.092,.834,-.42,.057,.043],[-.161,.776,-.506,.034,.028],[-.238,.766,-.555,0,0]];
  for(let j=1;j<sweep.length;j++){
    const [x,y,z,w,h]=sweep[j-1],[u,v,t,b,a]=sweep[j];
    for(const d of sides){
      for(const side of [1,-1.5]){
        const dye=side>0?(d===1?0x42cbcf:0x93f3eb):(d===1?0x16768d:0x249bab);
        if(b===0)f.face([x+d*w,y,z],[u,v,t],[x,y+side*h,z],dye,S);
        else f.quad([x+d*w,y,z],[u+d*b,v,t],[u,v+side*a,t],[x,y+side*h,z],dye,S);
      }
    }
  }
}

function pauldron(f,d,keeper){
  // Higher under the shield; the opposite shoulder leaves room for the swing.
  const bright=keeper?0xc44b3b:white, dark=keeper?0x641d30:0x839eac;
  const back=keeper?.385:.228, width=keeper?.48:d<0?.227:.21;
  for(let j=0;j<(keeper?3:2);j++){
    const z=back*(.64-j*.49),y=(keeper?.232:.098)-j*.032;
    const reach=(keeper?.104:.042)*j;
    const foot=[0,y-.04,z],left=[width*d*.48,y+.04,z+.088];
    const tip=[d*(width+reach),y+(keeper?.15:.032)+j*.029,z-.17];
    const right=[d*width*.68,y-.125,z-.08];
    plate(f,foot,left,tip,right,[width*d*.7,y+.065,z-.026],
      j===1?gold:bright,j===1?bronze:dark);
    f.face(foot,right,tip,dark,M);
    f.face(foot,left,tip,brass,G);
  }
  const size=keeper?.13:.079;
  f.gem(d*width*.39,.036,back*.91,size,size*1.95,size,gold,G);
  f.gem(d*width*.39,.042,back*.91+size*.32,size*.6,size*1.14,size*.6,keeper?fire:0x80f9ff,L);
}

function player(f, part, d){
  if(part==='body'){
    f.shell([
      [-.186,.294,.209,night,S,0,.029],
      [-.008,.229,.166,0x3d2925,0],
      [.022,.243,.19,brass,G],
      [.056,.242,.184,0x344052,M],
      [.09,.236,.185,0xa7b9c9,M,.008],
      [.242,.292,.226,0x8b98ad,M,.028],
      [.347,.294,.187,0x6c7a86,M,.011],
      [.418,.189,.157]
    ],10);
    f.gem(0,.214,.248,.258,.306,.066,0x788ea3,M,-.16);
    f.gem(0,.19,.289,.064,.144,.044,gold,G);
    // Split tabard continues the cloak colours below the breastplate.
    f.gem(0,-.114,.255,.245,.451,.082,0x15637e,S,.24);
    f.gem(0,-.101,.3,.096,.337,.044,gold,G,.24);
    f.gem(0,.031,.285,.131,.109,.097,brass,G);
    f.gem(0,.037,.327,.055,.084,.038,0x5debec,L);
    for(const s of sides) {
      f.quad([0,.13,.283],[.257*s,.316,.161],[.266*s,.284,.169],[0,.096,.27],brass,G);
      f.gem(.235*s,-.068,.123,.154,.395,.178,white,M,0,-s*.4,s*.31);
    }
    // Scarf and winged sallet.
    f.shell([[.341,.253,.191,0x0d394c,S,.027,.018],
      [.375,.266,.221,0x17657a,S,.008,.012],[.415,.248,.199,0x0a495e,S,.023,.012],
      [.482,.184,.173]],9);
    f.at(0,.117,0,0,sallet,0,0,.792);
  } else if(part==='mantle') vestment(f,false);
  else if(part==='foot')armoredLeg(f,d,0x9aabbf,brass);
  else {
    // Nested rolled rim on a domed shoulder; close the shell under the crest.
    f.shell([[-.322,.093,.087,night,0,.058,0,d*.066],
      [-.128,.112,.109,0x554131,M,.015,0,d*.053],
      [-.121,.171,.178,brass,G,.01,.01,d*.043],
      [-.088,.181,.192,0x37475f,M,.009,.02,d*.041],
      [-.036,.173,.183,0xa9bbc9,M,0,.009,d*.038],
      [.083,.131,.151,0xa6b8c6,M,-.012,.005,d*.04],
      [.136,0,0,0,0,-.015,0,d*.019]],9);
    pauldron(f,d,false);
    f.rod([d*.056,-.266,.058],[d*.092,-.425,.266],.113,0x9fb3c5,M,.8,7);
    f.rod([d*.086,-.394,.216],[d*.095,-.425,.261],.101,brass,G,1,6);
    f.orb(d*.1,-.43,.272,.184,.184,.208,0x6d6256,M);
    if(d===1)f.at(.1,-.436,.252,.34,b=>{
      b.drum(0,0,0,.046,.046,.486,bronze,M,6);
      b.gem(0,-.212,0,.111,.173,.114,gold,G);
      b.box(0,.193,0,.424,.044,.072,brass,G);
      b.gem(0,.233,0,.166,.188,.113,gold,G);
      // Tempered blade: a cool fuller catches the skylight inside gold edges.
      for(const s of sides)for(const side of sides){
        b.quad([0,.281,side*.042],[s*.083,.306,0],[s*.057,1.204,0],[0,1.146,side*.032],
          s*side>0?0xe5e1bc:0x7892ad,M);
        b.face([0,1.146,side*.032],[s*.057,1.204,0],[0,1.53,0],s*side>0?0xe5e1bc:0x7892ad,M);
        if(side===1)b.quad([s*.081,.308,0],[s*.093,.308,0],[s*.061,1.201,0],[s*.056,1.201,0],0xffe292,L);
      }
      b.gem(0,.212,.07,.076,.124,.052,0x54f5fc,L);
    },1.07,-.16);
    else f.at(-.121,-.285,.327,-.33,b=>{
      const outline=[[0,.34],[.233,.174],[.217,-.067],[0,-.348],[-.217,-.067],[-.233,.174]];
      for(let i=0;i<outline.length;i++){
        const [x,y]=outline[i], [u,v]=outline[(i+1)%outline.length];
        b.quad([x,y,-.04],[u,v,-.04],[u,v,.04],[x,y,.04],bronze,M);
        b.quad([x,y,.04],[u,v,.04],[u*.82,v*.82,.065],[x*.82,y*.82,.065],gold,G);
        b.face([x*.82,y*.82,.065],[u*.82,v*.82,.065],[0,.024,.113],i<3?0x153b53:0x225369,M);
        b.face([x,y,-.04],[u,v,-.04],[0,0,-.068],night,M);
      }
      b.gem(0,0,.103,.096,.445,.075,white,M);
      b.gem(0,.052,.118,.342,.101,.044,gold,G);
      b.gem(0,.052,.145,.085,.138,.053,0x67edf0,L);
    },-.27,.07);
  }
}

function wretch(f,part,d){
  if(part==='body'){
    f.orb(0,.112,-.048,.533,.673,.45,0x453743,M,.24);
    f.shell([[.184,.301,.218,0x6c1a29,S,.011,.02],
      [.246,.335,.235,scarlet,S,.01,.025],[.348,.289,.205,0x852637,S,0,.026],
      [.426,.167,.145]],10);
    // Each side of the skull narrows into the teeth. The horns bend back,
    // leaving the open eye sockets legible even at encounter distance.
    f.shell([[.216,.077,.067,0x786459,0,.27],
      [.293,.109,.079,0x997b69,0,.263],[.339,.118,.106,0xc19d78,0,.234],
      [.397,.172,.127,0xd7bf98,0,.218],[.499,.196,.168,0xd5b995,0,.167],
      [.594,.167,.134,0xe1cda7,0,.134],[.641,.094,.067,0xc6a077,0,.102],
      [.662,0,0,0,0,.087]],10);
    f.gem(0,.352,.344,.076,.12,.064,0x271923,0,.24);
    for(const s of sides){
      f.shell([[.485,.067,.072,0x775040,0,.105,0,s*.137],
        [.56,.078,.091,0xae7a55,M,.102,0,s*.161],
        [.594,.072,.081,0xc59d79,0,.098,0,s*.173],
        [.708,.052,.058,0xf2d7ad,0,.057,0,s*.224],
        [.792,.024,.028,0xfce9c3,0,-.04,0,s*.247],
        [.845,0,0,0,0,-.123,0,s*.226]],7);
      f.gem(.087*s,.439,.335,.172,.138,.082,voidInk,0,0,s*.15,s*.36);
      f.gem(.084*s,.436,.375,.103,.052,.032,0xff5420,L,0,s*.15,s*.37);
      f.quad([s*.014,.451,.381],[s*.179,.542,.295],[s*.163,.566,.274],[s*.01,.51,.365],0xdac09c,M);
      for(let q=0;q<3;q++)f.rod([s*(.023+q*.029),.323,.351-q*.004],
        [s*(.02+q*.033),.28-(q===2?.046:q===0?.012:0),.373],.019,white,0,q===2?0:.69,4);
      for(let j=0;j<3;j++){
        const y=.167-j*.084;
        plate(f,[.202*s,y,.059],[.147*s,y+.012,.182],[.019*s,y-.102,.207],
          [.132*s,y-.093,.184],[.128*s,y-.036,.22],0xb0977d,0x695154,0x998169);
      }
    }
  }else if(part==='mantle')cloak(f,0x8d2427,0x56212b,.619,.39,.454);
  else if(part==='foot'){
    f.rod([0,0,0],[d*.072,-.219,.158],.087,0x816257,0,.88);
    f.rod([d*.072,-.219,.158],[d*.115,-.457,-.01],.096,0x473a40,M,.68);
    f.shell([[-.545,.084,.129,0x32202a,0,.08,0,d*.115],
      [-.503,.096,.147,0x573f3f,M,.082,0,d*.115],[-.438,.068,.086,0x8c614c,0,.018,0,d*.104],
      [-.389,.056,.067,0,0,.014,0,d*.093]],6,0x221920);
  }else{
    f.rod([0,0,0],[d*.154,-.223,-.013],.086,0x806557,M,.82,5);
    f.orb(0,.009,0,.275,.26,.241,0x783236,M);
    f.rod([d*.137,-.206,0],[d*.055,-.456,.353],.107,0x554351,M,.69);
    f.rod([d*.068,-.402,.282],[d*.061,-.425,.321],.092,brass,M,.94,5);
    f.orb(d*.053,-.452,.351,.188,.156,.196,0x755e57,0);
    for(let j=-1;j<=1;j++){
      const joint=[d*.05+j*.076,-.435,.507];
      f.rod([d*.05+j*.054,-.438,.34],joint,.035,0xb48565,M,.79,4);
      f.rod(joint,[d*.038+j*.078,-.535,.648],.028,0xf6d7b7,M,0,4);
    }
  }
}

function brute(f,part,d){
  if(part==='body'){
    f.drum(0,.154,0,.511,.33,.604,0x473945,M,8,0,0,0,.8);
    for(let j=0;j<4;j++)f.drum(0,.15-j*.11,0,.415-j*.021,.445-j*.021,.086,j===3?brass:0x695659,M,8,0,0,0,.91);
    f.shell([[.28,.228,.211,0x4a3541,M,.144],
      [.413,.256,.267,0x614750,M,.145],[.452,.27,.287,0x1f1720,0,.132],
      [.544,.271,.283,brass,G,.125],[.57,.298,.299,0x4a4451,M,.124],
      [.657,.28,.259,0x624e52,M,.101],[.766,.182,.164,iron,M,.074],
      [.799,0,0,0,0,.067]],14);
    for(const s of sides){
      f.quad([s*.019,.493,.433],[s*.192,.535,.357],[s*.173,.48,.375],[s*.031,.469,.434],fire,L);
      f.quad([s*.063,.523,.427],[s*.017,.645,.386],[s*.035,.63,.412],[s*.028,.317,.39],brass,G);
    }
    for(const s of sides){
      f.rod([s*.15,.388,.286],[s*.38,.718,.052],.08,brass,G,.7);
      f.rod([s*.34,.685,.062],[s*.343,.919,-.09],.06,0xf7cd81,M,0);
      f.rod([s*.425,.36,.178],[0,.061,.402],.051,brass,M);
    }
    f.gem(0,.126,.397,.217,.31,.088,fire,L);
    f.gem(0,-.371,.271,.499,.613,.142,scarlet,S,.21);
  }else if(part==='mantle')cloak(f,0x801d25,bronze,.921,.688,.46);
  else if(part==='foot')armoredLeg(f,d,0x5c4c58,brass);
  else{
    f.shell([[-.24,.231,.218,0x522c33,M],
      [-.045,.314,.292,0x8b3a42,M],[.105,.275,.266,0xa3483e,M],
      [.207,.15,.156,0x944f3e,M],[.224,0,0]],11);
    f.drum(0,-.114,0,.309,.313,.077,brass,G);
    for(let j=-1;j<=1;j++)f.rod([j*.081,.078,j*.104],[d*.202,.373,j*.239],.082,brass,M,0);
    f.rod([.037*d,-.113,0],[.123*d,-.55,.23],.195,0x483a42,M);
    f.drum(.126*d,-.475,.211,.211,.221,.248,iron,M,8,-.4);
    f.orb(.132*d,-.63,.304,.441,.405,.442,0x302432,M);
    if(d===1)f.at(.13,-.678,.325,.13,b=>{
      b.drum(0,.18,0,.044,.056,1.344,bronze,M);
      b.at(0,.899,0,0,t=>bell(t,false,14),PI,0,.399);
    },.926,-.26);
    else f.at(-.142,-.396,.509,-.271,b=>{
      b.at(0,0,0,0,k=>k.shell([
        [-.073,.404,.404,bronze,M],[.012,.449,.449,brass,G],[.064,.434,.434,0xc99248,M],
        [.083,.38,.38,0x49404d,M],[.135,.28,.28,0x373341,M],[.16,0,0]
      ],16,0x392d38),PI/2);
      b.gem(0,0,.175,.36,.69,.104,brass,G);
      b.gem(0,0,.213,.24,.518,.123,0x8c222f,M);
      for(let j=0;j<12;j++)b.gem(Math.cos(j*PI/6)*.391,Math.sin(j*PI/6)*.391,.081,.055,.055,.041,gold,G);
    });
  }
}

function seerHalo(f) {
  const r=.462, color=0xe29cff;
  for(const k of [1,.862]) f.hoop(0,0,0,r*k,r*.024,0x9a6488,G,0,0,0,32);
  for(let i=0;i<16;i++)f.at(0,0,0,0,b=>{
    b.gem(0,r*1.027,0,r*.104,r*(i%2?.24:.521),.057,color,i%2?G:L);
  },0,i*PI/8);
}

function seer(f,part,d) {
  if(part==='body'){
    f.shell([[-.714,.316,.293,0x371734,S],[-.435,.341,.323,0x512449,S],[-.091,.22,.216,brass,G],[-.041,.227,.235,0x622561,S],[.257,.214,.221]],10);
    // Stitched opening and recessed, self-lit face, all in one batch.
    f.at(0,.333,0,0,b=>b.shell([
      [-.317,.012,.022,0x402045,S,.156],
      [-.232,.216,.266,0x542855,S,.113],[-.124,.267,.359,0x602763,S,.081],
      [.199,.276,.303,0x844187,S,0],[.295,.214,.246,0xa0775c,G,-.035],
      [.319,.195,.229,0x211528,S,-.041],[.216,.146,.185,0x100d1b,0,-.044],
      [.172,0,0,0,0,-.044]],12),PI/2);
    f.gem(0,.375,.279,.138,.271,.076,0xb140b8,M);
    f.gem(0,.375,.311,.073,.188,.051,0xffb7ff,L);
    for(const s of sides){
      f.rod([.222*s,.42,.142],[0,-.121,.302],.027,brass,G);
      f.rod([.032*s,-.116,.294],[.238*s,-.529,.234],.025,0xd6a071,M);
      f.rod([.179*s,.449,0],[.296*s,.647,.06],.047,0xb2795e,M,.66);
      f.rod([.296*s,.647,.06],[.32*s,.892,0],.032,0xf7d79c,M,0);
    }
    for(let j=0;j<7;j++)f.at(0,0,0,j*TAU/7,b=>b.gem(0,-.429,.284,.231,.716+(j%3)*.132,.142,0x633168,S,-.231));
  } else if(part==='mantle')cloak(f,0x562458,0xa26798,.92,.523,.44);
  else if(part==='halo')seerHalo(f);
  else{
    f.rod([0,0,0],[.201*d,-.22,.175],.129,0x5c305f,S,1.34);
    f.rod([.192*d,-.221,.162],[.235*d,-.127,.33],.061,0xddc594,M);
    f.gem(.248*d,.05,.353,.147,.278,.147,0xff8fed,L);
    f.hoop(.243*d,.041,.349,.182,.012,0xd29f76,M,.314,0,0,8);
  }
}

// Three states of the reliquary: a closed bronze dial, broken fiery arches,
// then an open ivory sunburst. Negative space keeps the scene readable.
function reliquary(f,stage){
  const n=12, span=PI/n, reach=[0,1.17,1.34,1.505][stage];
  const enamel=stage===1?brass:stage===2?0xff6132:0xffd381;
  const arch=(angle,r,z=0)=>[Math.sin(angle)*r,Math.cos(angle)*r,z];
  for(let i=0;i<n;i++)f.at(0,0,0,0,b=>{
    const gap=stage===1?0:stage===2?.036:.084, edge=span-gap;
    for(const d of sides){
      const a=d*edge;
      b.quad(arch(0,.96),arch(a,.96),arch(a,1.021),arch(0,1.021),brass,G);
      b.quad(arch(0,1.021),arch(a,1.021),arch(a,1.005,.061),arch(0,1.005,.061),gold,G);
      b.quad(arch(0,.972,.063),arch(a,.972,.063),arch(a,1.005,.061),arch(0,1.005,.061),enamel,stage===1?M:L);
      b.quad(arch(0,.828,.01),arch(a,.935),arch(a,.902),arch(0,.782,.01),stage===3?fire:gold,stage===3?L:G);
      if(stage>1){
        const rib=[d*(stage===2?.126:.174),reach-.083,-.088];
        b.face([d*.028,.974,0],rib,[d*.127,1.032,0],stage===2?scarlet:0xd38839,M);
        b.face([d*.028,.974,0],rib,[d*.076,1.084,.051],enamel,L);
      }
    }
    const h=reach-(i%2?.086:0), w=stage===1?.067:stage===2?.109:.134;
    plate(b,[0,.797,.037],[-w,1.041,.012],[0,h,0],[w,1.041,.012],[0,1.086,.128],
      stage===3?white:gold,stage===2?scarlet:bronze);
    b.gem(0,1.014,.086,.084,stage===3?.335:.188,.142,stage===3?0xffdfad:fire,L);
    if(stage===3)b.gem(0,1.342,.011,.039,.252,.058,0xfff6d7,L);
  },0,i*TAU/n);
}

function keeperCrown(f) {
  // A molten, hooded eye is visible above the bell lip even at the game angle.
  for(let i=0;i<8;i++)f.at(0,.427,.086,i*PI/4,b=>{
    plate(b,[0,.486,.313],[-.089,.618,.291],[0,.911,.337],[.089,.618,.291],
      [0,.673,.375],gold,0x82502c);
    b.gem(0,.678,.364,.049,.194,.049,fire,L);
    b.face([-.056,.525,.327],[0,.221,.395],[.056,.525,.327],0x371527,M);
    b.face([0,.261,.395],[-.022,.44,.36],[.022,.44,.36],0xff833e,L);
  });
  for(const s of sides){
    const a=[0,.618,.535], b=[s*.247,.814,.433], c=[s*.183,.575,.493];
    f.face(a,b,c,voidInk,M);
    f.face([0,.652,.547],[s*.206,.797,.469],[s*.124,.65,.533],0xff892e,L);
    f.face([0,.679,.557],[s*.274,.838,.453],[s*.12,.828,.483],gold,G);
    plate(f,[s*.361,.32,.16],[s*.418,.405,.316],[s*.8,1.183,-.117],
      [s*.448,.465,-.24],[s*.574,.727,.025],0xf8bf59,0x8a3533);
  }
  f.gem(0,.644,.551,.083,.287,.118,gold,G);
}

function keeper(f,part,d){
  if(part==='body') {
    f.shell([
      [-.304,.414,.346,0x4d3031,M],[-.252,.458,.396,brass,G],
      [-.195,.465,.411,0x491f31,M],[-.156,.436,.395,0xc29249,G],
      [-.117,.432,.394,0x3b2431,M],[-.062,.444,.414,0x824731,M],
      [.229,.616,.509,0xad6434,M],[.38,.593,.496,0x792936,M],
      [.455,.511,.434]
    ],14);
    f.at(0,.427,.086,0,t=>bell(t),0,0,.502);
    keeperCrown(f);
    // A cast bronze frame cups the burning lens under the mask.
    f.gem(0,.214,.538,.314,.51,.147,brass,G);
    f.gem(0,.225,.594,.195,.397,.121,0x481b21,M);
    f.gem(0,.242,.641,.117,.304,.083,fire,L);
    f.gem(0,.232,.676,.051,.171,.045,0xffd678,L);
    for(const s of sides){
      f.quad([s*.533,.368,.271],[s*.241,.093,.51],[s*.256,.04,.506],[s*.582,.31,.269],brass,G);
      f.quad([s*.241,.093,.51],[0,-.02,.53],[0,-.107,.523],[s*.256,.04,.506],gold,G);
      for(let j=0;j<4;j++) {
        f.gem(s*(.297+j*.065),.407-j*.117,.304,.199,.451,.181,j%2?0x754d36:0xb47a3c,M,0,0,-s*1.1);
        f.rod([s*(.35+j*.067),.354,-.155],[s*(.539+j*.125),1.41-j*.194,-.42],.075,j%2?brass:0x5d3944,G,0);
      }
    }
    // Fluted brocade falls in panels from a raised waist. Gaps start only
    // below the last band, leaving the component readable while it floats.
    f.drum(0,-.616,0,.327,.659,.799,0x351722,S,12,0,0,0,.89);
    for(let j=0;j<12;j++)f.at(0,0,0,j*PI/6,b=>{
      const tip=-1.079-(j%3===0?.232:.109);
      const levels=[[-.253,.408,.113],[-.661,.57,.158],[-.952,.702,.179],
        [-1.018,.731,.171],[tip,.748,.036]];
      const fabric=j%2===0?0x8e2833:0x51172d;
      for(const side of sides){
        for(let k=1;k<levels.length;k++){
          const [x,r,w]=levels[k-1],[u,v,p]=levels[k];
          b.quad([0,x,r+.039],[side*w,x,r-.038],[side*p,u,v-.038],[0,u,v+.039],
            k===3?0xe8b65e:fabric,k===3?G:S);
        }
        b.face([0,-1.06,.782],[side*.052,-.872,.717],[0,-.66,.626],j%2?0xd5904d:brass,G);
      }
    });
  } else if(part==='halo')reliquary(f,d+1);
  else if(part==='mantle')vestment(f,true);
  else{
    f.shell([
      [-.222,.209,.214,0x442638,M],[-.117,.287,.273,0x722732,M],
      [-.018,.328,.324,0xac4534,M],[.11,.314,.309,0x723136,M],
      [.216,.233,.217,brass,G],[.24,.211,.193,0x793a32,M],[.286,0,0]
    ],11);
    pauldron(f,d,true);
    f.drum(0,-.054,0,.349,.357,.071,brass,G,12);
    f.rod([0,-.05,0],[.265*d,-.448,.196],.191,0x49404b,M,.824);
    f.rod([.26*d,-.448,.2],[.325*d,-.552,.571],.187,0x81543e,M,1.25);
    for(const k of [0,1]){
      const x=.278+.033*k,y=-.472-.046*k,z=.283+.155*k;
      f.rod([x*d,y,z],[(x+.008)*d,y-.016,z+.047],.213+k*.023,gold,G,1,8);
    }
    f.gem(d*.302,-.296,.395,.221,.101,.454,0x7a2c35,M,.27);
    f.gem(d*.302,-.259,.395,.075,.058,.275,brass,G,.27);
    f.orb(.321*d,-.552,.578,.351,.326,.367,0x604737,M);
    for(const j of [-1,0,1])f.rod([.403*d,-.491+j*.063,.629],[.325*d,-.541+j*.063,.765],.052,0xaf8052,M,.75,5);
    f.at(.328*d,-.564,.61,0,b=>{
      b.rod([0,-.673,0],[0,1.041,0],.041,brass,G);
      b.at(0,-1.01,0,0,t=>bell(t,false,14),0,0,.292);
      b.hoop(0,.82,0,.248,.039,brass,G,0,0,0,12);
      b.gem(0,.821,0,.257,.721,.192,0xca673c,G);
      b.gem(0,.821,.081,.141,.537,.163,0xff8c35,L);
      b.gem(0,.821,.15,.069,.273,.075,0xffdd81,L);
    },.338,-.254*d);
  }
}

const rigs={
  player:{build:player,base:.78,shoulder:[.298,.337,0],hips:.135,scale:1.15},
  wretch:{build:wretch,base:.548,shoulder:[.302,.256,0],hips:.113,scale:1.13},
  brute:{build:brute,base:.794,shoulder:[.495,.347,0],hips:.26,scale:1.365},
  seer:{build:seer,base:1.041,shoulder:[.244,.137,0],halo:[0,.461,-.206],scale:1.17},
  boss:{build:keeper,base:1.56,shoulder:[.61,.375,0],halo:[0,.614,-.318],scale:1.313}
};
export function createModels() {
  const geometries = new Map(), materials = new Set();
  function actor(kind){
    const cfg=rigs[kind]??rigs.wretch, root=new T.Group(), material=armorFinish();
    materials.add(material);root.scale.setScalar(cfg.scale);
    function make(part,parent,position,d=0){
      const name=kind+'-'+part+d;
      let geo=geometries.get(name);
      if (!geo) {
        const f=new Armorer();
        cfg.build(f,part,d);
        geo=f.bake(); geometries.set(name,geo);
      }
      const obj=new T.Mesh(geo,material);
      obj.name=name; obj.position.set(...position); parent.add(obj);
      return obj;
    }
    const body=make('body',root,[0,cfg.base,0]);
    const mantle=make('mantle',body,[0,cfg.shoulder[1],-.057]);
    const ring=cfg.halo?make('halo',body,cfg.halo):null;
    // Each pose draws just one wheel. Visibility, unlike geometry, is local
    // to the actor; the shared static meshes survive every phase and retry.
    const crowns=kind==='boss'?[ring,make('halo',body,cfg.halo,1),make('halo',body,cfg.halo,2)]:null;
    if(crowns)crowns[1].visible=crowns[2].visible=false;
    const arms=sides.map(d=>make('arm',body,[cfg.shoulder[0]*d,...cfg.shoulder.slice(1)],d));
    const feet=cfg.hips?sides.map(d=>make('foot',body,[cfg.hips*d,0,0],d)):[];
    const forwardRoll=kind==='player'?createForwardRoll(body,mantle,arms,feet):null;
    const swordDance=kind==='player'?createSwordDance(body,mantle,arms,feet):null;
    function pose(state,{time=0,move=0,phase=0,attack=0,combo=0,cutAge=0,reduced=false,dead=false}={}){
      const cut=swordDance&&combo>=1&&combo<=3&&!dead&&!state.dodgeTicks;

      const t=reduced?0:time, float=!cfg.hips;
      const wind=state.windup>0, strike=attack>0&&!cut, stagger=clamp((state.hit||0)/7);
      const stride=Math.sin(phase)*move, arc=strike?Math.sin(attack*PI):0;
      root.rotation.y=state.facing||0;
      body.position.y=cfg.base+(float?.065*Math.sin(t*2.6):.019*Math.sin(t*3)+.063*Math.abs(stride));
      body.rotation.set(dead?1.22:.084*move+.24*arc-.182*stagger-(wind?.205:0),
                       strike?-.65+1.4*attack:stride*.073,
                       wind?.095:0);
      if(dead)body.position.y=.22;
      mantle.rotation.y=0;
      mantle.rotation.x=-.065-.25*move+.076*Math.sin(t*3.7);
      mantle.rotation.z=.038*Math.sin(t*2.5)+stride*.062;
      for(let i=0;i<2;i++){
        const d=sides[i], arm=arms[i];
        arm.rotation.x=(wind?-1.23:.292*d*stride);
        arm.rotation.z=d*((float?.313:.102)+(wind?.48:0)+.052*Math.sin(3*t));
        arm.rotation.y=0;
        if(strike&&d===1) {
          arm.rotation.x=-.19+arc*.356;
          arm.rotation.y=1.21-attack*2.47;
          arm.rotation.z=.41-.53*arc;
        }
        if(feet[i])feet[i].rotation.x=-stride*d*.61;
      }
      if(cut)swordDance(combo,cutAge,reduced);
      forwardRoll?.(state,reduced,dead,attack);
      if(crowns){
        const active=crowns[state.stage-1]??ring;
        for(const wheel of crowns)wheel.visible=wheel===active;
        active.rotation.z=t*.139*(state.stage||1);
      }else if(ring)ring.rotation.z=-t*.375;
      material.uniforms.hit.value=stagger;
      material.uniforms.heat.value=wind?.91:Math.max(0,(state.stage||1)-1)*.25;
    }
    return {root,pose};
  }
  return {actor,dispose(){
    for (const geo of geometries.values())geo.dispose();
    for (const mat of materials)mat.dispose();
    geometries.clear(); materials.clear();
  }};
}
