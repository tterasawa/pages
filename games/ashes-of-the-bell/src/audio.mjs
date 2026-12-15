import {createCombatAudio} from './audio-combat.mjs';

const clamp=x=>Math.min(1,Math.max(0,x));
function stream(name,loop=false){
  const a=new Audio('./public/audio/'+name+'.mp3');
  a.preload='none';a.loop=loop;
  return a;
}

export function createAudio(){
  const score=stream('score',true),dialogue={keeper:stream('keeper'),pilgrim:stream('pilgrim')};
  let ctx,output,combat,boss;
  let music=.62,voice=.82,fx=.48,started=false,paused=false;
  let wantBoss=false,blend=0,fade=null,routeId=0,musicBlocked=false;
  let active=null,lineId=0,lineTime=0,voiceBlocked=false,waitingForReply=false,barking=false;
  let duckUntil=0,framePending=false;

  // Music remains streamed, but all voices share the same peak protection.
  // No music time jumps while paused; on a new boss encounter start at bar one.
  function settle(target){
    fade=null;blend=target;
    if(target)score.pause();
    else if(boss){boss.pause();if(boss.currentTime)boss.currentTime=0}
  }
  function mix(){
    const now=performance.now();
    if(fade){
      const progress=clamp((now-fade.start)/520);
      blend=fade.from+(fade.to-fade.from)*progress;
      if(progress===1)settle(fade.to);
    }
    const duck=clamp((duckUntil-now)/190);
    const gain=music*(active&&!voiceBlocked?.4:barking?.54:1-.30*duck);
    score.volume=gain*Math.cos(blend*Math.PI/2);
    if(boss)boss.volume=gain*Math.sin(blend*Math.PI/2);
    if((fade||duck)&&!framePending&&!paused){
      framePending=true;requestAnimationFrame(()=>{framePending=false;mix()});
    }
  }
  function routeMusic(){
    if(!started||paused)return;
    const to=wantBoss&&boss?1:0,selected=to?boss:score,other=to?score:boss;
    const id=++routeId;
    fade=null;
    function begin(){
      if(id!==routeId)return;
      musicBlocked=false;
      if(blend===to||!other||other.paused)settle(to);
      else fade={from:blend,to,start:performance.now()};
      mix();
    }
    // Don't fade out the current score until the new stream actually plays.
    if(!selected.paused){begin();return}
    selected.play().then(begin).catch(error=>{
      if(id!==routeId)return;
      musicBlocked=error.name==='NotAllowedError';
      if(to&&!musicBlocked){boss=null;routeMusic()}
    });
  }
  function setBoss(enabled){
    if(wantBoss===enabled)return;
    wantBoss=enabled;routeMusic();
  }

  async function loadOptional(){
    try{
      const response=await fetch('./public/audio/manifest.json',{cache:'no-store'});
      if(!response.ok)return;
      const {assets}=await response.json();
      combat?.loadVoices(assets);
      if(assets.boss?.file==='boss.mp3'){
        boss=stream('boss',true);
        if(output)ctx.createMediaElementSource(boss).connect(output);
        mix();
        if(wantBoss)routeMusic();
      }
    }catch{
      // Older or incomplete packs still have the exploration cue and FX.
    }
  }
  function setup(){
    try{
      ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
      output=ctx.createDynamicsCompressor();
      output.threshold.value=-4;output.knee.value=4;output.ratio.value=12;
      output.attack.value=.002;output.release.value=.11;
      const headroom=ctx.createGain();headroom.gain.value=.86;
      output.connect(headroom);headroom.connect(ctx.destination);
      combat=createCombatAudio(ctx,output,value=>{barking=value;mix()});
      combat.levels(fx,voice);
      for(const clip of [score,...Object.values(dialogue)])ctx.createMediaElementSource(clip).connect(output);
    }catch{
      // HTML audio still works on platforms without Web Audio.
    }
    loadOptional();
  }
  function unlock(){
    if(!started){started=true;setup()}
    ctx?.resume().catch(()=>{});
    routeMusic();
    if(voiceBlocked)playLine();
  }
  function needsGesture(){
    return !paused&&started&&!!((music&&musicBlocked)||(voice&&voiceBlocked)||
      ((music||voice||fx)&&ctx&&ctx.state!=='running'&&ctx.state!=='closed'));
  }
  function settings(s){
    music=clamp(s.music);voice=clamp(s.voice);fx=clamp(s.fx);
    for(const clip of Object.values(dialogue))clip.volume=voice;
    combat?.levels(fx,voice);
    if(!voice&&active)stopLine();
    mix();
  }

  function stopLine(){
    lineId++;voiceBlocked=false;
    if(active){active.pause();active.currentTime=0;active=null}
    mix();
  }
  function playLine(){
    if(!active||paused)return;
    // A late controller unlock must not play dialogue over the next subtitle.
    if(voiceBlocked&&performance.now()-lineTime>450){stopLine();return}
    const id=++lineId;
    const finish=()=>{if(id===lineId)stopLine()};
    active.onended=finish;active.onerror=finish;
    active.play().then(()=>{
      if(id===lineId){voiceBlocked=false;mix()}
    }).catch(error=>{
      if(id!==lineId)return;
      if(error.name==='NotAllowedError'){voiceBlocked=true;mix()}
      else finish();
    });
  }
  function speech(id){
    if(!dialogue[id]||!started)return;
    stopLine();combat?.stopBark();
    waitingForReply=id==='keeper';
    if(!voice)return;
    active=dialogue[id];lineTime=performance.now();mix();playLine();
  }
  function silenceDialogue(){
    waitingForReply=false;duckUntil=0;
    stopLine();combat?.stop(true);
  }
  function setPaused(value){
    if(paused===value)return;
    paused=value;
    if(value){
      routeId++;lineId++;fade=null;duckUntil=0;
      score.pause();boss?.pause();active?.pause();
      combat?.stop(false);mix();
    }else{
      routeMusic();playLine();
    }
  }
  function effect(e){
    if(!combat||ctx.state!=='running'||paused)return;
    if(voice&&!active&&!waitingForReply)combat.tryBark(e);
    if(fx&&combat.effect(e)){
      duckUntil=performance.now()+225;
      mix();
    }
  }
  settings({music,voice,fx});
  return {unlock,needsGesture,setBoss,settings,speech,silenceDialogue,setPaused,effect};
}
