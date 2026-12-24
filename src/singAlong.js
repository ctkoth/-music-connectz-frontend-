// Sing along: a line of melody scrolls past, you sing it, and the microphone draws where you actually were. Pure and tested; the
// screen only draws it. Like scaleTrainer.js it MEASURES one run and never rates: "9 of 14 notes on pitch, on average 18¢ off".
//
// A melody is notes in SECONDS: { midi, at, len }. It comes from a built-in tune (all long out of copyright) or from the member's
// own file with ONE voice or instrument alone in it, read on the device by the same pitch reader Audio to MIDI uses.
import { TOLERANCE_CENTS, foldedCents, nameOfMidi, freqOfMidi } from "./scaleTrainer.js";
import { DETECT_RATE, F_MIN, HOP, detect } from "./daw/autotune.js";
import { notesFromPitch } from "./daw/audioToMidi.js";

export const LEAD_IN = 3;             // seconds before the first note: the starting note, then a breath
export const FILE_SECONDS = 180;      // how much of a file is read
export const JUDGE_MIN = 0.18;        // a shorter note is drawn but not judged: there is no time to hear it settle
export const ON_SHARE = 0.5;          // on pitch for at least half of the note counts as on
export const MIC_DELAY = 0.06;        // a reading describes sound from about this long ago (the detector's own window)
export const SPEEDS = [0.5, 0.75, 1];

// [beats, note] in the tune's own key; "-" is a rest. Pickup notes are written as they fall.
const T = {
  twinkle: { name: "Twinkle, Twinkle", from: "Traditional, 1761", bpm: 84, line:
    "1C4 1C4 1G4 1G4 1A4 1A4 2G4 1F4 1F4 1E4 1E4 1D4 1D4 2C4 1G4 1G4 1F4 1F4 1E4 1E4 2D4 1G4 1G4 1F4 1F4 1E4 1E4 2D4 1C4 1C4 1G4 1G4 1A4 1A4 2G4 1F4 1F4 1E4 1E4 1D4 1D4 2C4" },
  ode: { name: "Ode to Joy", from: "Beethoven, 1824", bpm: 96, line:
    "1E4 1E4 1F4 1G4 1G4 1F4 1E4 1D4 1C4 1C4 1D4 1E4 1.5E4 .5D4 2D4 1E4 1E4 1F4 1G4 1G4 1F4 1E4 1D4 1C4 1C4 1D4 1E4 1.5D4 .5C4 2C4" },
  grace: { name: "Amazing Grace", from: "New Britain, 1829", bpm: 76, line:
    "1D4 2G4 .5B4 .5G4 2B4 1A4 2G4 1E4 2D4 1D4 2G4 .5B4 .5G4 2B4 1A4 5D5 1B4 2D5 .5B4 .5G4 2B4 1A4 2G4 1E4 2D4 1D4 2G4 .5B4 .5G4 2B4 1A4 3G4" },
};
export const TUNES = Object.entries(T).map(([id, t]) => ({ id, name: t.name, from: t.from }));

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** A built-in tune as notes in seconds at its own speed. [] for a name it does not have. */
export function tuneNotes(id) {
  const t = Object.prototype.hasOwnProperty.call(T, id) ? T[id] : null;
  if (!t) return [];
  const beat = 60 / t.bpm;
  let at = 0;
  return t.line.split(/\s+/).flatMap((w) => {
    const [, beats, name, sharp, oct] = /^([\d.]+)(?:([A-G])(#?)(\d)|-)$/.exec(w);
    const start = at, len = Number(beats) * beat;
    at += len;
    // A little daylight before the next note, so a repeated note is two notes on the screen.
    return name ? [{ midi: 12 * (Number(oct) + 1) + PC[name] + (sharp ? 1 : 0), at: start, len: len * 0.92 }] : [];
  });
}

/** How far a recording sits from A=440, in cents (-50..50): a singer with no backing drifts there and is not wrong for it. */
export function tuningOffset(track) {
  let x = 0, y = 0, n = 0;
  for (const r of track) {
    if (!(r.f > 0)) continue;
    const a = 2 * Math.PI * 12 * Math.log2(r.f / 440);
    x += Math.cos(a); y += Math.sin(a); n++;
  }
  return n ? Math.round((Math.atan2(y, x) / (2 * Math.PI)) * 100) : 0;
}

/** The melody in a pitch track: { notes, offset, voicedShare }. `offset` is its tuning, so it is sung against ITS pitch and not a piano's. */
export function melodyOf(track) {
  const offset = tuningOffset(track);
  const k = 2 ** (-offset / 1200);
  const notes = notesFromPitch(track.map((r) => ({ t: r.t, f: r.f > 0 ? r.f * k : 0 })), { bpm: 60 }).map(([midi, at, len]) => ({ midi, at, len }));
  return { notes, offset, voicedShare: track.length ? track.filter((r) => r.f > 0).length / track.length : 0 };
}

/**
 * The pitch track of a whole file, read a few seconds at a time so the page keeps moving. Same readings as detect() on all of
 * it: every piece starts on detect()'s own grid and carries the little extra its last reading needs.
 * `tick(share)` is called after each piece and may return false to stop, which answers null.
 */
export async function trackInPieces(channels, rate, { seconds = 4, tick = () => {} } = {}) {
  const step = Math.max(1, Math.round(rate / DETECT_RATE)), r = rate / step;
  const hop = Math.round(r * HOP) * step, per = Math.max(1, Math.round((seconds * rate) / hop));
  const tail = (Math.round(r * 0.03) + Math.ceil(r / F_MIN) + 2) * step;
  const n = channels[0].length, out = [];
  for (let a = 0; a < n; a += per * hop) {
    const got = detect(channels.map((c) => c.subarray(a, Math.min(n, a + per * hop + tail))), rate);
    for (const x of got.slice(0, per)) out.push({ t: x.t + a / rate, f: x.f });
    if (tick(Math.min(1, (a + per * hop) / n)) === false) return null;
    await new Promise((ok) => setTimeout(ok, 0));
  }
  return out;
}

/** Why a file's melody can't be sung to, or "". */
export function melodyProblem({ notes, voicedShare }) {
  if (voicedShare < 0.05) return "No clear pitch in that file. It needs one voice or one instrument on its own, not a full mix.";
  if (notes.filter((n) => n.len >= JUDGE_MIN).length < 3) return "Fewer than three steady notes in that file, so there is no tune to follow. Try a clearer take with one voice on its own.";
  return "";
}

/** The run to sing: notes `from`..`to` (indexes), moved by `shift` semitones, stretched for `speed`, starting at 0. */
export function runOf(notes, { from = 0, to = notes.length - 1, shift = 0, speed = 1 } = {}) {
  const part = notes.slice(from, to + 1);
  if (!part.length) return [];
  const t0 = part[0].at;
  return part.map((n, i) => ({ i: from + i, midi: n.midi + shift, at: (n.at - t0) / speed, len: n.len / speed, judged: n.len / speed >= JUDGE_MIN }));
}
export const runLength = (run) => run.reduce((m, n) => Math.max(m, n.at + n.len), 0);
export const targetHz = (midi, offset = 0) => freqOfMidi(midi + offset / 100);

/** Where a sung pitch belongs on the drawing: the octave nearest the note, so singing an octave down draws beside it. */
export function drawnMidi(hz, midi, offset = 0) {
  const c = foldedCents(hz, targetHz(midi, offset));
  return c === null ? null : midi + c / 100;
}

/** The note being sung at `t`, or the next one; null after the last. */
export const noteAt = (run, t) => run.find((n) => t < n.at + n.len) || null;

/** Why the microphone did not open, in words for this screen. `why` is recorder.js's own answer. */
export const micWords = (why) => ({
  denied: "The microphone is blocked. Allow it from the icon beside the address, then press Start again.",
  notfound: "No microphone was found on this device.",
  inuse: "Something else is using the microphone, like a call or another tab. Close it, then press Start again.",
}[why] || "The microphone didn't start. Check it's connected, then press Start again.");

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };

/**
 * Each note of the run against what was heard. `readings` are { t, hz } in run time, hz 0 for silence.
 *   on    — on pitch for ON_SHARE of the note (its first part is left out: a voice needs a moment to arrive)
 *   cents — the middle of what was sung there, or null when nothing was
 * A note too short to judge, or one the run never reached, has judged: false.
 */
export function judgeRun(run, readings, { offset = 0, until = Infinity } = {}) {
  return run.map((n) => {
    const a = n.at + Math.min(0.12, n.len * 0.25), b = n.at + n.len;
    if (!n.judged || b > until) return { ...n, judged: false, on: false, cents: null, share: 0 };
    const here = readings.filter((r) => r.t - MIC_DELAY >= a && r.t - MIC_DELAY < b);
    const cents = here.filter((r) => r.hz > 0).map((r) => foldedCents(r.hz, targetHz(n.midi, offset)));
    const share = here.length ? cents.filter((c) => Math.abs(c) <= TOLERANCE_CENTS).length / here.length : 0;
    // Too few readings to say anything is not a miss.
    if (here.length < 2) return { ...n, judged: false, on: false, cents: null, share: 0 };
    return { ...n, on: share >= ON_SHARE, cents: cents.length ? median(cents) : null, share };
  });
}

export function sumUp(results) {
  const judged = results.filter((r) => r.judged), on = judged.filter((r) => r.on), miss = judged.filter((r) => !r.on);
  return {
    total: judged.length, on: on.length,
    avgOff: on.length ? Math.round(on.reduce((a, r) => a + Math.abs(r.cents), 0) / on.length) : null,
    sharp: miss.filter((r) => r.cents !== null && r.cents > 0).length,
    flat: miss.filter((r) => r.cents !== null && r.cents < 0).length,
    quiet: miss.filter((r) => r.cents === null).length,
  };
}

export function sumLine(s) {
  if (!s.total) return "Nothing was measured: the run stopped before a whole note went by.";
  return `${s.on} of ${s.total} note${s.total === 1 ? "" : "s"} on pitch${s.avgOff === null ? "." : `, on average ${s.avgOff}¢ from the middle of the note.`}`;
}

/** Which way the misses lean, only when they really lean (at least three, and three quarters one way). */
export function leanLine(s) {
  const n = s.sharp + s.flat;
  if (s.quiet >= 3 && s.quiet >= n) return `${s.quiet} notes had no singing in them. Come in earlier, or move closer to the microphone.`;
  if (n < 3) return "";
  if (s.flat >= n * 0.75) return `Your misses were mostly flat (${s.flat} of ${n}). More breath under the note usually lifts it.`;
  if (s.sharp >= n * 0.75) return `Your misses were mostly sharp (${s.sharp} of ${n}). Ease off the push.`;
  return "";
}

/** The stretch worth singing again: the `span` notes in a row with the most misses, trimmed to them with a note either side. null when nothing was missed. */
export function hardest(results, span = 8) {
  const miss = results.map((r) => (r.judged && !r.on ? 1 : 0));
  if (!miss.some(Boolean)) return null;
  let best = 0, bestN = -1;
  for (let i = 0; i < results.length; i++) {
    const n = miss.slice(i, i + span).reduce((a, b) => a + b, 0);
    if (n > bestN) { best = i; bestN = n; }
  }
  let a = best, b = Math.min(results.length, best + span) - 1;
  while (!miss[a]) a++;
  while (!miss[b]) b--;
  return { from: results[Math.max(0, a - 1)].i, to: results[Math.min(results.length - 1, b + 1)].i, misses: bestN };
}

/**
 * With a guide playing, a run this exact is the guide coming out of a speaker and into the microphone, not a person: nobody
 * sings every note of a tune to within 3 cents. Said rather than counted.
 */
export const heardTheGuide = (s, guided) => !!guided && s.total >= 3 && s.on === s.total && s.avgOff <= 3;

/** Against the last whole run of the same tune at the same speed on this device. */
export function againstLast(last, s) {
  if (!last || !s.total || !(last.total > 0) || last.total !== s.total) return "";
  const d = s.on - last.on;
  return d > 0 ? `${d} more than last time (${last.on}).` : d === 0 ? `The same as last time (${last.on}).` : `Last time it was ${last.on}. It moves with the day.`;
}

export const missLabel = (r) => `${nameOfMidi(r.midi)}: ${r.cents === null ? "not heard" : r.cents === 0 ? "not steady" : Math.abs(r.cents) <= TOLERANCE_CENTS ? "on it, but not for long enough" : `${Math.abs(r.cents)}¢ ${r.cents > 0 ? "sharp" : "flat"}`}`;
