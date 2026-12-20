// Pitch helpers: scientific notation <-> MIDI number <-> frequency, scale steps in a key.

const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACCIDENTAL = { '': 0, n: 0, '#': 1, '##': 2, b: -1, bb: -2 };
const PITCH = /^([A-G])(##|#|bb|b|n)?(-?\d)$/;

/** "Eb4" -> 63. Returns null for anything unreadable. */
export function toMidi(pitch) {
  const m = PITCH.exec(String(pitch ?? ''));
  if (!m) return null;
  return (Number(m[3]) + 1) * 12 + LETTER[m[1]] + ACCIDENTAL[m[2] ?? ''];
}

export const midiToHz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** Pitch classes of the major scale with this many sharps (+) or flats (-). */
export function scaleOf(fifths = 0) {
  const tonic = (((7 * fifths) % 12) + 12) % 12;
  return new Set([0, 2, 4, 5, 7, 9, 11].map((d) => (tonic + d) % 12));
}

/**
 * Move a note by `steps` notes of the scale (negative = down). A note outside the scale first
 * counts the nearest scale note in that direction as one step.
 */
export function moveInScale(midi, steps, fifths = 0) {
  const scale = scaleOf(fifths);
  const dir = Math.sign(steps);
  let left = Math.abs(steps);
  let m = midi;
  while (left > 0) {
    m += dir;
    if (scale.has(((m % 12) + 12) % 12)) left--;
  }
  return m;
}
