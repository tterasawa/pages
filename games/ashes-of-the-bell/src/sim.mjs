// A run owns all future-affecting state. No time, input device or renderer dependencies.
import { enemies as species, rooms, gear, roles } from './levels.mjs';

const BOUNDS = { minX:-11, maxX:11, minZ:-9, maxZ:9 };
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi,n));
const distance = (a,b) => Math.hypot(a.x-b.x, a.z-b.z);
const equipped = (p,id) => p.gear.includes(id);
const finite = n => Number.isFinite(n) ? n : 0;
const ROLL_TICKS = 11;
const HIT_WEIGHT = {slash:.7,finisher:1.18,resonance:1.4,flame:1,slam:1.2,sigil:.95,bell:1.3};
const GIVE = {wretch:.29,seer:.27,brute:.117,boss:.026,player:.18};
const RECOIL = [.5,.3,.15,.05];
const hitState = hitMax => ({hit:0,hitMax,hitX:0,hitZ:0,hitWeight:0,kick:0});

function random(r) {
  r.rng = (Math.imul(r.rng,1664525) + 1013904223) >>> 0;
  return r.rng / 4294967296;
}
function draw(r, deck) {
  return deck.splice(Math.floor(random(r)*deck.length),1)[0];
}
function send(r, type, point, extra) {
  r.events.push({type,x:point.x,z:point.z,...extra});
}
function move(body, x, z, margin = .38) {
  body.x = clamp(body.x+x, BOUNDS.minX+margin, BOUNDS.maxX-margin);
  body.z = clamp(body.z+z, BOUNDS.minZ+margin, BOUNDS.maxZ-margin);
}
function direction(input) {
  const x = clamp(finite(input.moveX),-1,1), z = clamp(finite(input.moveZ),-1,1);
  const len = Math.max(1,Math.hypot(x,z));
  return {x:x/len,z:z/len};
}

export function createRun(seed = 1) {
  seed = finite(seed) >>> 0;
  const run = {
    seed, rng:seed, serial:0, tick:0, room:0, wave:0, phase:'playing',
    player:{hp:120,maxHp:120,maxEnergy:100,gear:[],dodgeMax:53,skillMax:240,skillCost:40},
    stats:{kills:0,damage:0,taken:0,roomTicks:0},
    enemies:[], warnings:[], events:[], choices:[],
  };
  startRoom(run);
  return run;
}

function startRoom(r) {
  r.phase = 'playing';
  r.wave = 0;
  r.nextWave = 0;
  r.stats.roomTicks = 0;
  r.exit = r.room === rooms.length-1 ? null : {x:0,z:-7.3,open:false};
  r.choices = [];
  r.warnings = [];
  Object.assign(r.player, {
    x:0,z:4.7,facing:Math.PI,energy:100,dodgeCd:0,dodgeTicks:0,iframes:0,
    attackCd:0,combo:0,comboTime:0,skillCd:0,dodgeDuration:ROLL_TICKS,dashX:0,dashZ:0,...hitState(12),
  });
  send(r,'room',r.player,{room:r.room});
  spawnWave(r);
}

function spawnWave(r) {
  const room = rooms[r.room];
  const alternate = room.alternate?.[r.wave];
  const roster = alternate && random(r) < .5 ? alternate : room.waves[r.wave];
  r.wave++;
  const slots = r.wave === 1 ? [[-3,-2],[3,-2],[-7,-4],[7,-4],[0,-6]] :
    [[-8,-5],[0,-6],[8,-5],[8,1],[6,6],[0,6],[-6,6],[-8,1]];
  // Later waves enter from different sides, never directly under the player.
  const safe = slots.filter(([x,z]) => distance({x,z},r.player) >= 4.9);
  r.enemies = roster.map((kind,i) => {
    const cfg = species[kind];
    const [sx,sz] = kind === 'boss' ? [0,-3.6] :
      r.wave === 1 ? slots[i] : draw(r,safe);
    const x = sx + (random(r)-.5)*.9, z = sz + (random(r)-.5)*.9;
    const maxHp = Math.round(cfg.hp * (kind === 'boss' ? 1 : 1+r.room*.16));
    return {
      id:++r.serial, kind, x,z, radius:cfg.radius, hp:maxHp,maxHp,
      facing:Math.atan2(r.player.x-x,r.player.z-z), stage:1, windup:0, ...hitState(7),
      cooldown:20 + i*12 + Math.floor(random(r)*14), stun:0, pattern:0,
    };
  });
  send(r,'wave',r.player,{wave:r.wave});
}

// Copy only plain, public data. The caller may retain or edit a snapshot safely.
export function observe(r) {
  const {dashX,dashZ,comboTime,kick,...p} = r.player;
  return {
    tick:r.tick, seed:r.seed, phase:r.phase,
    room:r.room, roomName:rooms[r.room].name, roomCount:rooms.length,
    wave:r.wave, waveCount:rooms[r.room].waves.length, nextWave:r.nextWave,
    bounds:{...BOUNDS}, exit:r.exit ? {...r.exit} : null,
    player:{...p,gear:[...p.gear]}, stats:{...r.stats},
    enemies:r.enemies.map(({cooldown,stun,pattern,kick,...enemy}) => enemy),
    warnings:r.warnings.map(({damage,...warning}) => warning),
    choices:r.choices.map(c => ({...c})), events:r.events.map(e => ({...e})),
  };
}

function heal(p, amount) {
  p.hp = Math.min(p.maxHp,p.hp+amount);
}
function recover(r,amount,reason) {
  const p = r.player, before = p.hp;
  heal(p,amount);
  if (p.hp > before) send(r,'heal',p,{amount:p.hp-before,reason});
}
function cancelAttack(r,e) {
  e.windup = 0;
  r.warnings = r.warnings.filter(w => w.source !== e.id);
}

// Contact pose and physical recoil are distinct: telegraphs keep their original
// footprint, while the victim is displaced over four live (never paused) ticks.
function registerHit(r,body,source,amount,kind) {
  const d = distance(body,source);
  const dx = d > 1e-6 ? (body.x-source.x)/d : Math.sin(source.facing);
  const dz = d > 1e-6 ? (body.z-source.z)/d : Math.cos(source.facing);
  const weight = HIT_WEIGHT[kind], knockback = weight*GIVE[body.kind ?? 'player'];
  body.hit = body.hitMax;
  body.hitX = dx;
  body.hitZ = dz;
  body.hitWeight = weight;
  body.kick = knockback;
  send(r,'hit',body,{
    target:body.id ?? 'player', source:source.id ?? 'player', amount, kind,
    dx,dz,weight,knockback,duration:body.hitMax,
  });
}
function recoil(body) {
  const fraction = RECOIL[body.hitMax-body.hit];
  if (!fraction || !body.kick) return;
  move(body,body.hitX*body.kick*fraction,body.hitZ*body.kick*fraction,body.radius);
}

function hurtEnemy(r,e,damage,stun,kind) {
  const amount = Math.min(e.hp,damage);
  e.hp -= amount;
  r.stats.damage += amount;
  registerHit(r,e,r.player,amount,kind);
  if (e.hp === 0) {
    cancelAttack(r,e);
    r.stats.kills++;
    heal(r.player,3);
    send(r,'kill',e,{target:e.id,kind:e.kind});
  } else if (e.kind === 'boss') {
    if (e.stage < 3 && e.hp <= e.maxHp*(3-e.stage)/3) {
      cancelAttack(r,e);
      e.stage++;
      recover(r,45,'bell');
      e.cooldown = 50;
      e.stun = 36;
      e.pattern = 0;
      send(r,'bell',e,{stage:e.stage});
    }
  } else if (!e.windup) {
    // A committed strike stays dangerous; only killing its caster cancels the ring.
    e.stun = Math.max(e.stun,e.kind === 'brute' ? Math.floor(stun/2) : stun);
  }
}

function pulse(r, radius, damage, kind) {
  const p = r.player;
  send(r,'skill',p,{radius,kind});
  for (const e of r.enemies) {
    if (distance(p,e) <= radius+e.radius) hurtEnemy(r,e,damage,11,kind);
  }
}
function swing(r) {
  const p = r.player;
  p.combo = p.comboTime ? p.combo%3 + 1 : 1;
  const heavy = p.combo === 3;
  const spin = heavy && equipped(p,'ember');
  const radius = 2.4, angle = spin ? Math.PI : (heavy ? 116 : 76)*Math.PI/180;
  const attack = [0,13,15,25][p.combo] + (spin ? 18 : 0);
  const damage = Math.round(attack*(equipped(p,'edge') ? 1.3 : 1));
  p.attackCd = [0,17,19,27][p.combo];
  p.comboTime = p.attackCd+28;
  send(r,'attack',p,{combo:p.combo,facing:p.facing,radius,angle});
  let connected = false;
  for (const e of r.enemies) {
    const d = distance(p,e);
    if (d > radius + e.radius) continue;
    const projection = (e.x-p.x)*Math.sin(p.facing) + (e.z-p.z)*Math.cos(p.facing);
    if (!spin && projection < Math.cos(angle)*d) continue;
    connected = true;
    hurtEnemy(r,e,damage,heavy ? 9 : 3,heavy ? 'finisher' : 'slash');
  }
  if (connected) {
    p.energy = Math.min(p.maxEnergy,p.energy+7);
    if (heavy && equipped(p,'leech')) heal(p,3);
  }
}
function aim(r,input,dir,rolling) {
  const p = r.player;
  if (Number.isFinite(input.aimX) && Number.isFinite(input.aimZ)) {
    const x = input.aimX-p.x, z = input.aimZ-p.z;
    if (Math.hypot(x,z)>1e-6) {
      p.facing = Math.atan2(x,z);
      return;
    }
  }
  // No pointer? Roll toward the heading seen immediately before the press.
  // Attack assist and movement steering must never overwrite it on this frame.
  if (rolling) return;
  let target;
  if (input.attack) {
    for (const e of r.enemies) {
      if (!target || distance(p,e)<distance(p,target)) target = e;
    }
  }
  if (target && distance(p,target) >= .05) p.facing = Math.atan2(target.x-p.x,target.z-p.z);
  else if (dir.x || dir.z) p.facing = Math.atan2(dir.x,dir.z);
}
function tickPlayer(r,input) {
  const p = r.player;
  for (const key of ['attackCd','dodgeCd','skillCd','iframes','comboTime','hit']) {
    if (p[key] > 0) p[key]--;
  }
  if (!p.comboTime) p.combo = 0;
  if (r.tick%20 === 0) p.energy = Math.min(p.maxEnergy,p.energy+1);
  const dir = direction(input);
  const rolling = input.dodge && !p.dodgeCd;
  if (!p.dodgeTicks) aim(r,input,dir,rolling);
  if (rolling) {
    p.kick = 0; // A new roll immediately cancels residual push without losing i-frames.
    p.dashX = Math.sin(p.facing);
    p.dashZ = Math.cos(p.facing);
    p.dodgeTicks = ROLL_TICKS;
    p.dodgeCd = p.dodgeMax;
    p.iframes = Math.max(p.iframes,18);
    send(r,'dodge',p,{facing:p.facing,duration:ROLL_TICKS});
  }
  if (p.dodgeTicks) {
    move(p,p.dashX*3.5/ROLL_TICKS,p.dashZ*3.5/ROLL_TICKS);
    if (--p.dodgeTicks === 0 && equipped(p,'flame')) pulse(r,2.4,35,'flame');
    return;
  }
  const speed = equipped(p,'wind') ? .1064 : .095;
  move(p,dir.x*speed,dir.z*speed);
  if (input.skill && !p.skillCd && p.energy >= p.skillCost) {
    p.energy -= p.skillCost;
    p.skillCd = p.skillMax;
    pulse(r,4.2,equipped(p,'echo') ? 90 : 50,'resonance');
  } else if (input.attack && !p.attackCd) {
    swing(r);
  }
}

// Damage uses the exact displayed circle, locked at windup. Overlapping impacts
// can never stack on the player on the same frame.
function impact(r,w) {
  const p = r.player;
  send(r,'impact',w,{kind:w.kind,radius:w.radius,source:w.source});
  if (p.iframes || !p.hp || distance(p,w) > w.radius) return;
  const amount = Math.min(p.hp,Math.round(w.damage*(equipped(p,'coat') ? .75 : 1)));
  p.hp -= amount;
  r.stats.taken += amount;
  p.iframes = 34;
  const caster = r.enemies.find(e => e.id === w.source);
  registerHit(r,p,caster,amount,w.kind);
  if (p.hp === 0) {
    r.phase = 'dead';
    send(r,'dead',p);
  }
}

function warn(r,e,kind,x,z,radius,duration) {
  const w = {
    id:++r.serial,source:e.id,kind,x,z,radius,duration,ticksLeft:duration,
    damage:species[e.kind].damage+(e.kind === 'boss' ? (e.stage-1)*2 : r.room),
  };
  r.warnings.push(w);
  send(r,'windup',w,{kind,radius,source:e.id});
  e.windup = Math.max(e.windup,duration);
}
function toll(r,e) {
  const p = r.player;
  const stage = e.stage;
  const seq = e.pattern++%3;
  const dx = Math.sin(e.facing), dz = Math.cos(e.facing);
  if (seq === 0) {
    // Aimed bell: the flanking echoes leave a safe path through the keeper.
    warn(r,e,'bell',p.x,p.z,2.2,54-stage*3);
    if (stage >= 2) {
      for (const side of [-1,1]) {
        const delay = stage === 3 && side === 1 ? 82 : 61;
        warn(r,e,'bell',p.x+side*dz*3.6,p.z-side*dx*3.6,1.55,delay);
      }
    }
  } else if (seq === 1) {
    // The heavy downswing has a generous windup and a longer opening afterwards.
    warn(r,e,'slam',e.x+dx,e.z+dz,3.25,68-stage*3);
    e.cooldown += 20;
  } else {
    // A delayed second pulse is telegraphed from the outset, never retargeted.
    warn(r,e,'bell',p.x,p.z,1.9,40);
    if (stage >= 2) warn(r,e,'bell',e.x,e.z,2.65,77);
    if (stage === 3) {
      for (const side of [-1,1]) {
        warn(r,e,'sigil',e.x+side*dz*4.4,e.z-side*dx*4.4,1.65,77);
      }
    }
  }
}
function beginAttack(r,e) {
  const p = r.player;
  e.cooldown = species[e.kind].rest + Math.floor(random(r)*12) - 8*(e.stage-1);
  if (e.kind === 'boss') toll(r,e);
  if (e.kind === 'wretch') warn(r,e,'slash',p.x,p.z,1.32,36);
  if (e.kind === 'seer') warn(r,e,'sigil',p.x,p.z,1.84,54);
  if (e.kind === 'brute') {
    const dx = Math.sin(e.facing), dz = Math.cos(e.facing);
    warn(r,e,'slam',e.x+dx*1.15,e.z+dz*1.15,2.35,62);
    // In the inner sanctum a second stomp rolls forward. Its entire path is
    // painted on the floor at the first windup, rewarding a sideways escape.
    if (r.room === 2 && e.pattern++%2 === 0 && r.warnings.length < 5) {
      warn(r,e,'slam',e.x+dx*4.35,e.z+dz*4.35,1.95,96);
    }
  }
}

function tickEnemy(r,e) {
  const p = r.player, cfg = species[e.kind];
  if (e.windup > 0) { e.windup--; return; }
  if (e.cooldown > 0) e.cooldown--;
  if (e.stun > 0) { e.stun--; return; }
  const d = distance(e,p);
  e.facing = Math.atan2(p.x-e.x,p.z-e.z);
  const bossCast = e.kind === 'boss' && e.pattern%3 !== 1 && d <= 8;
  if (!e.cooldown && r.warnings.length < 5 && (d <= cfg.reach || bossCast)) {
    beginAttack(r,e);
    return;
  }
  let pace = d > cfg.reach*.86 ? cfg.speed : 0;
  if (e.kind === 'seer' && d < 3.35) pace = -cfg.speed*.85;
  if (e.kind === 'boss') pace *= 1 + (e.stage-1)*.18;
  move(e,Math.sin(e.facing)*pace/60, Math.cos(e.facing)*pace/60,e.radius);
}

function separate(a,b,min) {
  const d = distance(a,b);
  if (d >= min) return;
  const dx = d ? (a.x-b.x)/d : 1, dz = d ? (a.z-b.z)/d : 0;
  move(a,dx*(min-d),dz*(min-d),a.radius);
}
function tickCombat(r) {
  r.enemies = r.enemies.filter(e => e.hp > 0);
  r.warnings = r.warnings.filter(w => {
    if (--w.ticksLeft > 0) return true;
    impact(r,w);
    return false;
  });
  recoil(r.player);
  if (r.phase === 'dead') return;
  for (const e of r.enemies) {
    recoil(e);
    tickEnemy(r,e);
    if (e.windup) continue;
    for (const other of r.enemies) {
      if (other !== e) separate(e,other,e.radius+other.radius+.12);
    }
    if (!r.player.dodgeTicks) separate(e,r.player,e.radius+.4);
  }
}

function clearWave(r) {
  if (r.nextWave) {
    if (--r.nextWave === 0) spawnWave(r);
    return;
  }
  if (!r.exit) {
    r.phase = 'won';
    send(r,'won',r.player);
    return;
  }
  if (r.wave < rooms[r.room].waves.length) {
    recover(r,30,'wave');
    r.nextWave = 73;
    return;
  }
  if (!r.exit.open) {
    r.exit.open = true;
    send(r,'clear',r.exit);
  }
  if (distance(r.player,r.exit) <= 1.65) {
    r.phase = 'loot';
    r.choices = Object.entries(roles).map(([role,ids]) => {
      const id = draw(r,ids.filter(id => !equipped(r.player,id)));
      return {id,role,...gear[id]};
    });
    send(r,'loot',r.exit);
  }
}
function chooseGear(r,index) {
  if (!Number.isInteger(index) || !r.choices[index-1]) return;
  const p = r.player, id = r.choices[index-1].id;
  p.gear.push(id);
  if (id === 'heart') p.maxHp += 55;
  if (id === 'wind') p.dodgeMax = 37;
  if (id === 'nova') { p.skillMax = 156; p.skillCost = 30; }
  recover(r,p.maxHp,'altar');
  send(r,'gear',p,{id});
  r.room++;
  startRoom(r);
}

// Each call consumes exactly one 60Hz command; loot is a paused decision.
export function step(r, input = {}) {
  r.events = [];
  if (r.phase === 'loot') return chooseGear(r,input.choose);
  if (r.phase !== 'playing') return;
  r.tick++;
  r.stats.roomTicks++;
  for (const e of r.enemies) if (e.hit > 0) e.hit--;
  tickPlayer(r,input);
  tickCombat(r);
  if (r.phase === 'playing' && !r.enemies.length) clearWave(r);
}
