import {createRun,observe,step} from './sim.mjs';
import {createRenderer} from './render.mjs';
import {gear as relics} from './levels.mjs';
import {moveVector,toAction,inputWhenInactive,createGamepadInput} from './input.mjs';
import {createTouchInput} from './touch.mjs';
import {createAudio} from './audio.mjs';
import {createImpactCamera, lifeEcho, screenDirection, sourceEdge} from './visual-impact.mjs';
import {playerBehindBoss} from './player-locator.mjs';

const $=s=>document.querySelector(s), query=new URLSearchParams(location.search);
const root=$('#shell'), canvas=$('#game'), audio=createAudio(), systemMotion=matchMedia('(prefers-reduced-motion:reduce)'), coarse=matchMedia('(pointer:coarse)');
const prefs={music:.62,voice:.82,fx:.48,motion:false,shake:true};
let systemReduced=systemMotion.matches;
const reduced=()=>prefs.motion||systemReduced;
try{const p=JSON.parse(localStorage.getItem('ash-bell-prefs-v1')||'null');if(p)for(const k of Object.keys(prefs))if(typeof p[k]===typeof prefs[k])prefs[k]=p[k];}catch{}
const seedValue=query.has('seed')?Number(query.get('seed')):null;
const seedForRun=()=>Number.isSafeInteger(seedValue)?seedValue:(crypto.getRandomValues(new Uint32Array(1))[0]|0);
let seed=seedForRun(), world=createRun(seed), snap=observe(world), mode='title', paused=false, first=true, last=0, acc=0, bannerUntil=0;
let render;try{render=createRenderer(canvas,{pixelRatioCap:coarse.matches?1.25:1.45});}catch(e){$('#fatal').hidden=false;$('#title').hidden=true;console.error(e);throw e;}
let aimX,aimZ,mouseAimed=false, mouseDown=false, choose=0, skill=false, dodge=false, nextID=0;
const keys=new Set(), queue=[], frameTrace=[], inputTrace=[];
const gamepad=createGamepadInput();
let padMode=false,padConnected=false,padMoving=false,padAudioPending=false;
const layouts={standard:{labels:['X / □','Y / △','B / ○'],confirm:'A / ×',pause:'Menu / Options'},switch:{labels:['Y / R','X / L','B'],confirm:'A',pause:'＋'}};
let padLayout='standard',padStatusKey='';
const padStatus=$('#pad-status');
let touchSeen=false;
const touch=createTouchInput($('#touch'),(action,e)=>{
 inputMode(false);mouseAimed=false;aimX=aimZ=undefined;
 if(action==='skill')skill=true;
 if(action==='dodge')dodge=true;
 intent(action,e);
});
function syncTouch(){
 const enabled=!padMode&&(coarse.matches||touchSeen);
 root.toggleAttribute('data-touch-ui',enabled);
 $('#touch').hidden=!(enabled&&mode==='play'&&!paused&&snap.phase==='playing');
}
const desktopLabel=['左 / F','右 / Q','SPACE'];
const padNodes=['#melee kbd','#nova kbd','#roll kbd'].map($);
function inputMode(pad,layout=padLayout){
 if(padMode===pad&&padLayout===layout)return;
 padMode=pad;padLayout=layout;
 if(pad)root.dataset.input='gamepad';else delete root.dataset.input;
 const {labels,confirm,pause}=layouts[layout];
 for(let i=0;i<padNodes.length;i++)padNodes[i].textContent=(pad?labels:desktopLabel)[i];
 $('#pad-actions').textContent=`${labels[0]}：攻撃　${labels[1]}：鐘撃　${labels[2]}：回避`;
 $('#pad-menu').textContent=`十字キー：選択　${confirm}：決定　${pause}：休止`;
 if(pad)touch.clear();
 syncTouch();
}
function menuPad(frame){
 if(frame.press.pause&&paused||frame.press.dodge&&paused){setPause(false);return;}
 if(frame.press.dodge&&mode==='play'&&!paused&&(snap.phase==='dead'||snap.phase==='won')&&!$('#result').hidden){title();return;}
 const menu=mode==='title'?$('#title'):paused?$('#settings'):snap.phase==='loot'?$('#loot'):$('#result');
 if(menu.hidden)return;
 const options=[...menu.querySelectorAll('button:not([disabled]),input:not([disabled])')];
 if(!options.length)return;
 const current=options.indexOf(document.activeElement), node=options[current];
 if(frame.nav){
  const horizontal=frame.nav==='left'||frame.nav==='right';
  const delta=frame.nav==='left'||frame.nav==='up'?-1:1;
  if(horizontal&&node?.type==='range'){
   node.value=String(Math.min(100,Math.max(0,Number(node.value)+delta*5)));
   node.dispatchEvent(new Event('input',{bubbles:true}));
  }else options[((current<0?0:current)+delta+options.length)%options.length].focus({preventScroll:!paused});
 }else if(frame.press.confirm){
  const target=node||options[0];
  if(target.type!=='range')target.click();
 }else if(current<0&&frame.active)options[0].focus({preventScroll:true});
}
// With no device, Chrome can spend several milliseconds in getGamepads()
// immediately after a mouse move. Only back off *discovery* during combat.
// A real connection wakes the next frame; browsers missing the event still
// get a probe every ~100ms. Connected devices and menus stay frame-accurate.
let nextPadProbe=0;
function wakePad(){nextPadProbe=0;}
for(const signal of ['gamepadconnected','gamepaddisconnected','focus'])addEventListener(signal,wakePad);
function pollGamepad(now){
 if(document.hidden||!document.hasFocus())return null;
 const combat=mode==='play'&&!paused&&snap.phase==='playing';
 if(combat&&!padConnected&&now<nextPadProbe)return null;
 const f=gamepad.poll();
 nextPadProbe=combat&&f.status==='waiting'?now+96:0;
 const statusKey=f.status+':'+f.layout;
 if(padStatusKey!==statusKey){
  padStatusKey=statusKey;padStatus.dataset.status=f.status;padStatus.dataset.layout=f.layout??'';
  padStatus.textContent=f.status==='ready'?`✓ ${f.layout==='switch'?'Switch Pro':'コントローラー'}を検出 · ${layouts[f.layout].confirm}で開始`:
   f.status==='unmapped'?'接続済みですが、ブラウザーがボタン配列を認識していません':
   f.status==='blocked'?'この画面では入力を取得できません。Chrome / Edgeで直接開いてください':
   '未検出 · 画面をクリックしてからコントローラーのボタンを押してください';
 }
 if(padMode&&padConnected&&!f.connected){
  padConnected=false;inputMode(false);clearInputs('gamepad-disconnected');
  if(mode==='play'&&!paused&&snap.phase==='playing')setPause(true);
  return null;
 }
 padConnected=f.connected;
 if(f.active)inputMode(true,f.layout);
 if(!padMode)return null;
 if(mode!=='play'||paused||snap.phase!=='playing'){menuPad(f);return null;}
 if(f.press.pause){setPause(true);return null;}
 if(f.move&&!padMoving)intent('move');
 padMoving=!!f.move;
 if(f.press.attack)intent('attack');
 if(f.press.skill){skill=true;intent('skill');}
 if(f.press.dodge){dodge=true;intent('dodge');}
 return f;
}
const audioPrompt=$('#audio-enable'),playerLocator=$('#player-locator'),bossHud=$('#boss'),bossMeter=$('#boss .boss-meter');
// Controller input may start the game without activating Chrome's audio output.
function recoverAudio(ev){
 if(ev.isTrusted&&mode==='play'&&(padAudioPending||audio.needsGesture?.())){
  padAudioPending=false;audio.unlock();
 }
}
for(const name of ['pointerdown','pointerup','keydown'])addEventListener(name,recoverAudio,{capture:true});
audioPrompt.addEventListener('click',recoverAudio);
function syncAudioPrompt(){
 const visible=mode==='play'&&!paused&&snap.phase==='playing'&&!!audio.needsGesture?.();
 if(audioPrompt.hidden===visible)audioPrompt.hidden=!visible;
}

function stamp(ev){const a=ev?.timeStamp,n=performance.now();return Number.isFinite(a)&&a>=0&&a<=n+1?a:n;}
function intent(action,ev){if(mode==='play'&&!paused&&snap.phase==='playing')queue.push({id:++nextID,action,at:stamp(ev)});}
function clearInputs(reason='focus-cleared'){
 wakePad();
 if(padConnected)gamepad.suppress();padMoving=false;keys.clear();mouseDown=false;touch.clear();skill=false;dodge=false;choose=0;
 for(const it of queue.splice(0))inputTrace.push({...it,acceptedAt:null,submittedAt:null,reason});
}
function change(name){syncAudioPrompt();playerLocator.hidden=true;root.dataset.scene=name;$('#title').hidden=name!=='title';$('#hud').hidden=name==='title';$('#combat').hidden=name==='title';$('#settings').hidden=!paused;syncTouch();}
function write(id,value){const e=document.getElementById(id);if(e.textContent!==String(value))e.textContent=value;}
function popup(label,ms=1550){write('banner',label);$('#banner').classList.add('show');bannerUntil=performance.now()+ms;}
let subtitleUntil=0, replyAt=0, resultAt=0;
const lines={keeper:['鐘守','鐘が鳴っても、返事をするな。',3700],pilgrim:['巡礼者','……今の、俺の声だ。',3200]};
function speech(id){const L=lines[id];if(!L)return;write('speaker',L[0]);write('line',L[1]);$('#subtitle').hidden=false;audio.speech(id);subtitleUntil=snap.tick+Math.ceil(L[2]*60/1000);}

function start(ev){
 resetFeedback();
 subtitleUntil=0;replyAt=0;resultAt=0;audio.silenceDialogue();
 seed=first?seed:seedForRun();first=false;world=createRun(seed);snap=observe(world);mode='play';paused=false;mouseAimed=false;aimX=aimZ=undefined;clearInputs();frameTrace.length=0;inputTrace.length=0;
 last=0;acc=0;previousPhase='';previousRoom=-1;previousGear=null;
 write('objective','敵の群れを撃退する');change('play');$('#loot').hidden=true;$('#result').hidden=true;$('#subtitle').hidden=true;
 padAudioPending=padMode&&!ev?.isTrusted&&!navigator.userActivation?.hasBeenActive;audio.unlock();audio.setPaused(false);audio.setBoss(false);
 if(!query.has('quiet')){speech('keeper');replyAt=237;}
}
function title(){resetFeedback();mode='title';paused=false;clearInputs();subtitleUntil=0;replyAt=0;resultAt=0;audio.silenceDialogue();audio.setPaused(true);$('#loot').hidden=true;$('#result').hidden=true;$('#subtitle').hidden=true;$('#banner').classList.remove('show');change('title');}
function refreshRelics(){const host=document.getElementById('relicSummary');host.replaceChildren();const items=snap.player.gear??[];host.hidden=!items.length;for(const id of items){const d=document.createElement('li'), b=document.createElement('b');b.textContent=relics[id]?.title??id;d.append(b,document.createTextNode('：'+(relics[id]?.desc??'')));host.append(d);}}
function setPause(v){if(mode!=='play'||snap.phase!=='playing')return;resetFeedback();paused=v;clearInputs(v?'pause':'resume');last=0;acc=0;audio.setPaused(v);change('play');if(v){refreshRelics();$('#settings [data-action=resume]')?.focus();}else canvas.focus({preventScroll:true});}
function setVolume(){audio.settings(prefs);try{localStorage.setItem('ash-bell-prefs-v1',JSON.stringify(prefs));}catch{}}
for(const [id,key] of [['musicVolume','music'],['voiceVolume','voice'],['fxVolume','fx']]){const i=document.getElementById(id);i.value=100*prefs[key];i.addEventListener('input',()=>{prefs[key]=Number(i.value)/100;setVolume();});}
const shakeOption=$('#shake'),motionOption=$('#motion');
function showMotion(){
 systemReduced=systemMotion.matches;
 const low=reduced();
 root.toggleAttribute('data-reduced',low);
 motionOption.checked=low;motionOption.disabled=systemReduced;
 $('#osMotion').hidden=!systemReduced;
 shakeOption.checked=prefs.shake&&!low;shakeOption.disabled=low;
 if(low||!prefs.shake)resetFeedback();
}
shakeOption.addEventListener('change',()=>{prefs.shake=shakeOption.checked;showMotion();setVolume();});
motionOption.addEventListener('change',()=>{prefs.motion=motionOption.checked;showMotion();setVolume();});
systemMotion.addEventListener('change',showMotion);
setVolume();canvas.tabIndex=-1;
addEventListener('click',ev=>{const d=ev.target.closest('button')?.dataset;if(!d)return;if(d.action==='start'||d.action==='retry'){start(ev);return;}if(d.action==='title'){title();return;}if(d.action==='pause'||d.action==='resume'){setPause(d.action==='pause');return;}if(d.choice&&snap.phase==='loot')choose=Number(d.choice);});
addEventListener('keydown',ev=>{
 if(ev.ctrlKey||ev.metaKey||ev.altKey)return;
 inputMode(false);
 if(ev.code==='Escape'&&mode==='play'&&snap.phase==='playing'){ev.preventDefault();if(!ev.repeat)setPause(!paused);return;}
 if(ev.target instanceof HTMLInputElement||mode!=='play'||paused||snap.phase==='won'||snap.phase==='dead')return;
 if(/^Digit[123]$/.test(ev.code)&&snap.phase==='loot'){ev.preventDefault();if(!ev.repeat)choose=+ev.code.slice(-1);return;}
 const type=toAction(ev.code);if(!type||snap.phase!=='playing')return;ev.preventDefault();
 if(!keys.has(ev.code)&&!ev.repeat){intent(type,ev);if(type==='skill')skill=true;if(type==='dodge')dodge=true;}
 keys.add(ev.code);
});
addEventListener('keyup',ev=>keys.delete(ev.code));
function aim(ev){if(mode!=='play'||typeof render.unproject!=='function')return;const o=render.unproject(ev.clientX,ev.clientY);if(o&&Number.isFinite(o.x)&&Number.isFinite(o.z)){aimX=o.x;aimZ=o.z;mouseAimed=true;}}
canvas.addEventListener('contextmenu',ev=>ev.preventDefault());
canvas.addEventListener('pointermove',ev=>{if(ev.pointerType!=='touch'){if(ev.movementX||ev.movementY)inputMode(false);aim(ev);}});
canvas.addEventListener('mousedown',ev=>{if(ev.sourceCapabilities?.firesTouchEvents||paused||mode!=='play'||(ev.button!==0&&ev.button!==2))return;ev.preventDefault();inputMode(false);aim(ev);if(ev.button===0){mouseDown=true;intent('attack',ev);}if(ev.button===2){skill=true;intent('skill',ev);}});
addEventListener('mouseup',ev=>{if(ev.button===0)mouseDown=false;}); canvas.addEventListener('pointercancel',()=>{mouseDown=false;});
// A hybrid tablet may report a mouse as its primary input. A real touch
// must still bring the controls back after keyboard or controller use.
addEventListener('pointerdown',ev=>{
 if(ev.pointerType!=='touch')return;
 if(!touchSeen||padMode){touchSeen=true;inputMode(false);syncTouch();}
 if(ev.target===canvas)ev.preventDefault(); // suppress a compatibility mouse click
},{capture:true});
matchMedia('(orientation:portrait)').addEventListener('change',()=>{
 if(root.hasAttribute('data-touch-ui')&&mode==='play'&&!paused&&snap.phase==='playing')setPause(true);
});
addEventListener('blur',()=>clearInputs());
document.addEventListener('visibilitychange',()=>{last=0;acc=0;clearInputs();if(document.hidden&&mode==='play'&&snap.phase==='playing')setPause(true);});
// Cache actual bounds. A short landscape touch HUD only occupies the last
// ~70px; a coarse-pointer flag alone would dim half of that playing field.
const combatHud=$('#combat');
let combatBox;
new ResizeObserver(()=>{combatBox=combatHud.getBoundingClientRect();}).observe(combatHud);
addEventListener('resize',()=>{render.resize();combatBox=combatHud.getBoundingClientRect();});
function overlapsHud(at){
 const b=combatBox;
 if(!b?.width)return false;
 const x=at.x+kick.x,y=at.y+kick.y;
 if(y+12<b.top)return false;
 const head=render.project(snap.player.x,snap.player.z,1.95).y+kick.y;
 const margin=Math.max(12,(y-head)*.52);
 return head<=b.bottom+8&&x>=b.left-margin&&x<=b.right+margin;
}
coarse.addEventListener('change',()=>change(mode));
// The HUD always uses the live values. These short accents subscribe to the
// same accepted events as audio; input presses cannot manufacture a hit.
const camera=createImpactCamera(),life=lifeEcho(),bossLife=lifeEcho();
const orb=$('#healthOrb'),damageLabel=$('#hpDelta'),injury=$('#injury');
// A single tiny, static light. Reposition the same pixels on injury instead
// of rasterizing a viewport-sized filter or mask at the first impact.
function prepareEdgeLight(host){
 const brush=document.createElement('canvas');
 brush.width=brush.height=96;brush.setAttribute('aria-hidden','true');
 const ctx=brush.getContext('2d');
 if(!ctx)return;
 const gradient=ctx.createRadialGradient(48,48,0,48,48,48);
 gradient.addColorStop(0,'#ff7147');gradient.addColorStop(.29,'#d33820b0');
 gradient.addColorStop(.68,'#bd181439');gradient.addColorStop(1,'#bd181400');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
 host.append(brush);
}
prepareEdgeLight(injury);
const slots=Object.fromEntries([['attack','melee'],['skill','nova'],['dodge','roll']].map(([action,id])=>[
 action,{nodes:[$('#'+id),$('[data-touch="'+action+'"]')],until:0,ready:true}
]));
let kick={x:0,y:0},hurtAt=-Infinity;

function cue(action,kind,until,beat=0){
 const slot=slots[action];
 slot.until=until;
 for(const node of slot.nodes){
  if(kind)node.dataset.cue=kind;else delete node.dataset.cue;
  if(beat)node.dataset.beat=String(beat);else delete node.dataset.beat;
 }
}
function resetFeedback(){
 camera.reset();kick={x:0,y:0};life.reset();bossLife.reset();
 hurtAt=-Infinity;injury.classList.remove('hot');
 delete orb.dataset.hurt;damageLabel.textContent='';
 for(const action in slots){cue(action,'',0);slots[action].ready=true;}
}
function contactHud(events,now,p,hp){
 const active=!paused&&snap.phase==='playing'&&!document.hidden;
 const low=reduced(),ratio=hp/p.maxHp;
 orb.style.setProperty('--fill',ratio*100+'%');
 orb.style.setProperty('--trail',life.step(ratio,now,!active||low)*100+'%');
 for(const action in slots){
  const slot=slots[action];
  if(slot.until&&(!active||now>=slot.until))cue(action,'',0);
  if(action==='attack')continue;
  const ready=action==='skill'?p.skillCd===0&&p.energy>=(p.skillCost??40):p.dodgeCd===0;
  if(ready&&!slot.ready&&active)cue(action,'ready',now+260);
  slot.ready=ready;
 }
 if(!active)hurtAt=-Infinity;
 else for(const e of events){
  if(e.type==='dodge')cue('dodge','cast',now+165);
  if(e.type==='skill'&&e.kind==='resonance')cue('skill','cast',now+205);
  if(e.type==='attack'){
   const landed=events.some(h=>h.type==='hit'&&h.target!=='player'&&h.amount>0&&(h.kind==='slash'||h.kind==='finisher'));
   const beat=landed?e.combo:0;
   cue('attack',beat===3?'finish':beat?'strike':'press',now+(beat===3?380:beat?235:95),beat);
  }
  if(e.type!=='hit'||e.target!=='player'||!(e.amount>0))continue;
  const d=screenDirection(e.dx,e.dz);
  const edge=sourceEdge(d,innerWidth,innerHeight);
  injury.style.setProperty('--edge-x',edge.x+'%');
  injury.style.setProperty('--edge-y',edge.y+'%');
  hurtAt=now;damageLabel.textContent='−'+e.amount;orb.dataset.hurt='';
 }
 const age=now-hurtAt;
 injury.classList.toggle('hot',age<96&&!low);
 if(age>=500&&orb.hasAttribute('data-hurt')){delete orb.dataset.hurt;damageLabel.textContent='';}
}
showMotion();
let previousPhase='',previousRoom=-1,previousGear=null;
function hud(events,now){
 if(snap.room!==previousRoom){life.reset();bossLife.reset();previousRoom=snap.room;popup(snap.roomName||'第 '+(snap.room+1)+' の広間');}
 if(snap.phase!==previousPhase){
  previousPhase=snap.phase;syncTouch();$('#loot').hidden=snap.phase!=='loot';$('#result').hidden=snap.phase!=='dead' && (snap.phase!=='won'||!reduced());
  if(snap.phase==='loot'){
   clearInputs('loot');const host=$('#choices');host.replaceChildren();
   snap.choices.forEach((item,i)=>{const btn=document.createElement('button');btn.className='choice';btn.dataset.choice=i+1;btn.type='button';const label=document.createElement('small'),name=document.createElement('strong'),desc=document.createElement('span');label.textContent=String(i+1).padStart(2,'0')+'  /  '+({offense:'攻撃',defense:'防御',utility:'支援'}[item.role]||'遺物');name.textContent=item.title;desc.textContent=item.desc;btn.append(label,name,desc);host.append(btn);});
  }
  if(snap.phase==='won'||snap.phase==='dead'){
   clearInputs('terminal');const win=snap.phase==='won';write('resultOver',win?'BELL SILENCED':'THE ECHO REMAINS');write('resultTitle',win?'鐘は沈黙した':'灰に還る');write('resultText',win?'残ったのは、あなたの足音だけだった。':'聖堂には、まだ鐘の音が残っている。');
   const sec=Math.floor(snap.tick/60);write('resultStats','撃破 '+(snap.stats?.kills??0)+'  ／  '+Math.floor(sec/60)+'分 '+(sec%60)+'秒');if(win&&!reduced()){resultAt=now+640;popup('鐘守りを撃破',640);}else{$('#result [data-action=retry]').focus();}
  }
 }
 write('roomName',snap.roomName||'地下聖堂');write('chapter','AREA '+String(snap.room+1).padStart(2,'0')+' / '+String(snap.roomCount).padStart(2,'0'));
 write('objective',snap.phase==='loot'?'遺物を選ぶ':snap.exit?.open?'開いた祭壇へ進む':snap.room===snap.roomCount-1?'鐘守りを倒す':'敵の群れを撃退する  '+(snap.wave??1)+'/'+(snap.waveCount??1));
 const p=snap.player, hp=Math.max(0,Math.ceil(p.hp)), en=Math.max(0,Math.floor(p.energy??0));
 write('hp',hp);write('en',en);contactHud(events,now,p,hp);$('#energyOrb').style.setProperty('--fill',100*en/(p.maxEnergy||100)+'%');
 $('#nova').style.setProperty('--cd',p.skillCd*100/(p.skillMax||240)+'%');$('#roll').style.setProperty('--cd',p.dodgeCd*100/(p.dodgeMax||53)+'%');$('#nova').classList.toggle('low',en<(p.skillCost??40)||p.skillCd>0);$('#roll').classList.toggle('low',p.dodgeCd>0);
 if(!$('#touch').hidden){
  touch.setCooldown('skill',p.skillCd,p.skillMax||240,en<(p.skillCost??40));
  touch.setCooldown('dodge',p.dodgeCd,p.dodgeMax||53);
 }
 const boss=snap.enemies.find(e=>e.kind==='boss'&&e.hp>0);audio.setBoss(snap.phase==='playing'&&!!boss);syncAudioPrompt();bossHud.hidden=!boss;
 if(boss){
  if(bossHud.dataset.phase!==String(boss.stage)){
   bossHud.dataset.phase=String(boss.stage);
   bossMeter.setAttribute('aria-label','鐘守り・第'+boss.stage+'形態の残り体力');
  }
  const percent=boss.hp/boss.maxHp*100,rounded=String(Math.ceil(percent));
  if(bossMeter.getAttribute('aria-valuenow')!==rounded)bossMeter.setAttribute('aria-valuenow',rounded);
  $('#bossFill').style.width=percent+'%';
  $('#bossLoss').style.width=bossLife.step(percent,now,paused||reduced())+'%';
 }
 const located=!paused&&snap.phase==='playing'&&playerBehindBoss(p,boss,!playerLocator.hidden);
 if(playerLocator.hidden===located)playerLocator.hidden=!located;
 if(located){const at=render.project(p.x,p.z,1.53);playerLocator.style.transform=`translate(${(at.x+kick.x).toFixed(1)}px,${(at.y+kick.y).toFixed(1)}px)`;}

 const gear=(p.gear||[]).join('|');if(gear!==previousGear){previousGear=gear;const g=$('#gearIcons');g.replaceChildren();p.gear?.forEach((id,i)=>{const e=document.createElement('small');e.textContent=relics[id]?.title??('遺物 '+(i+1));g.append(e);});}
 for(const e of events){audio.effect(e);if(e.type==='clear'&&snap.exit?.open)popup('祭壇が開いた');if(e.type==='bell')popup('鐘守りが共鳴した');if(e.type==='heal'&&e.reason==='wave')popup('残火で生命力が回復した',1100);}
 if(resultAt&&now>=resultAt&&snap.phase==='won'){resultAt=0;$('#result').hidden=false;$('#result [data-action=retry]').focus();}if(now>bannerUntil)$('#banner').classList.remove('show');
}
const playerMoveChanged=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z)>.002;
function loop(t){
 // Some browsers update matches before dispatching the change event.
 if(systemReduced!==systemMotion.matches)showMotion();
 requestAnimationFrame(loop);
 const controller=pollGamepad(t);
 const dt=last?Math.min(67,t-last):0;last=t;
 const all=[], accepted=[];
 if(mode==='play'&&!paused&&!document.hidden&&snap.phase!=='won'&&snap.phase!=='dead'){
  acc+=dt;const dtTick=1000/60;
  for(let i=0;i<4&&acc>=dtTick;i++,acc-=dtTick){
   const old=snap,p=old.player;let a=padMode?{}:{aimX,aimZ};
   const look=controller?.look||touch.state.look;
   if(look)a={aimX:p.x+look.moveX*8,aimZ:p.z+look.moveZ*8};
   if(!look&&!padMode&&!mouseAimed&&keys.has('KeyF')){
    const nearest=old.enemies.reduce((best,e)=>!best||Math.hypot(e.x-p.x,e.z-p.z)<Math.hypot(best.x-p.x,best.z-p.z)?e:best,null);
    if(nearest)a={aimX:nearest.x,aimZ:nearest.z};
   }
   const ready=old.phase==='playing';const frame=ready?{...(controller?.move||touch.state.move||moveVector(keys)),...a,attack:controller?.attack||mouseDown||touch.state.attack||keys.has('KeyF')||queue.some(e=>e.action==='attack'),skill,dodge,choose:0}:{...inputWhenInactive(a),choose};
   step(world,frame);snap=observe(world);all.push(...(snap.events||[]));
   const now=performance.now(),evs=(snap.events||[]);
   for(const row of queue.splice(0)){
    const ok=row.action==='move'?playerMoveChanged(p,snap.player):evs.some(e=>e.type===row.action);
    if(ok)accepted.push({...row,acceptedAt:now});else inputTrace.push({...row,acceptedAt:null,submittedAt:null,reason:ready?(row.action==='move'?'blocked-or-released':'cooldown-or-action-lock'):'inactive'});
   }
   skill=false;dodge=false;choose=0;
  }
  if(acc>66)acc=0;
 }
 const active=mode==='play'&&!paused&&!document.hidden&&snap.phase==='playing';
 kick=camera.step(all,t,Math.min(innerWidth,innerHeight),active&&prefs.shake&&!reduced());
 if(mode==='play'){if(!paused){if(replyAt&&snap.tick>=replyAt&&snap.phase==='playing'){replyAt=0;speech('pilgrim');}if(subtitleUntil&&snap.tick>=subtitleUntil){subtitleUntil=0;document.getElementById('subtitle').hidden=true;}}hud(all,t);if(!paused&&render.project){const p=render.project(snap.player.x,snap.player.z);const nearCenter=Math.abs(p.x-innerWidth/2)<Math.min(223,innerWidth*.31);root.classList.toggle('under-hud',overlapsHud(p));root.classList.toggle('under-heading',nearCenter&&p.y<100);root.classList.toggle('under-boss',snap.room===snap.roomCount-1&&Math.abs(p.x-innerWidth/2)<Math.min(385,innerWidth*.29)&&p.y<170+innerHeight*.06);root.classList.toggle('subtitle-right',p.x<Math.min(385,innerWidth*.3)&&p.y>innerHeight-240);}}
 render.render({...snap,events:all},{title:mode==='title',reducedMotion:reduced(),kick,time:t/1000,paused});
 const end=performance.now();
 for(const row of accepted)inputTrace.push({...row,submittedAt:end});
 if(mode==='play'&&!paused&&!document.hidden){
  frameTrace.push({at:end,raf:t,phase:snap.phase,tick:snap.tick,room:snap.room,enemies:snap.enemies.length,boss:snap.enemies.some(e=>e.kind==='boss')});
  if(frameTrace.length>15500)frameTrace.splice(0,500);if(inputTrace.length>5000)inputTrace.splice(0,250);
 }
}
if(query.get('qa')==='1')Object.defineProperty(window,'__qa',{value:Object.freeze({
 view:()=>mode==='title'?{phase:'title'}:paused?{...structuredClone(snap),phase:'paused'}:structuredClone(snap),
 project:(x,z)=>render.project(x,z),
 feedback:()=>({...kick}),
 metrics:()=>({frames:frameTrace.map(r=>({...r})),inputs:inputTrace.map(r=>({...r})),renderer:render.stats?.()??{}})
})});
change('title');requestAnimationFrame(loop);
