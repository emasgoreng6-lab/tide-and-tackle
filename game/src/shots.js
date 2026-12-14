// Deterministic screenshot setups: ?shot=title|reel|catch|results&seed=1
// Each one puts the real game into a rich mid-play state and freezes the
// clock, so the frame a screenshot captures is the same every time.
import { WATER_Y, DOCK_X } from './config.js';
import { speciesById } from './species.js';
import { setState, makeQuest } from './world.js';

function fillCollection(g, entries) {
  for (const [id, count, bestCm] of entries) g.collection[id] = { count, bestCm };
}
function splashParticles(g, x, y, n) {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x: x + g.rng.range(-46, 46), y: y + g.rng.range(-8, 2),
      vx: g.rng.range(-90, 90), vy: g.rng.range(-230, -60),
      life: g.rng.range(0.05, 0.3), max: 0.9, size: g.rng.range(1.8, 3.8),
      color: '210,240,250', grav: 620, kind: 'drop',
    });
  }
  g.ripples.push({ x, y: WATER_Y + 5, r: 52, alpha: 0.6 });
  g.ripples.push({ x, y: WATER_Y + 8, r: 96, alpha: 0.4 });
}

export function setupShot(g, name) {
  g.t = 14.35;
  g.message = null;
  if (name === 'title') {
    g.dayT = 0.3;
    setState(g, 'title');
  } else if (name === 'reel') {
    g.day = 3; g.dayT = 0.52; g.castsLeft = 4; g.coins = 486;
    g.quest = makeQuest(g.seed, g.day);
    g.quest.progress = Math.min(186, g.quest.target - 1);
    g.streak = 3;
    g.level = 4; g.xp = 96; g.xpNext = 164;
    g.upgrades = { rod: 2, reel: 2, bait: 1, line: 1 };
    fillCollection(g, [['sunny-perch', 6, 27], ['reed-carp', 3, 48], ['copper-chub', 2, 38], ['moonlit-mullet', 1, 44], ['willow-pike', 1, 71], ['aurora-trout', 1, 52]]);
    g.hooked = { species: speciesById('storm-sturgeon'), x: 760, y: WATER_Y + 50, phase: 2 };
    g.bobber.landX = 980;
    g.reel = {
      dist: 0.44, tension: 57, stamina: 0.62, phase: 'surge', phaseT: 0.4, phaseDur: 1.2,
      danger: 0, slack: 0, jumpT: 0.42, clickT: 0,
      fishX: 0, fishY: 0,
    };
    g.reel.fishX = DOCK_X + 64 + (980 - DOCK_X - 64) * 0.44;
    g.reel.fishY = WATER_Y - 68;
    g.rodBend = 0.78;
    splashParticles(g, g.reel.fishX, WATER_Y, 34);
    setState(g, 'reel');
  } else if (name === 'catch') {
    g.day = 2; g.dayT = 0.68; g.castsLeft = 3; g.coins = 612;
    g.level = 4; g.xp = 120; g.xpNext = 164;
    g.upgrades = { rod: 1, reel: 2, bait: 2, line: 1 };
    fillCollection(g, [['sunny-perch', 5, 26], ['mud-minnow', 4, 15], ['reed-carp', 2, 44], ['pebble-dace', 3, 21], ['copper-chub', 2, 36], ['willow-pike', 1, 66], ['golden-arowana', 1, 82.4]]);
    // Day 2's quest is "catch a new species" — this arowana just completed it,
    // as the fourth fish of a streak (+20% on its 238 base coins = 286).
    g.quest = makeQuest(g.seed, g.day);
    g.quest.progress = g.quest.target;
    g.quest.done = true;
    g.quest.paid = true;
    g.streak = 4;
    g.lastCatch = {
      species: speciesById('golden-arowana'), sizeCm: 82.4, kg: 6.16,
      baseCoins: 238, streak: 4, streakPct: 20, streakBonus: 48,
      coins: 286, xp: 128, trophy: true, questBonus: g.quest.bonus,
    };
    for (let i = 0; i < 36; i++) {
      g.particles.push({
        x: 640 + g.rng.range(-260, 260), y: 300 + g.rng.range(-150, 150),
        vx: g.rng.range(-30, 30), vy: g.rng.range(-46, -8),
        life: g.rng.range(0, 0.5), max: 1.2, size: g.rng.range(2, 4.2),
        color: g.rng.pick(['255,233,168', '255,183,140', '168,240,220']), grav: 60, kind: 'spark',
      });
    }
    g.popups.push({ x: 640, y: 100, text: `Daily quest complete!  +${g.quest.bonus} coins`, color: '#a8f0dc', life: 0.2, max: 1.5 });
    setState(g, 'catch');
    g.stateT = 0.8;
  } else if (name === 'results') {
    g.day = 4; g.dayT = 0.93; g.castsLeft = 0; g.coins = 733;
    g.level = 5; g.xp = 58; g.xpNext = 211;
    g.upgrades = { rod: 2, reel: 3, bait: 2, line: 2 };
    fillCollection(g, [['sunny-perch', 9, 28], ['mud-minnow', 6, 16], ['reed-carp', 4, 51], ['pebble-dace', 5, 23], ['copper-chub', 3, 40], ['moonlit-mullet', 2, 47], ['willow-pike', 2, 78], ['aurora-trout', 1, 54], ['coral-snapper', 1, 49]]);
    g.quest = makeQuest(g.seed, g.day);
    g.quest.progress = g.quest.target;
    g.quest.done = true;
    g.quest.paid = true;
    g.dayStats = {
      caught: 8, coins: 412,
      best: { species: speciesById('aurora-trout'), sizeCm: 54.2, kg: 1.75, coins: 104, xp: 48, trophy: false },
    };
    g.grade = 'A';
    setState(g, 'results');
    g.stateT = 1;
  }
  return g;
}
