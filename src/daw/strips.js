// Chord strips — FormulaWon's Smart Instruments (GarageBand's chord strips). One strip per chord of a key; tap a strip and the chord plays, and
// while recording the taps become a chord progression, snapped to the beat, that renders as a keys (and optional bass) part under the
// member's chosen style. The theory is pure and tested; the sound is the Songwriter's synth and the Session Players' parts.
import { chordAt, MODES } from "./chords.js";

/** The seven chords of a key in order, one per strip: { degree, name, roman, notes, root }. */
export function stripChords(keyIndex, mode) {
  const m = MODES[mode] ? mode : "major";
  return [1, 2, 3, 4, 5, 6, 7].map((degree) => ({ degree, ...chordAt(keyIndex, m, degree) }));
}

/**
 * Taps ({ ms, degree }) as chord events in beats from the first tap's bar-less start: each tap is snapped to the nearest `quant` beats (1 = a beat), taps on the
 * same snapped beat keep only the last (a double tap is one chord), and the list is sorted. `startMs` is when recording began.
 */
export function eventsFromTaps(taps, { bpm, startMs = 0, quant = 1 } = {}) {
  if (!Array.isArray(taps) || !(bpm > 0)) return [];
  const q = quant > 0 ? quant : 1;
  const by = new Map();
  for (const t of taps) {
    if (!t || !Number.isInteger(t.degree) || t.degree < 1 || t.degree > 7 || !Number.isFinite(t.ms)) continue;
    const at = Math.max(0, Math.round((((t.ms - startMs) / 1000) * bpm / 60) / q) * q);
    by.set(at, t.degree);
  }
  return [...by.entries()].sort((a, b) => a[0] - b[0]).map(([at, degree]) => ({ at, degree }));
}

/** Give each event its length: until the next one, and the last runs to the end of its bar (at least one beat). Whole beats, so a part plays cleanly. */
export function withLengths(events, beatsPerBar = 4) {
  return events.map((e, i) => {
    const next = events[i + 1];
    const len = next ? next.at - e.at : Math.max(1, beatsPerBar - (e.at % beatsPerBar));
    return { ...e, len: Math.max(1, Math.round(len)) };
  });
}

/** The whole take's length in beats, rounded up to a bar, so it loops and lines up on the timeline. */
export function totalBeats(events, beatsPerBar = 4) {
  if (!events.length) return 0;
  const last = events[events.length - 1];
  return Math.ceil((last.at + last.len) / beatsPerBar) * beatsPerBar;
}
