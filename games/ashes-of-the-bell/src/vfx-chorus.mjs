import * as T from 'three';

// One 60 Hz cell per game tick. Keep the existing 3D bell, area seal and
// damage timing independent of this optional layer, including on load failure.
const SIDE=6;
export const CHORUS_SIZE=6.2;

export function chorusCell(event,age,low){
  if(low || event?.type!=='skill' || event.kind!=='resonance' ||
     !Number.isFinite(age) || age<0 || age>=SIDE*SIDE)return -1;
  return Math.floor(age);
}

function loadAtlas(ready){
  if(typeof Image==='undefined')return;
  const url=new URL('./vfx/chorus.webp',import.meta.url);
  new T.TextureLoader().load(url.href,ready,undefined,()=>{ /* optional: keep the native Three.js bell */ });
}

export function createChorus(group,{
  disabled=new URLSearchParams(globalThis.location?.search??'').get('chorus')==='0',
  loadTexture=loadAtlas
}={}){
  let sprite=null,disposed=false,ready=false;
  if(!disabled){
    // renderer.compile traverses this hidden sprite at startup. Avoid building
    // a new shader program on the first impact, even if the image arrives later.
    const material=new T.SpriteMaterial({
      map:new T.Texture(),transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      opacity:.94,toneMapped:false
    });
    sprite=new T.Sprite(material);
    sprite.name='Resonance • Chorus of Glass';
    sprite.visible=false;
    sprite.scale.set(CHORUS_SIZE,CHORUS_SIZE,1);
    sprite.renderOrder=5; // behind the bell and every enemy warning
    group.add(sprite);
    loadTexture(atlas=>{
      if(disposed){atlas.dispose();return;}
      atlas.colorSpace=T.SRGBColorSpace;
      atlas.magFilter=atlas.minFilter=T.LinearFilter;
      atlas.generateMipmaps=false; // keep adjacent tiles out of the sample
      atlas.repeat.set(1/SIDE,1/SIDE);
      material.map.dispose();
      material.map=atlas;
      ready=true;
    });
  }
  return {
    begin(){if(sprite)sprite.visible=false;},
    draw(event,age,low){
      if(!ready || !sprite || sprite.visible)return;
      const cell=chorusCell(event,age,low);
      if(cell<0)return;
      sprite.material.map.offset.set((cell%SIDE)/SIDE,(SIDE-1-Math.floor(cell/SIDE))/SIDE);
      // The existing bell owns the white contact flash. Leave headroom for
      // it, then let the blue echo and the last few gold motes read clearly.
      sprite.material.opacity=.26+.6*Math.min(1,Math.max(0,(cell-5)/7));
      sprite.position.set(event.x,3.55,event.z);
      sprite.visible=true;
    },
    dispose(){
      disposed=true;
      if(!sprite)return;
      sprite.removeFromParent();
      sprite.material.map.dispose();
      sprite.material.dispose();
      sprite=null;
    }
  };
}
