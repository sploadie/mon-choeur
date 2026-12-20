// Small seeded random generator so an exercise can be reproduced (tests, resume).

export function hashString(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const makeRng = (seed) => mulberry32(typeof seed === 'string' ? hashString(seed) : seed);

export function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Shuffle, but never return the original order when it can be avoided. */
export function shuffleChanged(list, rng) {
  if (list.length < 2) return [...list];
  for (let tries = 0; tries < 8; tries++) {
    const s = shuffle(list, rng);
    if (s.some((v, i) => v !== list[i])) return s;
  }
  return [...list.slice(1), list[0]];
}

export const pick = (list, rng) => list[Math.floor(rng() * list.length)];
