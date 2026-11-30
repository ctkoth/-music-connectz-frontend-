// How a track's pitch arrows move: by semitone, or from one note of a major or minor scale to the next.
//
// The offsets are measured from the track's OWN key (0 = as recorded), so "Major" steps through the
// notes of a major scale built on wherever the recording started — 0, +2, +4, +5, +7, +9, +11, +12 —
// and "Minor" through the natural minor — 0, +2, +3, +5, +7, +8, +10, +12. Nothing here knows the
// project key: moving a stem to a scale note of ITS key is the same arithmetic whatever the key is.
// Pure, so it runs under plain node.

export const SCALES = {
  semi: { label: "Semitones", steps: null },
  major: { label: "Major", steps: [0, 2, 4, 5, 7, 9, 11] },
  minor: { label: "Minor", steps: [0, 2, 3, 5, 7, 8, 10] },
};

const hundredths = (n) => Math.round(n * 100) / 100;

/** Semitones to a hundredth (0.9 is a real answer: a voice nudged toward a brighter register), inside the tier's range.
 *  Junk is "no change", never NaN into the engine. */
export const clampPitch = (n, range, fallback = 0) => {
  const raw = typeof n === "string" ? n.trim().replace(",", ".") : n;
  const v = hundredths(Number(raw));
  if (raw === "" || raw == null || !Number.isFinite(v)) return fallback;
  return Math.max(-range, Math.min(range, v));
};

/** One arrow press: `dir` is +1 or -1. `fine` moves a tenth of a semitone instead (semitone mode only: a scale
 *  has no notes between its notes). Stays put at the edge of the range rather than wrapping. */
export function stepPitch(current, dir, scale, range, fine = false) {
  const cur = hundredths(Number(current) || 0);
  const steps = SCALES[scale]?.steps;
  let next = hundredths(cur + dir * (fine ? 0.1 : 1));
  if (steps) {
    next = cur;
    // From between two semitones, start at the whole one on the side being left, so +0.9 up is +2 (not a note's neighbour).
    const from = dir > 0 ? Math.floor(cur) : Math.ceil(cur);
    for (let k = 1; k <= 12; k++) {
      const c = from + dir * k;
      if (steps.includes(((c % 12) + 12) % 12)) { next = c; break; }
    }
  }
  // A scale step that would pass the range stays where it is: clamping it would land on a note outside the scale.
  if (Math.abs(next) > range) return cur;
  return next;
}

/** "+2", "-0.9" or "0" — the sign is always shown so an up and a down read differently at a glance. */
export const pitchText = (n) => { const v = hundredths(Number(n) || 0); return v > 0 ? `+${v}` : String(v); };

/** Parts of a semitone are the tier's: Free 0.3, Premium 0.6, StatZ 1.2, either side of zero (server `daw_pitch_tenths`, in tenths so
 *  no float is stored). Whole semitones are never limited by this — only the range is. `cap` null/Infinity = no limit. */
export const fineCap = (tenths) => (tenths === null ? Infinity : Number.isFinite(Number(tenths)) && tenths !== undefined ? Number(tenths) / 10 : 0.3);
export const isFine = (v) => Math.abs(v - Math.round(v)) > 1e-9;
export const fineOk = (v, cap) => !isFine(v) || Math.abs(v) <= cap + 1e-9;
export const fineNote = (cap) => `Parts of a semitone go up to ±${cap} on your plan — whole semitones are not limited by it.`;
