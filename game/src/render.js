// Tide & Tackle — every pixel is drawn here with canvas paths: layered hills,
// a lighthouse, the dock and angler, animated water and fourteen fish whose
// shapes and patterns come from species.js. No images, no fonts, no network.
import { W, H, WATER_Y, DOCK_X, DOCK_Y, clamp, lerp, css, paletteAt, makeRng } from './config.js';
import { ROD_TIP } from './world.js';

// Fixed scenery layout (seeded once) so the cove looks the same every visit.
const deco = makeRng(20261213);
const CLOUDS = Array.from({ length: 9 }, () => ({ x: deco.range(0, W), y: deco.range(36, 210), s: deco.range(0.6, 1.5), v: deco.range(2, 6) }));
const PINES_FAR = Array.from({ length: 46 }, () => ({ x: deco.range(0, W), s: deco.range(0.5, 1.1) }));
const KELP = Array.from({ length: 16 }, () => ({ x: deco.range(360, 1250), h: deco.range(60, 150), phase: deco.range(0, 6) }));
const ROCKS = Array.from({ length: 12 }, () => ({ x: deco.range(340, 1260), r: deco.range(14, 44), squish: deco.range(0.45, 0.7) }));
const BUBBLES = Array.from({ length: 26 }, () => ({ x: deco.range(360, 1250), off: deco.range(0, 260), r: deco.range(1.5, 4), v: deco.range(14, 30) }));
const STARS = Array.from({ length: 70 }, () => ({ x: deco.range(0, W), y: deco.range(10, 300), r: deco.range(0.6, 1.8), tw: deco.range(0, 6) }));
const FIREFLIES = Array.from({ length: 22 }, () => ({ x: deco.range(60, 700), y: deco.range(300, 430), phase: deco.range(0, 6) }));

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function pine(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 1.6 * s, y - 8 * s, 3.2 * s, 9 * s);
  for (let i = 0; i < 3; i++) {
    const wdt = (15 - i * 3.6) * s;
    const top = y - (14 + i * 11) * s;
    ctx.beginPath();
    ctx.moveTo(x - wdt / 2, top + 13 * s);
    ctx.lineTo(x, top);
    ctx.lineTo(x + wdt / 2, top + 13 * s);
    ctx.closePath();
    ctx.fill();
  }
}

function cloud(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, 52 * s, 17 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 34 * s, y + 5 * s, 34 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 36 * s, y + 6 * s, 38 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 4 * s, y - 12 * s, 34 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draw one fish centred at (x, y), `len` pixels nose to tail, facing `dir`
 * (1 right, -1 left). `phase` wags the tail. Silhouette mode is for the log.
 */
export function drawFish(ctx, species, x, y, len, dir, phase, opts = {}) {
  const heightRatio = [0.3, 0.44, 0.26, 0.52][species.shape];
  const hgt = len * heightRatio;
  const wag = Math.sin(phase) * len * 0.07;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  const body = opts.silhouette ? '#33586a' : species.body;
  const belly = opts.silhouette ? '#33586a' : species.belly;
  const fin = opts.silhouette ? '#274655' : species.fin;
  const mark = opts.silhouette ? '#33586a' : species.mark;

  if (species.pattern === 'glow' && !opts.silhouette) {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, len * 0.75);
    glow.addColorStop(0, 'rgba(140,230,255,0.4)');
    glow.addColorStop(1, 'rgba(140,230,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, len * 0.75, 0, Math.PI * 2); ctx.fill();
  }

  // Tail fin
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.34, 0);
  ctx.quadraticCurveTo(-len * 0.52, -hgt * 0.62 + wag, -len * 0.56, -hgt * 0.58 + wag);
  ctx.quadraticCurveTo(-len * 0.47, wag * 0.6, -len * 0.56, hgt * 0.58 + wag);
  ctx.quadraticCurveTo(-len * 0.52, hgt * 0.62 + wag, -len * 0.34, 0);
  ctx.fill();
  // Dorsal fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.22, -hgt * 0.4);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 0.78, len * 0.2, -hgt * 0.42);
  ctx.quadraticCurveTo(0, -hgt * 0.3, -len * 0.22, -hgt * 0.4);
  ctx.fill();

  // Body
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(len * 0.5, 0);
    ctx.bezierCurveTo(len * 0.34, -hgt * 0.55, -len * 0.05, -hgt * 0.58, -len * 0.38, -hgt * 0.12);
    ctx.quadraticCurveTo(-len * 0.44, 0, -len * 0.38, hgt * 0.12);
    ctx.bezierCurveTo(-len * 0.05, hgt * 0.58, len * 0.34, hgt * 0.55, len * 0.5, 0);
    ctx.closePath();
  };
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  bodyPath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Pattern, clipped to the body
  if (!opts.silhouette && species.pattern !== 'plain') {
    ctx.save();
    bodyPath();
    ctx.clip();
    ctx.fillStyle = mark;
    ctx.strokeStyle = mark;
    if (species.pattern === 'stripes') {
      ctx.globalAlpha = 0.5;
      for (let i = 0; i < 3; i++) ctx.fillRect(-len * 0.28 + i * len * 0.17, -hgt * 0.12, len * 0.55, hgt * 0.1);
    } else if (species.pattern === 'bands') {
      ctx.globalAlpha = 0.55;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(-len * 0.26 + i * len * 0.19, 0, len * 0.045, hgt * 0.56, 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.pattern === 'spots') {
      ctx.globalAlpha = 0.6;
      const spots = [[-0.3, -0.18], [-0.16, 0.14], [-0.05, -0.26], [0.06, 0.05], [0.17, -0.16], [0.26, 0.16], [-0.22, 0.3], [0.12, 0.3]];
      for (const [sx, sy] of spots) {
        ctx.beginPath();
        ctx.arc(sx * len, sy * hgt, len * 0.045, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.pattern === 'glow') {
      ctx.fillStyle = '#bdf1ff';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.3 + i * len * 0.13, Math.sin(i * 1.7) * hgt * 0.2, len * 0.032, 0, Math.PI * 2);
        ctx.fill();
      }
      // Lantern stalk
      ctx.strokeStyle = fin;
      ctx.lineWidth = Math.max(1.5, len * 0.02);
      ctx.beginPath();
      ctx.moveTo(len * 0.32, -hgt * 0.42);
      ctx.quadraticCurveTo(len * 0.5, -hgt * 0.85, len * 0.62, -hgt * 0.6);
      ctx.stroke();
      ctx.fillStyle = '#d8f7ff';
      ctx.beginPath(); ctx.arc(len * 0.62, -hgt * 0.58, len * 0.055, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Pectoral fin, gill, eye, mouth, whiskers for the catfish shape
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.ellipse(len * 0.08, hgt * 0.24, len * 0.11, hgt * 0.16, 0.7 + Math.sin(phase) * 0.15, 0, Math.PI * 2);
  ctx.fill();
  if (!opts.silhouette) {
    ctx.strokeStyle = 'rgba(20,40,50,0.35)';
    ctx.lineWidth = Math.max(1.2, len * 0.014);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, hgt * 0.34, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#fdfdf8';
    ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.14, len * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14242e';
    ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.14, len * 0.026, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,40,50,0.55)';
    ctx.beginPath();
    ctx.arc(len * 0.47, hgt * 0.05, len * 0.045, 0.4, 2.2);
    ctx.stroke();
    if (species.id === 'velvet-catfish') {
      ctx.strokeStyle = species.belly;
      ctx.lineWidth = Math.max(1.2, len * 0.016);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.46, hgt * 0.08);
        ctx.quadraticCurveTo(len * 0.62, hgt * (0.08 + 0.22 * s), len * 0.74, hgt * (0.02 + 0.3 * s));
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawSky(ctx, g, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, css(pal.skyTop));
  grad.addColorStop(0.55, css(pal.skyMid));
  grad.addColorStop(1, css(pal.skyLow));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  if (g.dayT > 0.8) {
    const a = (g.dayT - 0.8) / 0.2;
    for (const s of STARS) {
      ctx.fillStyle = `rgba(255,250,230,${a * (0.4 + 0.6 * Math.abs(Math.sin(g.t * 1.4 + s.tw)))})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Sun travelling the day arc
  const sunX = lerp(180, 1100, g.dayT);
  const sunY = 330 - Math.sin(g.dayT * Math.PI) * 235;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  halo.addColorStop(0, css(pal.sun, 0.75));
  halo.addColorStop(0.35, css(pal.sun, 0.28));
  halo.addColorStop(1, css(pal.sun, 0));
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(sunX, sunY, 150, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = css(pal.sun);
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,244,0.9)';
  ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, Math.PI * 2); ctx.fill();

  const cloudColor = g.dayT > 0.78 ? 'rgba(120,90,130,0.55)' : 'rgba(255,252,246,0.88)';
  for (const c of CLOUDS) {
    const x = ((c.x + g.t * c.v) % (W + 260)) - 130;
    // On the title screen, clouds that would drift across the big lettering
    // shrink, rise and fade so the title always reads cleanly.
    const overTitle = g.state === 'title' && x > 190 && x < 1090 && c.y > 52 && c.y < 238;
    if (overTitle) cloud(ctx, x, c.y - 58, c.s * 0.55, 'rgba(255,252,246,0.38)');
    else cloud(ctx, x, c.y, c.s, cloudColor);
  }

  // Birds
  ctx.strokeStyle = 'rgba(30,50,70,0.65)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 280 + g.t * 16) % (W + 120)) - 60;
    const by = 92 + i * 26 + Math.sin(g.t * 1.3 + i * 2) * 7;
    const flap = Math.sin(g.t * 7 + i * 1.7) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 10, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 4, bx + 10, by + flap);
    ctx.stroke();
  }
  return { sunX, sunY };
}

function drawHills(ctx, g, pal) {
  // Far ridge
  ctx.fillStyle = css(pal.hillFar, 0.85);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.lineTo(0, 348);
  ctx.bezierCurveTo(240, 268, 420, 330, 640, 300);
  ctx.bezierCurveTo(860, 272, 1020, 336, 1280, 306);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  for (const p of PINES_FAR) {
    const y = 322 + Math.sin(p.x * 0.004) * 22;
    pine(ctx, p.x, y, p.s * 0.8, css(pal.hillFar));
  }
  // Near shore left + right point
  ctx.fillStyle = css(pal.hillNear);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.lineTo(0, 356);
  ctx.bezierCurveTo(120, 330, 230, 372, 330, 420);
  ctx.lineTo(360, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W, WATER_Y);
  ctx.lineTo(W, 368);
  ctx.bezierCurveTo(1200, 348, 1130, 392, 1085, WATER_Y);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 7; i++) pine(ctx, 26 + i * 34, 368 - i * 2, 1.5 - i * 0.1, css(pal.hillNear));
  for (let i = 0; i < 4; i++) pine(ctx, 1246 - i * 30, 382 + i * 6, 1.15, css(pal.hillNear));
}

function drawLighthouse(ctx, g, pal) {
  const x = 1188;
  const base = WATER_Y - 6;
  ctx.save();
  // Rotating beam once the light fades
  if (g.dayT > 0.72) {
    const a = Math.sin(g.t * 0.55) * 0.5 + Math.PI * 0.96;
    const beam = ctx.createLinearGradient(x, base - 128, x + Math.cos(a) * 420, base - 128 + Math.sin(a) * 420);
    beam.addColorStop(0, 'rgba(255,240,190,0.5)');
    beam.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x, base - 128);
    ctx.lineTo(x + Math.cos(a - 0.09) * 430, base - 128 + Math.sin(a - 0.09) * 430);
    ctx.lineTo(x + Math.cos(a + 0.09) * 430, base - 128 + Math.sin(a + 0.09) * 430);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#5a6b74';
  ctx.beginPath(); ctx.ellipse(x, base, 52, 14, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#e2543e' : '#f6f1e7';
    const y0 = base - i * 24;
    const wBot = 21 - i * 1.6;
    const wTop = 21 - (i + 1) * 1.6;
    ctx.beginPath();
    ctx.moveTo(x - wBot, y0); ctx.lineTo(x + wBot, y0);
    ctx.lineTo(x + wTop, y0 - 24); ctx.lineTo(x - wTop, y0 - 24);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#33424e';
  ctx.fillRect(x - 15, base - 138, 30, 18);
  ctx.fillStyle = g.dayT > 0.72 ? '#ffe9a8' : '#bfe3ec';
  ctx.fillRect(x - 9, base - 134, 18, 11);
  ctx.fillStyle = '#e2543e';
  ctx.beginPath();
  ctx.moveTo(x - 19, base - 138); ctx.lineTo(x, base - 158); ctx.lineTo(x + 19, base - 138);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawCabin(ctx, g) {
  const x = 42;
  const y = 366;
  ctx.save();
  ctx.fillStyle = '#7a5638';
  ctx.fillRect(x, y - 52, 104, 52);
  ctx.fillStyle = '#8d6845';
  for (let i = 0; i < 4; i++) ctx.fillRect(x, y - 52 + i * 13, 104, 3);
  ctx.fillStyle = '#4e3a28';
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 52); ctx.lineTo(x + 52, y - 92); ctx.lineTo(x + 116, y - 52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6b4c30';
  ctx.fillRect(x + 74, y - 88, 14, 30);
  // Chimney smoke
  for (let i = 0; i < 4; i++) {
    const p = (g.t * 0.14 + i * 0.25) % 1;
    ctx.fillStyle = `rgba(240,244,246,${0.4 * (1 - p)})`;
    ctx.beginPath();
    ctx.arc(x + 82 + p * 26 + Math.sin(g.t + i) * 3, y - 94 - p * 44, 5 + p * 11, 0, Math.PI * 2);
    ctx.fill();
  }
  const lit = g.dayT > 0.62;
  ctx.fillStyle = lit ? '#ffd98a' : '#a8ccd8';
  ctx.fillRect(x + 14, y - 40, 24, 24);
  ctx.fillRect(x + 66, y - 40, 24, 24);
  ctx.strokeStyle = '#4e3a28';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 14, y - 40, 24, 24);
  ctx.strokeRect(x + 66, y - 40, 24, 24);
  ctx.beginPath();
  ctx.moveTo(x + 26, y - 40); ctx.lineTo(x + 26, y - 16);
  ctx.moveTo(x + 78, y - 40); ctx.lineTo(x + 78, y - 16);
  ctx.stroke();
  ctx.fillStyle = '#5d422a';
  ctx.fillRect(x + 42, y - 34, 20, 34);
  ctx.restore();
}

function drawWater(ctx, g, pal, sunX) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, css(pal.waterTop, 0.92));
  grad.addColorStop(0.35, css(pal.waterDeep, 0.96));
  grad.addColorStop(1, css(pal.waterDeep));
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // God rays
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const rx = 420 + i * 140 + Math.sin(g.t * 0.4 + i) * 18;
    const ray = ctx.createLinearGradient(rx, WATER_Y, rx + 90, H);
    ray.addColorStop(0, 'rgba(190,240,235,0.13)');
    ray.addColorStop(1, 'rgba(190,240,235,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(rx, WATER_Y); ctx.lineTo(rx + 44, WATER_Y);
    ctx.lineTo(rx + 150, H); ctx.lineTo(rx + 60, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Sandy floor, rocks, kelp
  ctx.fillStyle = 'rgba(214,196,150,0.5)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, 692);
  ctx.bezierCurveTo(360, 668, 760, 700, W, 680);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  for (const r of ROCKS) {
    ctx.fillStyle = 'rgba(70,92,104,0.85)';
    ctx.beginPath();
    ctx.ellipse(r.x, 700 - r.r * r.squish * 0.4, r.r, r.r * r.squish, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,150,158,0.5)';
    ctx.beginPath();
    ctx.ellipse(r.x - r.r * 0.25, 700 - r.r * r.squish * 0.75, r.r * 0.45, r.r * r.squish * 0.4, -0.3, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(52,140,110,0.8)';
  ctx.lineCap = 'round';
  for (const k of KELP) {
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(k.x, 706);
    const sway = Math.sin(g.t * 1.1 + k.phase) * 16;
    ctx.bezierCurveTo(k.x + sway * 0.4, 706 - k.h * 0.4, k.x - sway * 0.6, 706 - k.h * 0.75, k.x + sway, 706 - k.h);
    ctx.stroke();
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = 'rgba(80,175,135,0.75)';
    ctx.beginPath();
    ctx.moveTo(k.x + 9, 706);
    ctx.bezierCurveTo(k.x + 9 - sway * 0.3, 706 - k.h * 0.3, k.x + 9 + sway * 0.5, 706 - k.h * 0.6, k.x + 9 - sway * 0.8, 706 - k.h * 0.8);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(52,140,110,0.8)';
  }
  // Bubbles
  for (const b of BUBBLES) {
    const y = 700 - ((b.off + g.t * b.v) % 250);
    ctx.strokeStyle = 'rgba(220,245,250,0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(b.x + Math.sin(g.t * 2 + b.off) * 4, y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Sun glitter path
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 42; i++) {
    const row = i / 42;
    const y = WATER_Y + 6 + row * 120;
    const spread = 26 + row * 130;
    const x = sunX + Math.sin(i * 12.9898) * spread + Math.sin(g.t * 2.4 + i * 1.7) * 7;
    ctx.fillStyle = `rgba(255,230,170,${0.34 * (1 - row) + 0.06})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 12 + row * 26, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSurface(ctx, g, pal) {
  // Wavelets on the surface line
  ctx.strokeStyle = 'rgba(235,250,252,0.75)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = 330 + i * 37 + Math.sin(g.t * 1.6 + i * 2.3) * 6;
    const y = WATER_Y + 3 + Math.sin(g.t * 2.1 + i * 1.4) * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 9, y - 3.4, x + 18, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(0, WATER_Y - 1, W, 2);
  // Ripples
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(230,250,252,${r.alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawDockAndAngler(ctx, g) {
  // Posts in the water
  ctx.fillStyle = '#5d422a';
  for (const px of [36, 128, 220, 296]) ctx.fillRect(px, DOCK_Y + 8, 13, WATER_Y - DOCK_Y + 56);
  ctx.fillStyle = 'rgba(40,60,70,0.35)';
  for (const px of [36, 128, 220, 296]) ctx.fillRect(px, WATER_Y + 34, 13, 8);
  // Deck planks
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#9a7248' : '#a97e50';
    ctx.fillRect(8 + i * 36, DOCK_Y, 34, 13);
  }
  ctx.fillStyle = '#7a5638';
  ctx.fillRect(8, DOCK_Y + 13, 324, 7);
  // Crate, bucket, lantern post
  ctx.fillStyle = '#8d6845';
  ctx.fillRect(96, DOCK_Y - 34, 38, 34);
  ctx.strokeStyle = '#6b4c30';
  ctx.lineWidth = 3;
  ctx.strokeRect(96, DOCK_Y - 34, 38, 34);
  ctx.beginPath(); ctx.moveTo(96, DOCK_Y - 34); ctx.lineTo(134, DOCK_Y); ctx.moveTo(134, DOCK_Y - 34); ctx.lineTo(96, DOCK_Y); ctx.stroke();
  ctx.fillStyle = '#4e7d8c';
  ctx.beginPath();
  ctx.moveTo(150, DOCK_Y - 26); ctx.lineTo(182, DOCK_Y - 26); ctx.lineTo(178, DOCK_Y); ctx.lineTo(154, DOCK_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#bfe3ec';
  ctx.beginPath(); ctx.ellipse(166, DOCK_Y - 26, 16, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a3a2a';
  ctx.fillRect(316, DOCK_Y - 88, 7, 88);
  ctx.fillRect(300, DOCK_Y - 92, 34, 6);
  const lanternGlow = g.dayT > 0.6 ? 0.85 : 0.25;
  const lg = ctx.createRadialGradient(310, DOCK_Y - 72, 2, 310, DOCK_Y - 72, 52);
  lg.addColorStop(0, `rgba(255,214,140,${lanternGlow})`);
  lg.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(310, DOCK_Y - 72, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#33424e';
  ctx.fillRect(301, DOCK_Y - 86, 18, 26);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(305, DOCK_Y - 81, 10, 16);

  // --- The angler ---
  const ax = 252;
  const ay = DOCK_Y;
  const lean = g.rodBend * 7;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.fillStyle = 'rgba(30,50,60,0.3)';
  ctx.beginPath(); ctx.ellipse(6, 3, 34, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Boots and legs
  ctx.fillStyle = '#37474f';
  ctx.fillRect(-13, -46, 11, 40);
  ctx.fillRect(4, -46, 11, 40);
  ctx.fillStyle = '#263238';
  ctx.fillRect(-16, -8, 17, 8);
  ctx.fillRect(3, -8, 18, 8);
  // Jacket
  ctx.fillStyle = '#d96f4e';
  roundRect(ctx, -17 + lean * 0.4, -96, 36, 56, 11);
  ctx.fill();
  ctx.fillStyle = '#c25a3a';
  ctx.fillRect(-17 + lean * 0.4, -58, 36, 8);
  ctx.fillStyle = '#f2d492';
  ctx.fillRect(-2 + lean * 0.4, -96, 5, 56);
  // Head, beard, hat
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(2 + lean, -112, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8d6e63';
  ctx.beginPath(); ctx.arc(7 + lean, -104, 10, 0.2, 2.4); ctx.fill();
  ctx.fillStyle = '#2e6f6a';
  ctx.beginPath(); ctx.ellipse(2 + lean, -124, 24, 6, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(2 + lean, -126, 14, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2d492';
  ctx.fillRect(-12 + lean, -129, 28, 4);
  // Arms to the rod grip
  ctx.strokeStyle = '#d96f4e';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(12 + lean * 0.5, -88);
  ctx.quadraticCurveTo(34, -84, 46, -76);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(8 + lean * 0.5, -78);
  ctx.quadraticCurveTo(28, -70, 40, -66);
  ctx.stroke();
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(47, -76, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(41, -65, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Rod: grip at the hands, tip bends toward the water under load
  const grip = { x: ax + 44, y: ay - 72 };
  const tip = { x: ROD_TIP.x + g.rodBend * 26, y: ROD_TIP.y + g.rodBend * 44 };
  const mid = { x: lerp(grip.x, tip.x, 0.55), y: lerp(grip.y, tip.y, 0.55) - 16 + g.rodBend * 30 };
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 22, grip.y + 13);
  ctx.lineTo(grip.x, grip.y);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8d6e63';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(grip.x, grip.y);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y);
  ctx.stroke();
  // Reel spool
  ctx.fillStyle = '#90a4ae';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 9, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#546e7a';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 9, 3, 0, Math.PI * 2); ctx.fill();
  return tip;
}

function drawLineAndBobber(ctx, g, tip) {
  const b = g.bobber;
  const inWater = ['wait', 'bite', 'reel'].includes(g.state);
  if (g.state === 'title' || g.state === 'aim' || g.state === 'charge' || g.state === 'shop' || g.state === 'results') {
    // Idle line dangling from the tip with the bobber resting
    const sway = Math.sin(g.t * 1.6) * 5;
    ctx.strokeStyle = 'rgba(240,248,250,0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 8 + sway, tip.y + 44, tip.x + 4 + sway, tip.y + 82);
    ctx.stroke();
    drawBobber(ctx, tip.x + 4 + sway, tip.y + 86, 0);
    return;
  }
  const tension = g.state === 'reel' && g.reel ? g.reel.tension : 20;
  // During the fight the line runs rod-tip to the fish's mouth (not its
  // centre), pulled nearly straight by the tension and trembling on a surge.
  let endX = b.x;
  let endY = b.y - 4;
  if (g.state === 'reel' && g.reel && g.hooked) {
    const r = g.reel;
    const len = 84 + g.hooked.species.rarity * 15;
    const dir = r.phase === 'surge' ? 1 : -1;
    let mx = dir * len * 0.47;
    let my = len * 0.02;
    if (r.jumpT >= 0) { // match the rotation drawScene gives a jumping fish
      const a = dir * (r.jumpT - 0.5) * 1.5;
      const rx = mx * Math.cos(a) - my * Math.sin(a);
      my = mx * Math.sin(a) + my * Math.cos(a);
      mx = rx;
    }
    endX = r.fishX + mx;
    endY = r.fishY + my;
  }
  const sag = g.state === 'fly' ? 26 : clamp(30 - tension * 0.42, 0, 30);
  const surging = g.state === 'reel' && g.reel && g.reel.phase === 'surge';
  const vib = surging ? Math.sin(g.t * 58) * 2.6 : tension > 62 ? Math.sin(g.t * 55) * (tension - 62) * 0.05 : 0;
  const midX = lerp(tip.x, endX, 0.5);
  const midY = lerp(tip.y, endY, 0.5) + sag + vib;
  // Dark underlay first, then the pale line on top: readable against sky,
  // hills and water alike, which a single hairline never was.
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(10,40,55,0.55)';
  ctx.lineWidth = g.state === 'reel' ? 3.6 : 3;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.stroke();
  ctx.strokeStyle = tension > 88 ? 'rgba(255,150,130,0.98)' : 'rgba(248,252,252,0.97)';
  ctx.lineWidth = g.state === 'reel' ? 2.1 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.stroke();
  if (g.state === 'reel') { // the hook itself, glinting at the mouth
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(endX, endY, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,10,0.8)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(endX, endY, 3.4, 0, Math.PI * 2); ctx.stroke();
  }
  if (inWater && g.state !== 'reel') drawBobber(ctx, b.x, b.y, b.dip);
  if (g.state === 'fly') drawBobber(ctx, b.x, b.y, 0);
}

function drawBobber(ctx, x, y, dip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(y * 0.1) * 0.08 + dip * 0.3);
  ctx.fillStyle = '#f6f1e7';
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e2543e';
  ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-1.6, -17, 3.2, 10);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(0, -18, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Water streaming off a leaping fish: a curtain of droplets falling back to
// the surface plus a splash crown where it left the water, so the fish never
// looks like it is floating disconnected in mid-air. Positions come from a
// fixed hash of the index (rendering must not consume the game RNG).
function drawLeapDrops(ctx, g) {
  const r = g.reel;
  if (!r || r.jumpT < 0) return;
  const hash = (i, salt) => {
    const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  for (let i = 0; i < 26; i++) {
    const fall = (hash(i, 1) + g.t * (0.55 + hash(i, 2) * 0.5)) % 1;
    const x = r.fishX + (hash(i, 3) - 0.5) * 120 + Math.sin(g.t * 9 + i) * 3;
    const y = r.fishY + 12 + fall * Math.max(10, WATER_Y - r.fishY - 14);
    ctx.fillStyle = `rgba(215,244,252,${0.9 * (1 - fall * 0.55)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 1.8 + hash(i, 4) * 1.8, 3 + hash(i, 5) * 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Splash crown on the surface directly under the fish
  ctx.strokeStyle = 'rgba(235,250,252,0.9)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (let i = -3; i <= 3; i++) {
    const bx = r.fishX + i * 17;
    const hgt = 20 - Math.abs(i) * 3.4 + Math.sin(g.t * 16 + i * 1.8) * 3;
    ctx.beginPath();
    ctx.moveTo(bx, WATER_Y + 3);
    ctx.quadraticCurveTo(bx + i * 4, WATER_Y - hgt, bx + i * 8, WATER_Y - hgt * 0.42);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(235,250,252,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(r.fishX, WATER_Y + 5, 74 + Math.sin(g.t * 7) * 7, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawParticles(ctx, g) {
  for (const p of g.particles) {
    const a = 1 - p.life / p.max;
    ctx.fillStyle = `rgba(${p.color},${a})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (p.kind === 'spark' ? a : 1), 0, Math.PI * 2);
    ctx.fill();
  }
  // Drifting petals / leaves
  for (let i = 0; i < 12; i++) {
    const x = ((i * 173 + g.t * 22) % (W + 60)) - 30;
    const y = 300 + Math.sin(g.t * 0.9 + i * 2.1) * 46 + (i % 4) * 22;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(g.t * 1.4 + i);
    ctx.fillStyle = g.dayT > 0.75 ? 'rgba(240,190,160,0.8)' : 'rgba(250,220,190,0.85)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (g.dayT > 0.74) {
    const a = (g.dayT - 0.74) / 0.26;
    for (const f of FIREFLIES) {
      const x = f.x + Math.sin(g.t * 0.7 + f.phase) * 26;
      const y = f.y + Math.cos(g.t * 0.9 + f.phase * 2) * 14;
      const blink = Math.max(0, Math.sin(g.t * 2.2 + f.phase * 3));
      ctx.fillStyle = `rgba(255,240,170,${a * blink * 0.9})`;
      ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }
}

/** The full cove scene for the current game state. */
export function drawScene(ctx, g) {
  const pal = paletteAt(g.dayT);
  ctx.save();
  if (g.shake > 0) ctx.translate(Math.sin(g.t * 70) * g.shake * 9, Math.cos(g.t * 63) * g.shake * 6);
  const { sunX } = drawSky(ctx, g, pal);
  drawHills(ctx, g, pal);
  drawLighthouse(ctx, g, pal);
  drawCabin(ctx, g);
  drawWater(ctx, g, pal, sunX);

  // Ambient fish under the surface
  for (const f of g.ambient) {
    const dir = f.vx >= 0 ? 1 : -1;
    drawFish(ctx, f.species, f.x, f.y + Math.sin(f.phase * 0.6) * 6, 64 * f.scale, dir, f.phase, { alpha: 0.82 });
  }
  // The fish that is coming for the bait / on the line
  if ((g.state === 'wait' || g.state === 'bite') && g.hooked) {
    const dir = g.hooked.x <= g.bobber.x ? 1 : -1;
    const len = 74 + g.hooked.species.rarity * 13;
    drawFish(ctx, g.hooked.species, g.hooked.x, g.hooked.y, len, dir, g.hooked.phase);
  }
  if (g.state === 'reel' && g.hooked && g.reel) {
    const r = g.reel;
    const len = 84 + g.hooked.species.rarity * 15;
    const dir = r.phase === 'surge' ? 1 : -1;
    ctx.save();
    if (r.jumpT >= 0) {
      ctx.translate(r.fishX, r.fishY);
      ctx.rotate(dir * (r.jumpT - 0.5) * 1.5);
      ctx.translate(-r.fishX, -r.fishY);
    }
    drawFish(ctx, g.hooked.species, r.fishX, r.fishY, len, dir, g.t * (r.phase === 'surge' ? 22 : 11));
    ctx.restore();
    drawLeapDrops(ctx, g);
  }

  drawSurface(ctx, g, pal);
  const tip = drawDockAndAngler(ctx, g);
  drawLineAndBobber(ctx, g, tip);
  drawParticles(ctx, g);

  // Bite alert
  if (g.state === 'bite') {
    const bx = g.bobber.x;
    const by = WATER_Y - 64 + Math.sin(g.t * 14) * 4;
    ctx.fillStyle = '#e2543e';
    ctx.beginPath(); ctx.arc(bx, by, 21, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx, by, 27, -Math.PI / 2, -Math.PI / 2 + (1 - g.biteT / 0.95) * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 30px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', bx, by + 1);
  }
  ctx.restore();
}
