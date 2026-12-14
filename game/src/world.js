// Tide & Tackle — the whole game simulation. No DOM, no canvas: main.js feeds
// it input and render.js draws it, which also lets the logic run headless.
import { W, WATER_Y, DOCK_X, CAST_MIN_X, CAST_MAX_X, CASTS_PER_DAY, clamp, lerp, invLerp, makeRng } from './config.js';
import { SPECIES, rollSpecies, rollCatch } from './species.js';

export const UPGRADES = [
  { id: 'rod', name: 'Carbon Rod', desc: 'Wider perfect-cast zone, longer hook window', base: 60 },
  { id: 'reel', name: 'Swift Reel', desc: 'Reel fish in faster', base: 55 },
  { id: 'bait', name: 'Golden Bait', desc: 'Fish bite sooner, rarer species visit', base: 50 },
  { id: 'line', name: 'Braided Line', desc: 'Line survives high tension longer', base: 55 },
];
export const MAX_UPGRADE = 5;
export const upgradePrice = (def, level) => Math.round(def.base * Math.pow(1.75, level));

const ROD_TIP = { x: DOCK_X + 96, y: 318 };

// One quest per day, picked deterministically from the run seed + day number
// so ?seed= runs (and screenshots) always offer the same quest. The bonus is
// paid exactly once, the moment the target is reached.
const QUESTS = [
  { type: 'rare', label: 'Catch 2 Rare+ fish', target: 2, bonus: 80 },
  { type: 'coins', label: 'Earn 300 coins today', target: 300, bonus: 60 },
  { type: 'new', label: 'Catch a new species', target: 1, bonus: 70 },
];
export function makeQuest(seed, day) {
  const idx = (((seed >>> 0) * 31 + day * 17) % QUESTS.length + QUESTS.length) % QUESTS.length;
  return { ...QUESTS[idx], progress: 0, done: false, paid: false };
}

export function createGame(seed = 1) {
  const rng = makeRng(seed);
  const g = {
    rng, seed, t: 0, state: 'title', stateT: 0, paused: false, help: false,
    day: 1, dayT: 0.16, castsLeft: CASTS_PER_DAY,
    quest: makeQuest(seed, 1), streak: 0,
    coins: 40, level: 1, xp: 0, xpNext: 60,
    upgrades: { rod: 0, reel: 0, bait: 0, line: 0 },
    collection: {}, totalCaught: 0,
    dayStats: { caught: 0, coins: 0, best: null },
    aimX: 820, holding: false, power: 0, powerDir: 1, castGrade: '',
    bobber: { x: ROD_TIP.x, y: ROD_TIP.y, landX: 820, flyT: 0, flyDur: 1, dip: 0 },
    hooked: null, biteIn: 0, nibbleAt: [], biteT: 0, hookGrade: '',
    reel: null, lastCatch: null, grade: '',
    ambient: [], particles: [], ripples: [], popups: [],
    message: null, events: [], status: 'Tide and Tackle. Press Space or click to start the day.',
    shopReturn: 'aim', shopSel: 0, rodBend: 0, shake: 0,
  };
  for (let i = 0; i < 10; i++) {
    g.ambient.push({
      x: rng.range(360, 1240), y: rng.range(492, 662),
      vx: rng.pick([-1, 1]) * rng.range(14, 34),
      species: SPECIES[rng.int(0, 6)], phase: rng.range(0, 6.28), scale: rng.range(0.5, 0.95),
    });
  }
  return g;
}

const say = (g, text) => { g.status = text; };
const emit = (g, name) => g.events.push(name);
function banner(g, title, sub = '', dur = 1.6) { g.message = { title, sub, t: 0, dur }; }
function popup(g, x, y, text, color = '#ffe9a8') { g.popups.push({ x, y, text, color, life: 0, max: 1.5 }); }
function splash(g, x, y, n = 26, power = 1) {
  for (let i = 0; i < n; i++) {
    const a = g.rng.range(-Math.PI * 0.85, -Math.PI * 0.15);
    const sp = g.rng.range(60, 240) * power;
    g.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: g.rng.range(0.4, 0.9), size: g.rng.range(1.6, 3.6), color: '210,240,250', grav: 620, kind: 'drop' });
  }
  g.ripples.push({ x, y: WATER_Y + 4, r: 6, alpha: 0.75 });
  g.ripples.push({ x, y: WATER_Y + 7, r: 2, alpha: 0.55 });
}
function sparkle(g, x, y, n = 30) {
  for (let i = 0; i < n; i++) {
    const a = g.rng.range(0, Math.PI * 2);
    const sp = g.rng.range(30, 170);
    g.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0, max: g.rng.range(0.6, 1.3), size: g.rng.range(1.8, 4), color: g.rng.pick(['255,233,168', '255,183,140', '168,240,220']), grav: 130, kind: 'spark' });
  }
}

export function setState(g, state) { g.state = state; g.stateT = 0; }

export function startDay(g) {
  g.castsLeft = CASTS_PER_DAY;
  g.dayT = 0.07;
  g.dayStats = { caught: 0, coins: 0, best: null };
  g.lastCatch = null;
  g.streak = 0;
  g.quest = makeQuest(g.seed, g.day);
  // A finished log can never catch a "new" species — swap in the coins quest.
  if (g.quest.type === 'new' && collectionCount(g) >= SPECIES.length) {
    g.quest = { ...QUESTS[1], progress: 0, done: false, paid: false };
  }
  setState(g, 'aim');
  banner(g, `Day ${g.day}`, `Daily quest: ${g.quest.label} (+${g.quest.bonus} coins)`, 2.6);
  say(g, `Day ${g.day}. ${g.castsLeft} casts. Daily quest: ${g.quest.label} for ${g.quest.bonus} bonus coins. Aim with the mouse, hold to charge, release to cast.`);
}

function endCast(g) {
  g.hooked = null;
  g.reel = null;
  if (g.castsLeft > 0) {
    setState(g, 'aim');
    say(g, `${g.castsLeft} casts left. Aim and hold to charge your next cast.`);
  } else {
    const s = g.dayStats;
    const score = s.coins + s.caught * 15 + (s.best ? s.best.species.rarity * 45 : 0);
    // Thresholds include streak + quest income, so a flawless day still has
    // to find genuinely rare fish to earn the S.
    g.grade = score >= 850 ? 'S' : score >= 540 ? 'A' : score >= 300 ? 'B' : 'C';
    setState(g, 'results');
    emit(g, 'grade');
    say(g, `Day ${g.day} over. Caught ${s.caught} fish, earned ${s.coins} coins. Grade ${g.grade}.`);
  }
}

function doCast(g) {
  const needed = invLerp(CAST_MIN_X, CAST_MAX_X, g.aimX) * 100;
  const err = g.power - needed;
  const zone = 6 + g.upgrades.rod * 2;
  g.castGrade = Math.abs(err) <= zone ? 'Perfect cast!' : Math.abs(err) <= zone * 2.4 ? 'Good cast' : err > 0 ? 'Too much power' : 'A little short';
  g.bobber.landX = clamp(g.aimX + err * 3.4, CAST_MIN_X - 60, CAST_MAX_X + 70);
  g.bobber.flyT = 0;
  g.bobber.flyDur = 0.75 + Math.abs(g.bobber.landX - ROD_TIP.x) / 1400;
  g.castsLeft--;
  g.dayT = 0.07 + (1 - g.castsLeft / CASTS_PER_DAY) * 0.9;
  setState(g, 'fly');
  emit(g, 'cast');
  say(g, `${g.castGrade} The bobber is flying.`);
}

function landBobber(g) {
  const b = g.bobber;
  b.x = b.landX; b.y = WATER_Y;
  splash(g, b.x, WATER_Y, 30, 1);
  emit(g, 'splash');
  const distFrac = invLerp(CAST_MIN_X, CAST_MAX_X, b.landX);
  const species = rollSpecies(g.rng, g.upgrades.bait / MAX_UPGRADE, distFrac, g.dayT);
  g.hooked = { species, x: clamp(b.landX + g.rng.pick([-1, 1]) * g.rng.range(180, 320), 380, 1220), y: WATER_Y + g.rng.range(70, 150), phase: g.rng.range(0, 6) };
  g.biteIn = g.rng.range(2.4, 6.2) / (1 + g.upgrades.bait * 0.2);
  g.nibbleAt = [];
  let t = g.rng.range(0.7, 1.4);
  while (t < g.biteIn - 0.5) { g.nibbleAt.push(t); t += g.rng.range(0.8, 1.6); }
  setState(g, 'wait');
  banner(g, g.castGrade, 'Wait for the bite…', 1.3);
  say(g, 'Bobber landed. Wait for the exclamation mark, then click or press Space to hook.');
}

function startReel(g) {
  const s = g.hooked.species;
  const dist = clamp(invLerp(CAST_MIN_X, CAST_MAX_X, g.bobber.landX), 0.3, 1)
    - (g.hookGrade === 'PERFECT' ? 0.14 : g.hookGrade === 'LATE' ? -0.05 : 0);
  g.reel = {
    dist: clamp(dist, 0.2, 1), tension: 34, stamina: 1,
    phase: 'calm', phaseT: 0, phaseDur: g.rng.range(1.4, 2.2),
    danger: 0, slack: 0, jumpT: -1, clickT: 0,
    fishX: g.bobber.landX, fishY: WATER_Y + 60,
  };
  setState(g, 'reel');
  emit(g, 'hook');
  splash(g, g.bobber.landX, WATER_Y, 20, 0.9);
  banner(g, `${g.hookGrade} HOOK!`, 'Hold to reel — keep tension in the green', 1.5);
  say(g, `${g.hookGrade} hook on a ${s.name}. Hold to reel, release when it surges. Keep the tension needle in the green.`);
}

function landFish(g) {
  const caught = rollCatch(g.rng, g.hooked.species);
  const isNewSpecies = !g.collection[caught.species.id];
  // Catch streak: every fish landed in a row adds +10% coins, capped at +50%.
  // The first fish of a streak pays face value; the second pays +10%, and so
  // on. Losing a fish (snap, slack, missed or spooked) resets it to zero.
  g.streak++;
  const streakPct = Math.min(0.5, Math.max(0, (g.streak - 1) * 0.1));
  caught.baseCoins = caught.coins;
  caught.streak = g.streak;
  caught.streakPct = Math.round(streakPct * 100);
  caught.streakBonus = Math.round(caught.baseCoins * streakPct);
  caught.coins += caught.streakBonus;
  caught.questBonus = 0;
  g.lastCatch = caught;
  g.coins += caught.coins;
  g.totalCaught++;
  g.dayStats.caught++;
  g.dayStats.coins += caught.coins;
  if (!g.dayStats.best || caught.coins > g.dayStats.best.coins) g.dayStats.best = caught;
  // Daily quest progress; the bonus lands once, on the completing catch.
  const q = g.quest;
  if (q && !q.done) {
    if (q.type === 'rare' && caught.species.rarity >= 2) q.progress++;
    else if (q.type === 'coins') q.progress = Math.min(q.target, q.progress + caught.coins);
    else if (q.type === 'new' && isNewSpecies) q.progress = q.target;
    if (q.progress >= q.target && !q.paid) {
      q.done = true;
      q.paid = true;
      caught.questBonus = q.bonus;
      g.coins += q.bonus;
      g.dayStats.coins += q.bonus;
      popup(g, 640, 100, `Daily quest complete!  +${q.bonus} coins`, '#a8f0dc');
      emit(g, 'levelup');
    }
  }
  const entry = g.collection[caught.species.id] || { count: 0, bestCm: 0 };
  entry.count++;
  entry.bestCm = Math.max(entry.bestCm, caught.sizeCm);
  g.collection[caught.species.id] = entry;
  g.xp += caught.xp;
  while (g.xp >= g.xpNext) {
    g.xp -= g.xpNext;
    g.level++;
    g.xpNext = Math.round(60 * Math.pow(g.level, 1.35));
    const bonus = 25 * g.level;
    g.coins += bonus;
    popup(g, 640, 150, `LEVEL ${g.level}!  +${bonus} coins`, '#a8f0dc');
    emit(g, 'levelup');
  }
  splash(g, DOCK_X + 60, WATER_Y, 34, 1.15);
  sparkle(g, 640, 300, caught.species.rarity >= 2 ? 46 : 26);
  // No floating "+coins" popup here: the catch card already shows the payout,
  // and a second copy drifting over the panel only fights the artwork.
  emit(g, 'catch');
  setTimeoutSafeCoin(g);
  setState(g, 'catch');
  say(g, `Caught a ${caught.species.name}, ${caught.sizeCm} centimetres, worth ${caught.coins} coins${caught.streakBonus ? ` including a ${caught.streakPct} percent streak bonus` : ''}${caught.questBonus ? `. Daily quest complete, plus ${caught.questBonus} bonus coins` : ''}. Click to continue.`);
}
function setTimeoutSafeCoin(g) { g.coinAt = g.t + 0.55; }

function loseFish(g, how) {
  g.streak = 0; // a lost fish breaks the coin streak, however it got away
  if (how === 'snap') { emit(g, 'snap'); banner(g, 'The line snapped!', 'Ease off when the tension needle climbs', 1.9); }
  else if (how === 'slack') { emit(g, 'escape'); banner(g, 'It shook the hook!', 'Keep some tension on the line', 1.9); }
  else if (how === 'missed') { emit(g, 'escape'); banner(g, 'Too slow…', 'Hook the moment you see the !', 1.7); }
  else { banner(g, 'Spooked it', 'Wait for the bite before you strike', 1.7); }
  say(g, g.message.title);
  g.shake = how === 'snap' ? 0.35 : 0.15;
  endCast(g);
}

/** Primary button / Space pressed. */
export function press(g) {
  emit(g, 'ui');
  if (g.help) { g.help = false; return; }
  if (g.paused) { g.paused = false; return; }
  g.holding = true;
  if (g.state === 'title') startDay(g);
  else if (g.state === 'aim') { g.power = 0; g.powerDir = 1; setState(g, 'charge'); }
  else if (g.state === 'wait') loseFish(g, 'spooked');
  else if (g.state === 'bite') {
    const perfectWindow = 0.3 + g.upgrades.rod * 0.035;
    g.hookGrade = g.biteT <= perfectWindow ? 'PERFECT' : g.biteT <= 0.62 ? 'GOOD' : 'LATE';
    startReel(g);
  } else if (g.state === 'catch' && g.stateT > 0.45) endCast(g);
  else if (g.state === 'results' && g.stateT > 0.4) { g.day++; startDay(g); }
}

/** Primary button / Space released. */
export function release(g) {
  g.holding = false;
  if (g.state === 'charge' && !g.paused && !g.help) doCast(g);
}

export function openShop(g) {
  if (g.state === 'aim' || g.state === 'results' || g.state === 'title') {
    g.shopReturn = g.state;
    setState(g, 'shop');
    say(g, `Shop. You have ${g.coins} coins. Choose an upgrade, or press Escape to go back.`);
  }
}
export function closeShop(g) { setState(g, g.shopReturn === 'shop' ? 'aim' : g.shopReturn); }

export function buyUpgrade(g, index) {
  const def = UPGRADES[index];
  const level = g.upgrades[def.id];
  if (level >= MAX_UPGRADE) { emit(g, 'denied'); return false; }
  const price = upgradePrice(def, level);
  if (g.coins < price) { emit(g, 'denied'); banner(g, 'Not enough coins', `You need ${price - g.coins} more`, 1.2); return false; }
  g.coins -= price;
  g.upgrades[def.id]++;
  emit(g, 'buy');
  popup(g, 640, 180, `${def.name} Lv ${g.upgrades[def.id]}`, '#a8f0dc');
  say(g, `Bought ${def.name} level ${g.upgrades[def.id]} for ${price} coins.`);
  return true;
}

function updateReel(g, dt) {
  const r = g.reel;
  const s = g.hooked.species;
  const tired = r.stamina <= 0;
  r.phaseT += dt;
  if (r.phaseT >= r.phaseDur) {
    r.phaseT = 0;
    if (r.phase === 'calm') { r.phase = 'warn'; r.phaseDur = 0.55; }
    else if (r.phase === 'warn') {
      r.phase = 'surge'; r.phaseDur = g.rng.range(0.85, 1.45) * (tired ? 0.6 : 1);
      emit(g, 'surge');
      if (g.rng.chance(0.55)) { r.jumpT = 0; splash(g, r.fishX, WATER_Y, 22, 1); emit(g, 'splash'); }
    } else { r.phase = 'calm'; r.phaseDur = g.rng.range(1.5, 2.6) * (tired ? 1.7 : 1); }
  }
  const surging = r.phase === 'surge';
  const strength = s.strength * (tired ? 0.55 : 1);
  if (g.holding) {
    r.tension += (surging ? 64 : 30) * (0.62 + strength * 0.75) * dt;
    const speed = (0.082 + g.upgrades.reel * 0.017) * (1.12 - r.tension / 170) * (surging ? 0.35 : 1);
    r.dist -= Math.max(0.012, speed) * dt;
    r.stamina -= dt * 0.055 * (1.35 - strength * 0.55);
    r.clickT -= dt;
    if (r.clickT <= 0) { r.clickT = 0.09; emit(g, 'reelClick'); }
    if (g.rng.chance(dt * 6)) g.ripples.push({ x: r.fishX, y: WATER_Y + 5, r: 4, alpha: 0.5 });
  } else {
    r.tension -= 58 * dt;
    if (surging) r.dist += 0.05 * (0.4 + strength) * dt;
    r.stamina -= dt * 0.012;
  }
  r.tension = clamp(r.tension, 0, 100);
  r.dist = clamp(r.dist, 0, 1);
  r.stamina = clamp(r.stamina, 0, 1);
  if (r.tension > 92) r.danger += dt * ((r.tension - 92) / 8) * (1.2 - g.upgrades.line * 0.15);
  else r.danger = Math.max(0, r.danger - dt * 1.6);
  if (r.tension < 7 && surging) r.slack += dt * 0.85;
  else r.slack = Math.max(0, r.slack - dt * 1.4);
  r.fishX = lerp(DOCK_X + 64, g.bobber.landX, r.dist);
  if (r.jumpT >= 0) {
    r.jumpT += dt / 0.62;
    r.fishY = WATER_Y - Math.sin(Math.min(1, r.jumpT) * Math.PI) * 74;
    if (r.jumpT >= 1) { r.jumpT = -1; splash(g, r.fishX, WATER_Y, 18, 0.85); }
  } else {
    r.fishY = WATER_Y + 44 + Math.sin(g.t * 3.1) * 12 + (surging ? Math.sin(g.t * 17) * 5 : 0);
  }
  g.rodBend = lerp(g.rodBend, 0.25 + r.tension / 115, dt * 7);
  if (r.danger >= 1) loseFish(g, 'snap');
  else if (r.slack >= 1) loseFish(g, 'slack');
  else if (r.dist <= 0.015) landFish(g);
}

export function update(g, dt) {
  if (g.paused || g.help) return;
  g.t += dt;
  g.stateT += dt;
  g.shake = Math.max(0, g.shake - dt);
  if (g.message) { g.message.t += dt; if (g.message.t > g.message.dur) g.message = null; }
  if (g.coinAt && g.t >= g.coinAt) { g.coinAt = 0; emit(g, 'coin'); }

  for (const f of g.ambient) {
    f.x += f.vx * dt;
    f.phase += dt * 4;
    if (f.x > 1260) { f.x = 1260; f.vx = -Math.abs(f.vx); }
    if (f.x < 350) { f.x = 350; f.vx = Math.abs(f.vx); }
  }
  g.particles = g.particles.filter((p) => {
    p.life += dt;
    p.vy += p.grav * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    return p.life < p.max;
  });
  g.ripples = g.ripples.filter((r) => { r.r += dt * 46; r.alpha -= dt * 0.55; return r.alpha > 0.02; });
  g.popups = g.popups.filter((p) => { p.life += dt; p.y -= dt * 34; return p.life < p.max; });

  const b = g.bobber;
  switch (g.state) {
    case 'charge': {
      g.power += g.powerDir * dt * 96;
      if (g.power >= 100) { g.power = 100; g.powerDir = -1; }
      if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
      g.rodBend = lerp(g.rodBend, 0.12 + g.power / 320, dt * 8);
      break;
    }
    case 'fly': {
      b.flyT += dt / b.flyDur;
      const t = Math.min(1, b.flyT);
      b.x = lerp(ROD_TIP.x, b.landX, t);
      b.y = lerp(ROD_TIP.y, WATER_Y, t) - Math.sin(t * Math.PI) * (120 + Math.abs(b.landX - ROD_TIP.x) * 0.16);
      g.rodBend = lerp(g.rodBend, 0.05, dt * 6);
      if (b.flyT >= 1) landBobber(g);
      break;
    }
    case 'wait': {
      b.dip = Math.max(0, b.dip - dt * 2.4);
      b.y = WATER_Y + Math.sin(g.t * 2.2) * 2.4 + b.dip * 7;
      const h = g.hooked;
      h.phase += dt * 5;
      h.x = lerp(h.x, b.x + Math.sin(g.t * 0.9) * 26, dt * 0.85);
      h.y = lerp(h.y, WATER_Y + 58 + Math.sin(g.t * 1.7) * 9, dt * 0.9);
      while (g.nibbleAt.length && g.stateT >= g.nibbleAt[0]) {
        g.nibbleAt.shift();
        b.dip = 1;
        g.ripples.push({ x: b.x, y: WATER_Y + 4, r: 5, alpha: 0.6 });
        emit(g, 'nibble');
      }
      if (g.stateT >= g.biteIn) {
        g.biteT = 0;
        setState(g, 'bite');
        emit(g, 'bite');
        splash(g, b.x, WATER_Y, 12, 0.65);
        say(g, 'Bite! Click or press Space now to hook it!');
      }
      break;
    }
    case 'bite': {
      g.biteT += dt;
      b.y = WATER_Y + 9 + Math.sin(g.t * 26) * 2.5;
      if (g.biteT > 0.95) loseFish(g, 'missed');
      break;
    }
    case 'reel': updateReel(g, dt); break;
    case 'aim': case 'title': case 'catch': case 'results': case 'shop':
      g.rodBend = lerp(g.rodBend, g.state === 'catch' ? 0.3 : 0.07, dt * 5);
      break;
    default: break;
  }
  if (g.state === 'wait' || g.state === 'bite') { /* bobber handled above */ }
  else if (g.state !== 'fly' && g.state !== 'reel') { b.x = ROD_TIP.x; b.y = ROD_TIP.y; }
  if (g.state === 'reel' && g.reel) { b.x = g.reel.fishX; b.y = g.reel.fishY; }
}

export const collectionCount = (g) => Object.keys(g.collection).length;
export { ROD_TIP };
