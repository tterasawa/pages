// One decoded recording per gesture. A wide swing can register many individual
// hits in the same simulation tick: stack the swing and *one* contact, not N.
const gains={
  'swing-1':.79, 'swing-2':.82, 'swing-3':.94, 'hit-light':.94, 'hit-heavy':1,
  hurt:1, cast:.90, impact:.96, dodge:.68, 'enemy-slam':.76, 'enemy-slash':.66,
};

function cue(e){
  switch(e.type){
    case 'attack': return 'swing-'+(e.combo||1);
    case 'dodge': return 'dodge';
    case 'skill': return 'cast';
    case 'hit':
      if(e.target==='player')return 'hurt';
      if(e.kind==='resonance'||e.kind==='flame')return 'impact';
      return e.kind==='finisher'?'hit-heavy':'hit-light';
    case 'impact': return 'enemy-'+e.kind;
    case 'loot': case 'won': case 'bell': return 'chord';
  }
}

export function createCombatAudio(ctx,output,onBark){
  const buffers=new Map(), next=new Map(), live=new Set();
  const fxBus=ctx.createGain(), voiceBus=ctx.createGain();
  fxBus.connect(output);voiceBus.connect(output);
  let bark=null,nextBark=0;
  async function load(name,file){
    try{
      const response=await fetch('./public/audio/'+file);
      if(response.ok)buffers.set(name,await ctx.decodeAudioData(await response.arrayBuffer()));
    }catch{
      // A damaged or unfinished download must not delay an input. FX use a
      // short synthesized substitute; never synthesize or queue missing speech.
    }
  }
  for(const name of Object.keys(gains))load(name,'combat-'+name+'.wav');
  function loadVoices(assets){
    for(const name of ['voice-skill','voice-finisher']){
      if(assets[name]?.file===name+'.mp3')load(name,name+'.mp3');
    }
  }

  function playFX(source,gain,start){
    if(live.size>=12){
      const oldest=live.values().next().value;
      oldest.stop();live.delete(oldest);
    }
    source.connect(gain);gain.connect(fxBus);
    source.onended=()=>{live.delete(source);source.disconnect();gain.disconnect()};
    live.add(source);source.start(start);
  }
  function tone(t,hz,end,seconds,level,type='sine'){
    const wave=ctx.createOscillator(),gate=ctx.createGain();
    wave.type=type;
    wave.frequency.setValueAtTime(hz,t);wave.frequency.exponentialRampToValueAtTime(end,t+seconds);
    gate.gain.setValueAtTime(.001,t);gate.gain.linearRampToValueAtTime(level,t+.005);
    gate.gain.exponentialRampToValueAtTime(.001,t+seconds);
    playFX(wave,gate,t);wave.stop(t+seconds+.01);
  }
  function effect(e){
    const name=cue(e),t=ctx.currentTime;
    if(!name||t<(next.get(name)??0))return false;
    next.set(name,t+.055);
    const buffer=buffers.get(name);
    if(buffer){
      const source=ctx.createBufferSource(),gain=ctx.createGain();
      source.buffer=buffer;
      gain.gain.value=gains[name]*(e.kind==='flame'?.66:1);
      playFX(source,gain,t);
    }else if(name==='chord'){
      [188,282,377].forEach((hz,i)=>tone(t+i*.115,hz,hz*.99,.65,.26));
    }else if(name==='enemy-bell'){
      tone(t,184,142,.45,.34,'triangle');tone(t+.012,381,255,.3,.24);tone(t,88,36,.27,.36);
    }else if(name==='enemy-sigil'){
      tone(t,312,137,.23,.32);tone(t+.023,847,296,.16,.18);
    }else if(name==='cast'||name==='impact'){
      tone(t,142,80,.45,.52,'triangle');tone(t+.018,592,210,.29,.25);
    }else{
      const heavy=name==='hurt'||name==='hit-heavy'||name==='enemy-slam';
      tone(t,heavy?127:281,heavy?36:76,heavy?.23:.14,heavy?.62:.43,'triangle');
      if(heavy||name==='hit-light')tone(t+.004,733,171,.08,.21,'triangle');
    }
    return true;
  }
  function tryBark(e){
    const name=e.type==='skill'&&e.kind==='resonance'?'voice-skill':
      e.type==='attack'&&e.combo===3?'voice-finisher':null;
    const buffer=buffers.get(name),t=ctx.currentTime;
    if(!buffer||bark||t<nextBark||t<(next.get(name)??0))return;
    const source=ctx.createBufferSource();
    source.buffer=buffer;source.connect(voiceBus);bark=source;
    source.onended=()=>{
      source.disconnect();
      if(bark===source){bark=null;onBark(false)}
    };
    nextBark=t+2.2;next.set(name,t+(name==='voice-skill'?4.8:8));
    source.start(t);onBark(true);
  }
  function stopBark(){
    if(!bark)return;
    const previous=bark;bark=null;previous.stop();onBark(false);
  }
  function levels(fx,voice){
    fxBus.gain.value=1.28*fx;
    voiceBus.gain.value=voice;
    if(!voice)stopBark();
  }
  function stop(reset){
    for(const source of live)source.stop();
    live.clear();stopBark();
    if(reset){next.clear();nextBark=0}
  }
  return {effect,tryBark,loadVoices,levels,stopBark,stop};
}
