// Tide & Tackle — HUD, meters and panels drawn over the cove. The button
// rectangles live here too, so what main.js clicks is exactly what is drawn.
import { W, H, WATER_Y, CAST_MIN_X, CAST_MAX_X, CASTS_PER_DAY, clamp, lerp, invLerp, FONT, FONT_DISPLAY } from './config.js';
import { SPECIES, RARITIES } from './species.js';
import { UPGRADES, MAX_UPGRADE, upgradePrice, collectionCount } from './world.js';
import { drawFish, roundRect } from './render.js';

const INK = '#f4fbf7';
const MUTED = '#b9d6d2';
const ACCENT = '#ff8a66';
const TEAL = '#39c2a5';
const COIN = '#ffd166';

export function hudButtons() {
  return ['shop', 'mute', 'pause', 'help'].map((id, i) => ({ id, x: W - 58 - (3 - i) * 54, y: 14, w: 46, h: 46 }));
}
export function shopBuyRects() {
  return UPGRADES.map((_, i) => ({ x: 128, y: 196 + i * 92, w: 452, h: 80 }));
}
export function resultsButtons() {
  return [
    { id: 'next', x: 420, y: 566, w: 210, h: 54, label: 'Next Day  →' },
    { id: 'shop', x: 650, y: 566, w: 210, h: 54, label: 'Shop & Log' },
  ];
}
export const titleButton = () => ({ x: 490, y: 560, w: 300, h: 60 });

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 700, font = FONT) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function shadowText(ctx, str, x, y, size, color, align = 'center', weight = 900, font = FONT_DISPLAY) {
  ctx.save();
  ctx.shadowColor = 'rgba(8,30,42,0.55)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  text(ctx, str, x, y, size, color, align, weight, font);
  ctx.restore();
}
function panel(ctx, x, y, w, h, r = 20) {
  ctx.save();
  ctx.shadowColor = 'rgba(6,24,34,0.45)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = 'rgba(15,42,54,0.9)';
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = 'rgba(168,240,220,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();
}
function pill(ctx, x, y, w, h = 40) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(13,38,50,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(168,240,220,0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}
function coinIcon(ctx, x, y, r = 11) {
  ctx.fillStyle = COIN;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c99327';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 3.5, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'c', x, y + 1, r + 2, '#a87414', 'center', 900);
}
function button(ctx, rect, label, hot, primary = false) {
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fillStyle = primary ? (hot ? '#ff9d7d' : ACCENT) : hot ? 'rgba(57,194,165,0.5)' : 'rgba(57,194,165,0.28)';
  ctx.fill();
  ctx.strokeStyle = primary ? '#ffd9c9' : 'rgba(168,240,220,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, 21, primary ? '#40220f' : INK, 'center', 800);
}
const hovered = (ui, r) => ui.mouse.x >= r.x && ui.mouse.x <= r.x + r.w && ui.mouse.y >= r.y && ui.mouse.y <= r.y + r.h;

// Bottom-of-screen hint on a translucent pill, so it stays readable over
// kelp, rocks and sun glitter instead of washing out against the water.
function footerText(ctx, str, y = H - 26) {
  ctx.font = `600 17px ${FONT}`;
  const w = ctx.measureText(str).width + 44;
  pill(ctx, W / 2 - w / 2, y - 19, w, 38);
  text(ctx, str, W / 2, y + 1, 17, INK, 'center', 600);
}

function drawHud(ctx, g, ui) {
  // Coins
  pill(ctx, 16, 14, 132);
  coinIcon(ctx, 42, 34);
  text(ctx, String(g.coins), 62, 35, 22);
  // Day + casts left as bobber dots
  pill(ctx, 160, 14, 238);
  text(ctx, `Day ${g.day}`, 178, 35, 20);
  for (let i = 0; i < CASTS_PER_DAY; i++) {
    const x = 252 + i * 14.5;
    ctx.fillStyle = i < g.castsLeft ? '#e2543e' : 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.arc(x, 34, 5.4, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < g.castsLeft ? '#f6f1e7' : 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(x, 34, 5.4, 0, Math.PI); ctx.fill();
  }
  // Level + XP
  pill(ctx, 410, 14, 212);
  text(ctx, `Lv ${g.level}`, 428, 35, 20, TEAL);
  roundRect(ctx, 486, 27, 118, 13, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fill();
  roundRect(ctx, 486, 27, 118 * clamp(g.xp / g.xpNext, 0, 1), 13, 7);
  ctx.fillStyle = TEAL;
  ctx.fill();
  // Collection
  pill(ctx, 786, 14, 150);
  text(ctx, `Log ${collectionCount(g)}/${SPECIES.length}`, 861, 35, 20, INK, 'center');
  // Daily quest, second row left; ticks over to a check once the bonus is paid
  if (g.quest) {
    const q = g.quest;
    pill(ctx, 16, 62, 352, 36);
    text(ctx, q.done ? `✓ Quest done — +${q.bonus} coins` : `Quest: ${q.label}  ${q.progress}/${q.target} · +${q.bonus}`,
      34, 81, 16, q.done ? TEAL : '#ffe9a8', 'left', 800);
  }
  // Catch streak, second row right, only while it is alive (the catch card
  // shows it too, and the quest popup needs this corner clear)
  if (g.streak >= 2 && g.state !== 'catch') {
    pill(ctx, 786, 62, 150, 36);
    text(ctx, `Streak ×${g.streak}`, 861, 81, 17, '#ffb35c', 'center', 900);
  }
  // Icon buttons
  const icons = { shop: 'SHOP', mute: ui.muted ? '✕♪' : '♪', pause: '❚❚', help: '?' };
  for (const b of hudButtons()) {
    pill(ctx, b.x, b.y, b.w, b.h);
    if (hovered(ui, b)) { roundRect(ctx, b.x, b.y, b.w, b.h, 23); ctx.fillStyle = 'rgba(57,194,165,0.35)'; ctx.fill(); }
    text(ctx, icons[b.id], b.x + b.w / 2, b.y + b.h / 2 + 1, b.id === 'shop' ? 13 : 19, INK, 'center', 800);
  }
}

function drawBanner(ctx, g) {
  if (!g.message) return;
  const m = g.message;
  const a = clamp(Math.min(m.t / 0.18, (m.dur - m.t) / 0.3), 0, 1);
  ctx.save();
  ctx.globalAlpha = a;
  shadowText(ctx, m.title, W / 2, 104, 40, '#ffffff');
  if (m.sub) shadowText(ctx, m.sub, W / 2, 140, 20, '#d9f2ec', 'center', 700, FONT);
  ctx.restore();
}

function drawTitle(ctx, g, ui) {
  const grad = ctx.createLinearGradient(0, 0, 0, 330);
  grad.addColorStop(0, 'rgba(10,34,48,0.46)');
  grad.addColorStop(0.62, 'rgba(10,34,48,0.22)');
  grad.addColorStop(1, 'rgba(10,34,48,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 330);
  shadowText(ctx, 'TIDE & TACKLE', W / 2, 128, 92, '#ffffff');
  shadowText(ctx, 'One dock, ten casts a day, fourteen fish to find.', W / 2, 192, 25, '#ffe9c9', 'center', 700, FONT);
  panel(ctx, 352, 392, 576, 156, 18);
  const lines = [
    'Aim with the mouse — farther water hides rarer fish.',
    'Hold to charge, release in the green to cast true.',
    'Strike on the !, then hold & release to win the reel fight.',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 422 + i * 32, 20, i === 1 ? '#ffe9a8' : INK, 'center', 600));
  if (g.quest) {
    text(ctx, `Daily quest: ${g.quest.label} (+${g.quest.bonus} coins)`, W / 2, 524, 18, TEAL, 'center', 800);
  }
  const btn = titleButton();
  const pulse = 1 + Math.sin(g.t * 3.2) * 0.02;
  ctx.save();
  ctx.translate(btn.x + btn.w / 2, btn.y + btn.h / 2);
  ctx.scale(pulse, pulse);
  ctx.translate(-btn.x - btn.w / 2, -btn.y - btn.h / 2);
  button(ctx, btn, 'Start fishing', hovered(ui, btn), true);
  ctx.restore();
  footerText(ctx, 'Keyboard: Space cast & hook · S shop · H help · M mute · P pause', 652);
}

function drawAim(ctx, g) {
  if (g.state !== 'aim' && g.state !== 'charge') return;
  const x = g.aimX;
  const frac = invLerp(CAST_MIN_X, CAST_MAX_X, x);
  const label = frac < 0.3 ? 'Shallows' : frac < 0.58 ? 'Open water' : frac < 0.85 ? 'Deep channel' : 'The far drop-off';
  ctx.save();
  ctx.strokeStyle = 'rgba(255,233,168,0.95)';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.ellipse(x, WATER_Y + 5, 34 + Math.sin(g.t * 4) * 3, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x, WATER_Y - 34);
  ctx.lineTo(x - 8, WATER_Y - 48);
  ctx.lineTo(x + 8, WATER_Y - 48);
  ctx.closePath();
  ctx.fillStyle = '#ffe9a8';
  ctx.fill();
  pill(ctx, x - 86, WATER_Y - 92, 172, 34);
  text(ctx, label, x, WATER_Y - 74, 17, '#ffe9a8', 'center', 800);
  ctx.restore();
  if (g.state === 'aim') {
    footerText(ctx, 'Move to aim · hold mouse or Space to charge · S for shop & log');
  }
}

function meterFrame(ctx, label) {
  const r = { x: 330, y: 640, w: 620, h: 30 };
  pill(ctx, r.x - 14, r.y - 40, r.w + 28, 92);
  text(ctx, label, W / 2, r.y - 20, 18, MUTED, 'center', 800);
  return r;
}

function drawPower(ctx, g) {
  if (g.state !== 'charge') return;
  const r = meterFrame(ctx, 'CAST POWER — release in the green');
  const needed = invLerp(CAST_MIN_X, CAST_MAX_X, g.aimX) * 100;
  const zone = 6 + g.upgrades.rod * 2;
  roundRect(ctx, r.x, r.y, r.w, r.h, 15);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  const zx = (v) => r.x + (clamp(v, 0, 100) / 100) * r.w;
  ctx.fillStyle = 'rgba(255,209,102,0.55)';
  ctx.fillRect(zx(needed - zone * 2.4), r.y + 3, zx(needed + zone * 2.4) - zx(needed - zone * 2.4), r.h - 6);
  ctx.fillStyle = 'rgba(80,220,150,0.9)';
  ctx.fillRect(zx(needed - zone), r.y + 3, zx(needed + zone) - zx(needed - zone), r.h - 6);
  const nx = zx(g.power);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(nx - 3, r.y - 6, 6, r.h + 12);
  ctx.beginPath();
  ctx.moveTo(nx - 9, r.y - 16); ctx.lineTo(nx + 9, r.y - 16); ctx.lineTo(nx, r.y - 5);
  ctx.closePath(); ctx.fill();
}

function drawReelMeters(ctx, g) {
  if (g.state !== 'reel' || !g.reel || !g.hooked) return;
  const r = g.reel;
  const species = g.hooked.species;
  // Distance progress
  const px = 330; const pw = 620;
  pill(ctx, px - 14, 548, pw + 28, 148);
  text(ctx, `${species.name}  ·  ${RARITIES[species.rarity].label}`, W / 2, 572, 20, RARITIES[species.rarity].color, 'center', 800);
  roundRect(ctx, px, 590, pw, 16, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fill();
  roundRect(ctx, px, 590, pw * (1 - r.dist), 16, 8);
  ctx.fillStyle = TEAL;
  ctx.fill();
  drawFish(ctx, species, px + pw * (1 - r.dist), 598, 52, -1, g.t * 12);
  text(ctx, 'dock', px + 4, 622, 14, MUTED, 'left', 600);
  text(ctx, r.phase === 'surge' ? 'IT SURGES — ease off!' : r.phase === 'warn' ? 'It is about to run…' : r.stamina <= 0 ? 'It is tiring — reel it in!' : 'Hold to reel', W / 2, 622, 18, r.phase === 'surge' ? '#ff9d7d' : INK, 'center', 800);
  // Tension bar with zones
  const ty = 640; const th = 26;
  const zones = [[0, 7, '#e2543e'], [7, 30, '#ffd166'], [30, 78, '#50dc96'], [78, 92, '#ffd166'], [92, 100, '#e2543e']];
  for (const [a, b, color] of zones) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(px + (a / 100) * pw, ty, ((b - a) / 100) * pw, th);
  }
  ctx.globalAlpha = 1;
  roundRect(ctx, px, ty, pw, th, 13);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const nx = px + (r.tension / 100) * pw;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(nx - 3, ty - 7, 6, th + 14);
  ctx.beginPath();
  ctx.moveTo(nx - 9, ty - 18); ctx.lineTo(nx + 9, ty - 18); ctx.lineTo(nx, ty - 7);
  ctx.closePath(); ctx.fill();
  text(ctx, 'SLACK', px + 22, ty + th / 2 + 1, 13, '#5c1a10', 'center', 900);
  text(ctx, 'SAFE', px + pw * 0.54, ty + th / 2 + 1, 14, '#0d3d28', 'center', 900);
  text(ctx, 'SNAP!', px + pw - 26, ty + th / 2 + 1, 13, '#5c1a10', 'center', 900);
  if (r.danger > 0.15) text(ctx, 'LINE ABOUT TO SNAP!', W / 2, 530, 24, '#ff8a66', 'center', 900);
  else if (r.slack > 0.15) text(ctx, 'TOO SLACK — IT WILL SHAKE FREE!', W / 2, 530, 24, '#ffd166', 'center', 900);
}

function drawCatch(ctx, g) {
  if (g.state !== 'catch' || !g.lastCatch) return;
  const c = g.lastCatch;
  const s = c.species;
  const pop = clamp(g.stateT / 0.28, 0, 1);
  const scale = 0.86 + 0.14 * pop;
  ctx.save();
  ctx.translate(W / 2, 356);
  ctx.scale(scale, scale);
  ctx.translate(-W / 2, -356);
  panel(ctx, 356, 128, 568, 456, 24);
  const rarity = RARITIES[s.rarity];
  pill(ctx, 540, 152, 200, 36);
  text(ctx, rarity.label.toUpperCase(), W / 2, 171, 18, rarity.color, 'center', 900);
  if (g.collection[s.id] && g.collection[s.id].count === 1) {
    pill(ctx, 748, 152, 150, 36);
    text(ctx, 'NEW SPECIES!', 823, 171, 15, '#ffe9a8', 'center', 900);
  }
  if (c.trophy) {
    pill(ctx, 382, 152, 130, 36);
    text(ctx, '★ TROPHY', 447, 171, 15, '#ffd166', 'center', 900);
  }
  // Water tank backdrop for the fish portrait
  const tank = ctx.createLinearGradient(0, 204, 0, 392);
  tank.addColorStop(0, 'rgba(64,160,180,0.55)');
  tank.addColorStop(1, 'rgba(18,74,104,0.65)');
  roundRect(ctx, 392, 204, 496, 188, 16);
  ctx.fillStyle = tank;
  ctx.fill();
  ctx.strokeStyle = 'rgba(168,240,220,0.35)';
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    ctx.strokeStyle = 'rgba(220,245,250,0.5)';
    ctx.beginPath();
    ctx.arc(430 + i * 54 + Math.sin(g.t * 2 + i) * 4, 368 - ((g.t * 24 + i * 31) % 140), 3 + (i % 3), 0, Math.PI * 2);
    ctx.stroke();
  }
  drawFish(ctx, s, W / 2, 298 + Math.sin(g.t * 2.4) * 5, 330, 1, g.t * 6);
  shadowText(ctx, s.name, W / 2, 428, 44, '#ffffff');
  text(ctx, `${c.sizeCm} cm   ·   ${c.kg} kg`, W / 2, 466, 22, MUTED, 'center', 700);
  coinIcon(ctx, 520, 502, 13);
  text(ctx, `+${c.coins}`, 542, 503, 26, COIN, 'left', 900);
  text(ctx, `+${c.xp} XP`, 660, 503, 22, TEAL, 'left', 800);
  if (c.streakBonus > 0) {
    text(ctx, `Streak ×${c.streak} · +${c.streakPct}%`, 764, 503, 18, '#ffb35c', 'left', 900);
  }
  text(ctx, s.fact, W / 2, 534, 18, '#d9f2ec', 'center', 600);
  if (g.quest) {
    const q = g.quest;
    text(ctx, q.done ? `Daily quest complete — +${q.bonus} bonus coins` : `Daily quest: ${q.label} (${q.progress}/${q.target})`,
      W / 2, 562, 16, q.done ? TEAL : MUTED, 'center', 800);
  }
  ctx.restore();
  footerText(ctx, 'Click or press Space to keep fishing', 626);
}

function drawShop(ctx, g, ui) {
  if (g.state !== 'shop') return;
  ctx.fillStyle = 'rgba(8,28,40,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 96, 84, 1088, 560, 24);
  shadowText(ctx, 'TACKLE SHOP & FISH LOG', W / 2, 128, 36, '#ffffff', 'center', 900, FONT);
  coinIcon(ctx, 560, 164, 11);
  text(ctx, `${g.coins} coins · Day ${g.day} · Level ${g.level}`, 578, 165, 19, COIN, 'left', 800);
  const rects = shopBuyRects();
  UPGRADES.forEach((def, i) => {
    const r = rects[i];
    const level = g.upgrades[def.id];
    const maxed = level >= MAX_UPGRADE;
    const price = maxed ? 0 : upgradePrice(def, level);
    const afford = !maxed && g.coins >= price;
    roundRect(ctx, r.x, r.y, r.w, r.h, 16);
    ctx.fillStyle = hovered(ui, r) && afford ? 'rgba(57,194,165,0.34)' : 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = afford ? 'rgba(168,240,220,0.55)' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, def.name, r.x + 20, r.y + 26, 22, INK, 'left', 800);
    text(ctx, def.desc, r.x + 20, r.y + 54, 15, MUTED, 'left', 600);
    for (let p = 0; p < MAX_UPGRADE; p++) {
      ctx.fillStyle = p < level ? TEAL : 'rgba(255,255,255,0.2)';
      ctx.beginPath(); ctx.arc(r.x + 300 + p * 22, r.y + 26, 7, 0, Math.PI * 2); ctx.fill();
    }
    if (maxed) text(ctx, 'MAX', r.x + r.w - 20, r.y + 52, 19, TEAL, 'right', 900);
    else {
      coinIcon(ctx, r.x + r.w - 86, r.y + 52, 10);
      text(ctx, String(price), r.x + r.w - 20, r.y + 53, 21, afford ? COIN : '#ff9d7d', 'right', 900);
    }
  });
  // Collection log, two columns
  text(ctx, `Collection ${collectionCount(g)} of ${SPECIES.length}`, 640, 196, 20, '#ffe9a8', 'left', 800);
  SPECIES.forEach((s, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 640 + col * 252;
    const y = 232 + row * 54;
    const entry = g.collection[s.id];
    roundRect(ctx, x, y - 23, 240, 46, 12);
    ctx.fillStyle = entry ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
    ctx.fill();
    drawFish(ctx, s, x + 42, y, 62, 1, g.t * 5 + i, { silhouette: !entry });
    if (entry) {
      text(ctx, s.name, x + 84, y - 9, 15.5, RARITIES[s.rarity].color, 'left', 800);
      text(ctx, `×${entry.count} · best ${entry.bestCm} cm`, x + 84, y + 12, 13.5, MUTED, 'left', 600);
    } else {
      text(ctx, '???', x + 84, y - 9, 15.5, 'rgba(200,220,220,0.55)', 'left', 800);
      text(ctx, RARITIES[s.rarity].label, x + 84, y + 12, 13.5, 'rgba(200,220,220,0.4)', 'left', 600);
    }
  });
  text(ctx, 'Click an upgrade to buy · Esc or S to go back', W / 2, 618, 17, MUTED, 'center', 600);
}

function drawResults(ctx, g, ui) {
  if (g.state !== 'results') return;
  ctx.fillStyle = 'rgba(8,28,40,0.4)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 300, 96, 680, 440, 24);
  shadowText(ctx, `DAY ${g.day} COMPLETE`, W / 2, 146, 38, '#ffffff', 'center', 900, FONT);
  // Grade medallion
  const gradeColor = { S: '#ffd166', A: '#50dc96', B: '#7ec8f7', C: '#ffb35c' }[g.grade] || INK;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath(); ctx.arc(452, 268, 74, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = gradeColor;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(452, 268, 74, 0, Math.PI * 2); ctx.stroke();
  shadowText(ctx, g.grade, 452, 272, 92, gradeColor);
  text(ctx, 'DAY GRADE', 452, 362, 15, MUTED, 'center', 800);
  const s = g.dayStats;
  const rows = [
    ['Fish caught', `${s.caught} of ${CASTS_PER_DAY} casts`],
    ['Coins earned', `${s.coins}`],
    ['Coin purse', `${g.coins}`],
    ['Daily quest', g.quest ? (g.quest.done ? `Done · +${g.quest.bonus}` : `${g.quest.progress}/${g.quest.target}`) : '—'],
    ['Collection', `${collectionCount(g)} of ${SPECIES.length} species`],
    ['Angler level', `${g.level}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 202 + i * 37;
    text(ctx, label, 568, y, 20, MUTED, 'left', 600);
    text(ctx, value, 928, y, 21, INK, 'right', 800);
  });
  if (s.best) {
    roundRect(ctx, 356, 408, 568, 104, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fill();
    drawFish(ctx, s.best.species, 478, 460, 170, 1, g.t * 6);
    text(ctx, 'BEST CATCH', 596, 436, 15, '#ffe9a8', 'left', 900);
    text(ctx, s.best.species.name, 596, 464, 26, RARITIES[s.best.species.rarity].color, 'left', 800);
    text(ctx, `${s.best.sizeCm} cm · ${s.best.kg} kg · ${s.best.coins} coins`, 596, 492, 17, MUTED, 'left', 600);
  } else {
    text(ctx, 'No fish today — the cove keeps its secrets.', W / 2, 460, 20, MUTED, 'center', 600);
  }
  for (const b of resultsButtons()) button(ctx, b, b.label, hovered(ui, b), b.id === 'next');
}

function drawHelpPause(ctx, g) {
  if (!g.help && !g.paused) return;
  ctx.fillStyle = 'rgba(8,28,40,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 330, 110, 620, 500, 24);
  if (g.paused && !g.help) {
    shadowText(ctx, 'PAUSED', W / 2, 300, 56, '#ffffff', 'center', 900, FONT);
    text(ctx, 'Press P or click to keep fishing', W / 2, 360, 20, MUTED, 'center', 600);
    return;
  }
  shadowText(ctx, 'HOW TO FISH', W / 2, 158, 36, '#ffffff', 'center', 900, FONT);
  const lines = [
    ['Aim', 'Mouse, or ← → arrow keys. Farther = rarer fish.'],
    ['Cast', 'Hold mouse / Space to charge, release in the green.'],
    ['Hook', 'Wait for the ! — strike fast for a PERFECT hook.'],
    ['Reel', 'Hold to reel. Keep tension in the green zone:'],
    ['', 'too high snaps the line, too slack shakes the hook.'],
    ['Shop', 'S opens upgrades and your fish log between casts.'],
    ['Quest', 'One daily quest pays a coin bonus. Land fish in a'],
    ['', 'row for a streak bonus, +10% each up to +50%.'],
    ['Day', 'Ten casts from dawn to dusk. Beat your grade!'],
    ['Keys', 'P pause · M mute · H help · R next day (results)'],
  ];
  lines.forEach(([k, v], i) => {
    const y = 208 + i * 38;
    if (k) text(ctx, k, 392, y, 20, '#ffe9a8', 'left', 800);
    text(ctx, v, 500, y, 19, INK, 'left', 600);
  });
  text(ctx, 'Press H or click to close', W / 2, 574, 17, MUTED, 'center', 600);
}

function drawPopups(ctx, g) {
  for (const p of g.popups) {
    const a = 1 - p.life / p.max;
    ctx.save();
    ctx.globalAlpha = a;
    // Pill backdrop first: floating text over clouds or a panel edge was
    // getting lost, so every popup now carries its own contrast.
    ctx.font = `900 24px ${FONT}`;
    const w = ctx.measureText(p.text).width + 40;
    pill(ctx, p.x - w / 2, p.y - 21, w, 42);
    shadowText(ctx, p.text, p.x, p.y + 1, 24, p.color, 'center', 900, FONT);
    ctx.restore();
  }
}

/** HUD + whichever panel the current state calls for. */
export function drawUI(ctx, g, ui) {
  if (g.state !== 'title') drawHud(ctx, g, ui);
  drawAim(ctx, g);
  drawPower(ctx, g);
  drawReelMeters(ctx, g);
  drawCatch(ctx, g);
  drawShop(ctx, g, ui);
  drawResults(ctx, g, ui);
  if (g.state === 'title') drawTitle(ctx, g, ui);
  if (g.state === 'wait') footerText(ctx, 'Watch the bobber… strike on the !');
  if (g.state === 'bite') shadowText(ctx, 'STRIKE!', W / 2, 540, 44, '#ffd166', 'center', 900, FONT);
  drawBanner(ctx, g);
  drawPopups(ctx, g);
  drawHelpPause(ctx, g);
}
