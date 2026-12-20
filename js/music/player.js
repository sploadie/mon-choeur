// Plays parts of a performance with the browser's built-in audio (Web Audio), no samples.
// One player for the whole app: starting a new playback stops the previous one.
//
// Usage (inside a tap handler, so iPhone Safari lets sound start):
//   await audio.unlock();
//   const h = audio.play({ perf, startQ, endQ, voices: [{ notes, gain, pan, timbre }], speed });
//   h.done.then(...); audio.stop();

import { midiToHz } from './pitch.js';

export const TIMBRES = {
  // Her voice: brighter, in front.
  mine: { type: 'triangle', cutoff: 3400, octave: 0.12, level: 0.22 },
  // The other voices: soft, organ-like.
  other: { type: 'sine', cutoff: 1600, octave: 0.3, level: 0.2 },
  // Single notes to compare (first-note exercise).
  probe: { type: 'triangle', cutoff: 3000, octave: 0.15, level: 0.3 },
};

let ctx = null;
let master = null;
let current = null; // { bus, timers, raf, resolve, stopped }

function context() {
  if (ctx) return ctx;
  const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!AC) return null;
  try {
    // Let sound play with the silent switch on (Safari 17+); ignored elsewhere.
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch { /* not supported */ }
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 4;
  master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(comp);
  comp.connect(ctx.destination);
  return ctx;
}

export const isSupported = () => !!(globalThis.AudioContext ?? globalThis.webkitAudioContext);

/** Call from a tap. Resolves true when sound can play. */
async function unlock() {
  const c = context();
  if (!c) return false;
  try {
    if (c.state !== 'running') await c.resume();
    // A silent tick: older iOS only unlocks after something actually plays.
    const buf = c.createBuffer(1, 1, 22050);
    const src = c.createBufferSource();
    src.buffer = buf;
    src.connect(c.destination);
    src.start(0);
  } catch {
    return false;
  }
  return c.state === 'running';
}

function tone(c, dest, midi, t0, t1, timbre, gain = 1) {
  const freq = midiToHz(midi);
  const peak = timbre.level * gain;
  if (peak <= 0.0001 || t1 <= t0) return;
  const env = c.createGain();
  const attack = Math.min(0.03, (t1 - t0) / 3);
  const release = Math.min(0.09, (t1 - t0) / 2);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(peak, t0 + attack);
  env.gain.setTargetAtTime(peak * 0.75, t0 + attack, 0.15);
  env.gain.setValueAtTime(peak * 0.75, Math.max(t0 + attack, t1 - release));
  env.gain.linearRampToValueAtTime(0, t1);
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = timbre.cutoff;
  filter.connect(env);
  env.connect(dest);
  const main = c.createOscillator();
  main.type = timbre.type;
  main.frequency.value = freq;
  main.connect(filter);
  main.start(t0);
  main.stop(t1 + 0.05);
  if (timbre.octave > 0) {
    const sub = c.createOscillator();
    const subGain = c.createGain();
    sub.type = 'sine';
    sub.frequency.value = freq * 2;
    subGain.gain.value = timbre.octave;
    sub.connect(subGain);
    subGain.connect(filter);
    sub.start(t0);
    sub.stop(t1 + 0.05);
  }
}

function click(c, dest, t, accent) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(accent ? 0.35 : 0.22, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  g.connect(dest);
  const o = c.createOscillator();
  o.type = 'sine';
  o.frequency.value = accent ? 1320 : 990;
  o.connect(g);
  o.start(t);
  o.stop(t + 0.07);
}

function stop() {
  if (!current) return;
  const cur = current;
  current = null;
  cur.stopped = true;
  cur.timers.forEach(clearTimeout);
  if (cur.raf) cancelAnimationFrame(cur.raf);
  if (ctx) {
    const now = ctx.currentTime;
    cur.bus.gain.cancelScheduledValues(now);
    cur.bus.gain.setValueAtTime(cur.bus.gain.value, now);
    cur.bus.gain.linearRampToValueAtTime(0, now + 0.05);
    setTimeout(() => cur.bus.disconnect(), 120);
  }
  cur.resolve(false);
}

/**
 * @param {object} o
 * @param {ReturnType<import('./timeline.js').buildPerformance>} o.perf
 * @param {number} o.startQ  @param {number} o.endQ
 * @param {{notes: object[], gain?: number, pan?: number, timbre?: object}[]} o.voices
 * @param {number} [o.speed=1]       0.5–1
 * @param {boolean} [o.countIn=false] one measure of clicks first
 * @param {boolean} [o.loop=false]
 * @param {(writtenSeconds: number) => void} [o.onTick]  position in the song, at written tempo
 * @returns {{ done: Promise<boolean>, startAt: number, countInBeats: number[] } | null}
 *          done resolves true at the natural end, false if stopped. startAt and countInBeats are
 *          in AudioContext time (for tap scoring).
 */
function play(o) {
  stop();
  const c = context();
  if (!c) return null;
  const speed = Math.min(1.5, Math.max(0.3, o.speed ?? 1));
  const { perf } = o;
  const s0 = perf.seconds(o.startQ);
  const span = (perf.seconds(o.endQ) - s0) / speed;
  const bus = c.createGain();
  bus.connect(master);
  let resolve;
  const done = new Promise((r) => { resolve = r; });
  const cur = { bus, timers: [], raf: 0, resolve, stopped: false };
  current = cur;

  let t = c.currentTime + 0.12;
  const countInBeats = [];
  if (o.countIn) {
    const inst = perf.instances.find((i) => i.startQ + i.lengthQ > o.startQ + 1e-9) ?? perf.instances[0];
    const beats = inst?.time?.beats ?? 4;
    const beatQ = 4 / (inst?.time?.beatType ?? 4);
    const beatSec = (perf.seconds(o.startQ + beatQ) - s0) / speed || 0.6;
    for (let b = 0; b < beats; b++) {
      click(c, bus, t + b * beatSec, b === 0);
      countInBeats.push(t + b * beatSec);
    }
    t += beats * beatSec;
  }
  const startAt = t;

  for (const v of o.voices) {
    const gain = v.gain ?? 1;
    if (gain <= 0) continue;
    let dest = bus;
    if (v.pan && c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = v.pan;
      p.connect(bus);
      dest = p;
    }
    for (const n of v.notes) {
      if (n.endQ <= o.startQ + 1e-9 || n.startQ >= o.endQ - 1e-9) continue;
      const a = (perf.seconds(Math.max(n.startQ, o.startQ)) - s0) / speed;
      const b = (perf.seconds(Math.min(n.endQ, o.endQ)) - s0) / speed;
      tone(c, dest, n.midi, startAt + a, startAt + b - 0.015, v.timbre ?? TIMBRES.other, gain);
    }
  }

  if (o.onTick && typeof requestAnimationFrame === 'function') {
    const frame = () => {
      if (cur.stopped) return;
      const elapsed = c.currentTime - startAt;
      o.onTick(elapsed < 0 ? null : s0 + Math.min(elapsed, span) * speed);
      cur.raf = requestAnimationFrame(frame);
    };
    cur.raf = requestAnimationFrame(frame);
  }

  const endMs = (startAt + span - c.currentTime) * 1000 + 150;
  cur.timers.push(setTimeout(() => {
    if (cur.stopped) return;
    if (o.loop) {
      const next = play(o);
      next?.done.then(resolve);
      return;
    }
    if (current === cur) current = null;
    if (cur.raf) cancelAnimationFrame(cur.raf);
    o.onTick?.(null);
    setTimeout(() => bus.disconnect(), 200);
    resolve(true);
  }, endMs));

  return { done, startAt, countInBeats, span };
}

/** One note, for comparing choices. */
function playNote(midi, seconds = 1.2) {
  stop();
  const c = context();
  if (!c) return;
  const bus = c.createGain();
  bus.connect(master);
  let resolve;
  const done = new Promise((r) => { resolve = r; });
  current = { bus, timers: [], raf: 0, resolve, stopped: false };
  const t = c.currentTime + 0.05;
  tone(c, bus, midi, t, t + seconds, TIMBRES.probe);
  current.timers.push(setTimeout(() => {
    current = null;
    resolve(true);
  }, seconds * 1000 + 100));
  return done;
}

const now = () => (ctx ? ctx.currentTime : 0);
const isPlaying = () => !!current;

export const audio = { unlock, play, playNote, stop, now, isPlaying, isSupported };
