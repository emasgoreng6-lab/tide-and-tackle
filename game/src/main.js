// Tide & Tackle — browser bootstrap: canvas scaling, mouse/keyboard input,
// the animation loop and sound dispatch. All rules live in world.js.
import { W, H, CAST_MIN_X, CAST_MAX_X, clamp } from './config.js';
import { createGame, update, press, release, openShop, closeShop, buyUpgrade, startDay } from './world.js';
import { drawScene } from './render.js';
import { drawUI, hudButtons, shopBuyRects, resultsButtons } from './panels.js';
import { setupShot } from './shots.js';
import { play, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 1;
const shot = params.get('shot');
const g = createGame(seed);
if (shot) setupShot(g, shot);

const ui = { mouse: { x: -100, y: -100 }, muted: false };
let viewScale = 1;
let viewX = 0;
let viewY = 0;

function resize() {
  if (shot) {
    canvas.width = W;
    canvas.height = H;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    viewScale = 1; viewX = 0; viewY = 0;
    return;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  viewScale = Math.min(canvas.width / W, canvas.height / H);
  viewX = (canvas.width - W * viewScale) / 2;
  viewY = (canvas.height - H * viewScale) / 2;
}
window.addEventListener('resize', resize);
resize();

function toGame(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (canvas.width / rect.width);
  const py = (event.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - viewX) / viewScale, y: (py - viewY) / viewScale };
}
const inside = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

function toggleMute() {
  ui.muted = !ui.muted;
  setMuted(ui.muted);
}

canvas.addEventListener('pointermove', (event) => {
  const p = toGame(event);
  ui.mouse = p;
  if (g.state === 'aim' || g.state === 'charge') g.aimX = clamp(p.x, CAST_MIN_X, CAST_MAX_X);
});

canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  const p = toGame(event);
  ui.mouse = p;
  if (g.state !== 'title') {
    for (const b of hudButtons()) {
      if (!inside(p, b)) continue;
      if (b.id === 'shop') { if (g.state === 'shop') closeShop(g); else openShop(g); play('ui'); }
      else if (b.id === 'mute') toggleMute();
      else if (b.id === 'pause') { g.paused = !g.paused; play('ui'); }
      else if (b.id === 'help') { g.help = !g.help; play('ui'); }
      return;
    }
  }
  if (g.state === 'shop') {
    const rects = shopBuyRects();
    for (let i = 0; i < rects.length; i++) if (inside(p, rects[i])) { buyUpgrade(g, i); return; }
    return;
  }
  if (g.state === 'results') {
    const shopBtn = resultsButtons().find((b) => b.id === 'shop');
    if (inside(p, shopBtn)) { openShop(g); play('ui'); return; }
  }
  press(g);
});

window.addEventListener('pointerup', () => release(g));
canvas.addEventListener('contextmenu', (event) => event.preventDefault());

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'enter') { event.preventDefault(); press(g); }
  else if (key === 'arrowleft') g.aimX = clamp(g.aimX - 26, CAST_MIN_X, CAST_MAX_X);
  else if (key === 'arrowright') g.aimX = clamp(g.aimX + 26, CAST_MIN_X, CAST_MAX_X);
  else if (key === 's' || key === 'l') { if (g.state === 'shop') closeShop(g); else openShop(g); play('ui'); }
  else if (key === 'm') toggleMute();
  else if (key === 'p') { g.paused = !g.paused; play('ui'); }
  else if (key === 'h') { g.help = !g.help; play('ui'); }
  else if (key === 'escape') {
    if (g.state === 'shop') closeShop(g);
    else if (g.help) g.help = false;
    else g.paused = !g.paused;
  } else if (key === 'r' && g.state === 'results') { g.day++; startDay(g); }
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') release(g);
});

let last = performance.now();
let lastStatus = '';
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(g, dt);
  for (const name of g.events.splice(0)) play(name);
  if (g.status !== lastStatus) {
    lastStatus = g.status;
    statusEl.textContent = g.status;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d2a38';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(viewScale, 0, 0, viewScale, viewX, viewY);
  drawScene(ctx, g);
  drawUI(ctx, g, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
