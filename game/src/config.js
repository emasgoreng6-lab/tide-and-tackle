// Tide & Tackle — shared constants, tiny math helpers and a seeded RNG.
// The whole game is drawn on one 1280x720 logical canvas; everything in the
// world and the renderer speaks in these coordinates.

export const W = 1280;
export const H = 720;
export const WATER_Y = 438;          // the surface line
export const DOCK_X = 292;           // end of the dock the angler stands on
export const DOCK_Y = 404;           // deck height
export const CAST_MIN_X = 430;       // nearest spot a bobber can land
export const CAST_MAX_X = 1170;      // farthest spot a bobber can land
export const CASTS_PER_DAY = 10;

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
export const easeOut = (t) => 1 - (1 - t) * (1 - t) * (1 - t);
export const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** Deterministic RNG (mulberry32) so ?seed= runs and screenshots repeat. */
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + next() * (hi - lo);
  next.int = (lo, hi) => Math.floor(next.range(lo, hi + 1));
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  next.chance = (p) => next() < p;
  return next;
}

/** Mix two [r,g,b] colours; t=0 gives a, t=1 gives b. */
export function mix(a, b, t) {
  return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];
}
export const css = (c, alpha = 1) => `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;

// Sky / water palettes for the day arc: dawn -> morning -> afternoon -> dusk.
export const DAY_STOPS = [
  { t: 0.0, skyTop: [64, 92, 140], skyMid: [238, 166, 120], skyLow: [252, 214, 160], sun: [255, 196, 110], waterTop: [46, 128, 142], waterDeep: [16, 66, 92], hillFar: [96, 128, 140], hillNear: [52, 96, 96] },
  { t: 0.3, skyTop: [62, 142, 205], skyMid: [140, 205, 232], skyLow: [214, 242, 240], sun: [255, 240, 190], waterTop: [42, 158, 170], waterDeep: [14, 84, 112], hillFar: [110, 168, 168], hillNear: [58, 122, 106] },
  { t: 0.62, skyTop: [66, 132, 198], skyMid: [150, 196, 226], skyLow: [246, 226, 178], sun: [255, 226, 150], waterTop: [40, 146, 164], waterDeep: [15, 78, 108], hillFar: [104, 152, 152], hillNear: [54, 112, 100] },
  { t: 0.85, skyTop: [74, 74, 140], skyMid: [226, 122, 96], skyLow: [252, 186, 116], sun: [255, 158, 84], waterTop: [52, 116, 140], waterDeep: [18, 58, 92], hillFar: [92, 104, 132], hillNear: [46, 82, 92] },
  { t: 1.0, skyTop: [34, 42, 92], skyMid: [120, 76, 120], skyLow: [232, 128, 96], sun: [255, 128, 80], waterTop: [36, 88, 120], waterDeep: [12, 44, 78], hillFar: [62, 76, 112], hillNear: [34, 64, 82] },
];

/** Interpolated palette for a moment of the day (0 = dawn, 1 = dusk). */
export function paletteAt(dayT) {
  const t = clamp(dayT, 0, 1);
  let i = 0;
  while (i < DAY_STOPS.length - 2 && t > DAY_STOPS[i + 1].t) i++;
  const a = DAY_STOPS[i];
  const b = DAY_STOPS[i + 1];
  const f = invLerp(a.t, b.t, t);
  const out = {};
  for (const key of Object.keys(a)) if (key !== 't') out[key] = mix(a[key], b[key], f);
  return out;
}

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';
