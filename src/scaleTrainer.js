// Sing the scale: the app plays a note, the member sings it, the device measures it. Pure and tested; the screen only draws it.
// What it says is a COUNT of notes held and how many cents off they were: a measurement of this one run, never a rating, a
// level or XP (a skill number has to come from somebody listening, and a tuner is not a listener).
import { SCALES, NOTE_NAMES, noteFreq } from "./scales.js";

export const TOLERANCE_CENTS = 50;   // within a quarter-tone of the target counts as on it
export const HOLD_MS = 500;          // held that long without leaving it
export const GAP_MS = 200;           // a silence longer than this ends a hold
export const LISTEN_MS = 4000;       // how long each note waits before it is called missed
export const MIN_READINGS = 4;       // a hold of fewer readings than this is a blip, not a note

/** The run: the scale up from `root` one octave, ending on the root again. [] for an unknown root or scale. */
export function buildRun(root, scale, octave = 3) {
  const i = NOTE_NAMES.indexOf(root); const s = SCALES[scale];
  if (i < 0 || !s) return [];
  const names = [...s.steps.map((st) => (i + st) % 12), i];
  return names.map((pc, k) => {
    const wraps = k < s.steps.length ? Math.floor((i + s.steps[k]) / 12) : 1;   // past B it is the next octave; the closing root is an octave up
    const oct = octave + wraps;
    return { name: NOTE_NAMES[pc], octave: oct, freq: noteFreq(NOTE_NAMES[pc], oct) };
  });
}

/** Cents from the target, folded so an octave away is on the note: a bass singing the tune an octave down is right. */
export function foldedCents(hz, target, fold = true) {
  if (!(hz > 0) || !(target > 0)) return null;
  let c = 1200 * Math.log2(hz / target);
  if (!fold) return Math.round(c);                  // the range drill: an octave off is a different note
  c = ((c % 1200) + 1200) % 1200;
  return Math.round(c >= 600 ? c - 1200 : c);
}

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : Math.round((s[n / 2 - 1] + s[n / 2]) / 2)) : null; };

/** Was the note held? `readings` are {t (ms), hz}. -> {hit, cents (median of the best hold, else of everything heard, else null), heard}. */
export function judgeNote(readings, target, fold = true) {
  const rs = (readings || []).filter((r) => r && r.hz > 0).map((r) => ({ t: r.t, c: foldedCents(r.hz, target, fold) })).filter((r) => r.c !== null);
  if (!rs.length) return { hit: false, cents: null, heard: 0 };
  let best = null, run = [];
  const close = () => { if (run.length >= MIN_READINGS && run[run.length - 1].t - run[0].t >= HOLD_MS && (!best || run.length > best.length)) best = run; run = []; };
  for (const r of rs) {
    if (run.length && r.t - run[run.length - 1].t > GAP_MS) close();
    if (Math.abs(r.c) <= TOLERANCE_CENTS) run.push(r); else close();
  }
  close();
  return best ? { hit: true, cents: median(best.map((r) => r.c)), heard: rs.length } : { hit: false, cents: median(rs.map((r) => r.c)), heard: rs.length };
}

/** A finished run in words and counts. `avgOff` is over the notes that were hit; null when none was. */
export function summarise(results) {
  const total = results.length; const hits = results.filter((r) => r.hit);
  const avgOff = hits.length ? Math.round(hits.reduce((a, r) => a + Math.abs(r.cents), 0) / hits.length) : null;
  return { hit: hits.length, total, avgOff, missed: results.map((r, i) => (r.hit ? null : i)).filter((i) => i !== null) };
}
export const summaryLine = (s) => !s.total ? "" : `${s.hit} of ${s.total} notes held${s.avgOff === null ? "." : `, on average ${s.avgOff}¢ from the note.`}`;
// Which way a missed note was off: sharp, flat, or never heard. Said plainly so the next try has a direction.
export function missWord(r) {
  if (r.cents === null) return "not heard";
  if (Math.abs(r.cents) <= TOLERANCE_CENTS) return "heard, but not held long enough";
  return r.cents > 0 ? `${Math.abs(r.cents)}¢ sharp` : `${Math.abs(r.cents)}¢ flat`;
}

// ---- the range expander: from a note you can sing, one semitone at a time, up or down, until one will not hold ----
// It measures where THIS run ended, nothing else: a range moves with the day, the warm-up and the tiredness, so it is never
// a voice type, a level or a rating, and it stops at the first miss so nobody is pushed past what they can hold.
export const EXPAND_MAX = 12;                       // at most an octave a run
export const midiOf = (name, octave) => { const i = NOTE_NAMES.indexOf(name); return i < 0 ? null : 12 * (octave + 1) + i; };
export const nameOfMidi = (m) => `${NOTE_NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
export const freqOfMidi = (m) => 440 * Math.pow(2, (m - 69) / 12);

/** The start note, then each semitone further in `dir` ("up" | "down"). [] for a junk start. */
export function expanderRun(name, octave, dir, steps = EXPAND_MAX) {
  const m0 = midiOf(name, octave);
  if (m0 === null || !(octave >= 1 && octave <= 6)) return [];
  const n = Math.max(1, Math.min(EXPAND_MAX, Math.floor(steps) || EXPAND_MAX)); const sign = dir === "down" ? -1 : 1;
  return Array.from({ length: n + 1 }, (_, k) => { const m = m0 + sign * k; return { midi: m, name: nameOfMidi(m), freq: freqOfMidi(m) }; });
}
/** `results` are the judged notes in order (the run stopped at the first miss). -> how far it got. */
export function expanderResult(notes, results, dir) {
  let hits = 0; while (hits < results.length && results[hits].hit) hits++;
  if (!hits) return { hits: 0, reached: null, semitones: 0, dir };
  return { hits, reached: notes[hits - 1].name, reachedMidi: notes[hits - 1].midi, semitones: hits - 1, dir };
}
export function expanderLine(r, startName) {
  if (!r.hits) return "The first note was not held, so nothing was measured. Start on a note that is easy for you.";
  if (!r.semitones) return `You held ${startName} but not the next note ${r.dir === "down" ? "down" : "up"}. That is the edge for today.`;
  return `You held ${r.semitones} semitone${r.semitones === 1 ? "" : "s"} ${r.dir === "down" ? "below" : "above"} ${startName}, as far as ${r.reached}.`;
}
/** Against the best kept on this device: "new best", "matched", or "x semitones short of your best" (null when there is none). */
export function againstBest(prevMidi, r) {
  if (!r.hits || prevMidi == null) return null;
  const gain = r.dir === "down" ? prevMidi - r.reachedMidi : r.reachedMidi - prevMidi;
  return gain > 0 ? `New best: ${gain} semitone${gain === 1 ? "" : "s"} further than before.` : gain === 0 ? "Matches your best." : `${-gain} semitone${gain === -1 ? "" : "s"} short of your best, which is normal: range moves with the day.`;
}
