// Synthesised sound effects with WebAudio — no audio files, no network.
// The context is only created after the first user gesture, as browsers ask.

let ctx = null;
let master = null;
export let muted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

function ensure() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return true;
}

function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.2, from = 1200, to = 300, delay = 0, q = 0.8 } = {}) {
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

const SFX = {
  cast: () => noise(0.45, { gain: 0.16, from: 500, to: 2400, q: 1.6 }),
  splash: () => { noise(0.4, { gain: 0.3, from: 1600, to: 350 }); tone(220, 0.18, { gain: 0.06, slideTo: 90 }); },
  nibble: () => tone(880, 0.09, { type: 'triangle', gain: 0.1, slideTo: 660 }),
  bite: () => { tone(1318, 0.16, { type: 'triangle', gain: 0.22 }); tone(1760, 0.22, { type: 'triangle', gain: 0.18, delay: 0.07 }); },
  hook: () => { noise(0.25, { gain: 0.22, from: 900, to: 2400 }); tone(520, 0.14, { gain: 0.12, slideTo: 780 }); },
  reelClick: () => tone(2400, 0.03, { type: 'square', gain: 0.035 }),
  surge: () => noise(0.5, { gain: 0.14, from: 700, to: 220 }),
  snap: () => { noise(0.12, { gain: 0.3, from: 3000, to: 900, q: 2 }); tone(180, 0.3, { gain: 0.14, slideTo: 70, delay: 0.05 }); },
  escape: () => tone(620, 0.35, { type: 'triangle', gain: 0.12, slideTo: 300 }),
  catch: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, { type: 'triangle', gain: 0.16, delay: i * 0.09 })),
  coin: () => { tone(1568, 0.1, { type: 'square', gain: 0.05 }); tone(2093, 0.18, { type: 'square', gain: 0.05, delay: 0.06 }); },
  levelup: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, { type: 'triangle', gain: 0.15, delay: i * 0.1 })),
  buy: () => { tone(988, 0.12, { type: 'triangle', gain: 0.14 }); tone(1318, 0.2, { type: 'triangle', gain: 0.14, delay: 0.08 }); },
  denied: () => tone(196, 0.22, { type: 'sawtooth', gain: 0.07, slideTo: 147 }),
  ui: () => tone(740, 0.07, { type: 'triangle', gain: 0.08 }),
  grade: () => [659, 784, 988, 1318].forEach((f, i) => tone(f, 0.45, { type: 'triangle', gain: 0.15, delay: i * 0.13 })),
};

/** Play a named effect; safe to call before any gesture (it just waits). */
export function play(name) {
  if (muted) return;
  if (!ensure()) return;
  const fn = SFX[name];
  if (fn) fn();
}
