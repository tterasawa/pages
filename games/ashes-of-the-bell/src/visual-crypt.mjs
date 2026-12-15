import * as T from 'three';
import {createPavement} from './visual-pavement.mjs';
import {sculpt, enamel} from './visual-forge.mjs';
import {bell} from './models.mjs';
import {sanctuary, apse, recess, chapel, portcullis} from './visual-sanctuary.mjs';
import {atmosphere, backdrop} from './visual-light.mjs';

const rooms=[
  [1,1,1.05],[.81,1.15,1.023],[1.013,.839,1.188],[1.237,.781,.672]
];

function teardown(group) {
  group.traverse(o=>{
    o.geometry?.dispose();
    o.material?.map?.dispose();
    o.material?.dispose();
  });
}

export function createCrypt(scene) {
  const g=new T.Group();scene.add(g);
  const pigment=enamel({architecture:true});
  g.add(sculpt(f=>{sanctuary(f);recess(f);},pigment));
  const light=atmosphere(g), stage=backdrop(g,false);
  const reliefs=[1,2,3].map(room=>sculpt(f=>chapel(f,room),pigment));
  const gate=sculpt(portcullis,pigment);
  g.add(gate,...reliefs);
  let openedAt=null;
  const ground=createPavement(g,pigment.uniforms.spectrum);
  return {update(s,low){
    pigment.uniforms.spectrum.value.set(...rooms[s.room%4]);
    // Only the last room has a boss. Its final warmth remains after victory.
    const toll=s.room===3?(s.phase==='won'?2:(s.enemies[0]?.stage??1)-1):0;
    light.update(low?0:s.tick/60,s.room,!!s.exit?.open,toll);stage.value=s.room;
    for(let j=0;j<reliefs.length;j++)reliefs[j].visible=s.room===j+1;
    if(!s.exit?.open)openedAt=null;else openedAt??=s.tick;
    gate.position.y=openedAt===null?0:-3.19*(low?1:Math.min(1,(s.tick-openedAt)/31));
    gate.visible=gate.position.y>-3;
    ground.update(s,toll);
  },dispose(){ground.dispose();teardown(g);}};
}

export function createFrontispiece(scene,models) {
  const g=new T.Group();scene.add(g);
  const pigment=enamel({architecture:true});
  g.add(sculpt(apse,pigment));
  const light=atmosphere(g,true);backdrop(g,true);
  const bronze=sculpt(f=>bell(f,true),pigment);
  bronze.position.set(0,3.57,0);bronze.scale.setScalar(3.28);g.add(bronze);
  const hero=models.actor('player');hero.root.position.set(-1.101,-.009,2.96);g.add(hero.root);
  return {update(t,low){
    bronze.rotation.set(.032, .17+Math.sin(t*.32)*.035,-.088+Math.sin(t*.675)*.021);
    light.update(t,0);
    hero.pose({facing:3.73},{time:t,reduced:low});
  },dispose(){teardown(g);}};
}
