// "How long is your breath?" — one long note, or one long "sss", timed from the microphone on this device. Unlike the patterns, this IS a
// measurement: when the sound starts, when it stops, and how level it stayed. Pure and tested; the microphone and the screen are elsewhere.
import { autoCorrelate } from "./pitch.js";

export const HOP = 0.02;                // seconds between looks
export const QUIET = 0.8;               // the room is listened to first
const GAP = 0.35;                       // a drop-out shorter than this doesn't end a breath
export const MIN_BREATH = 1, MAX_BREATH = 120;
const dB = (x) => 20 * Math.log10(x + 1e-7);
const mid = (list) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };

export function levelsOf(x, rate) {
  const n = Math.round(rate * HOP), out = [];
  for (let i = 0; i + n <= x.length; i += n) { let q = 0; for (let k = i; k < i + n; k++) q += x[k] * x[k]; out.push(dB(Math.sqrt(q / n))); }
  return out;
}

/** Where the breath is in a list of levels: { from, to, over } in seconds, `over` once it has ended; null before it starts. */
export function findBreath(levels) {
  const q = Math.round(QUIET / HOP), room = Math.max(-75, mid(levels.slice(0, q))), on = Math.max(room + 12, -52), off = room + 8 > on - 4 ? on - 4 : room + 8, gap = Math.round(GAP / HOP);
  let from = -1, last = -1;
  for (let i = q; i < levels.length; i++) {
    if (from < 0) { if (levels[i] > on && levels[i + 1] > on && levels[i + 2] > on) { from = i; last = i; } continue; }
    if (levels[i] > off) last = i;
    else if (i - last > gap) { if ((last - from) * HOP < 0.3) { from = -1; continue; } return { from: from * HOP, to: (last + 1) * HOP, over: true }; }     // a cough or a click isn't a breath
  }
  return from < 0 ? null : { from: from * HOP, to: (last + 1) * HOP, over: false };
}

/** A finished recording -> { seconds, wobble, faded, sung } or { why }. `wobble` is how far its loudness strays, in dB, from a straight line through
 *  the middle of it; `faded` is how much quieter that line ends. */
export function readBreath(x, rate, kind) {
  const levels = levelsOf(x, rate), b = findBreath(levels);
  if (!b || b.to - b.from < MIN_BREATH) return { why: b ? "short" : "silent" };
  const a = Math.round((b.from + 0.4) / HOP), z = Math.max(a + 10, Math.round((b.to - 0.4) / HOP)), y = levels.slice(a, z), n = y.length, mx = (n - 1) / 2, my = y.reduce((s, v) => s + v, 0) / n;
  let up = 0, dn = 0; y.forEach((v, i) => { up += (i - mx) * (v - my); dn += (i - mx) ** 2; });
  const slope = dn ? up / dn : 0, wobble = Math.sqrt(y.reduce((s, v, i) => s + (v - my - slope * (i - mx)) ** 2, 0) / n);
  let pitched = 0, looks = 0;
  for (let t = b.from + 0.3; t < b.to - 0.2; t += Math.max(0.2, (b.to - b.from) / 25)) { const i = Math.round(t * rate), hz = autoCorrelate(x.subarray(i, i + Math.round(rate * 0.045)), rate); looks++; if (hz > 0) pitched++; }
  const sung = looks ? pitched / looks : 0;
  if (kind === "note" && sung < 0.6) return { why: "notnote" };
  if (kind === "hiss" && sung > 0.5) return { why: "nothiss" };
  return { seconds: Math.round((b.to - b.from) * 10) / 10, wobble: Math.round(wobble * 10) / 10, faded: Math.max(0, Math.round(-slope * n)), sung: Math.round(sung * 100) / 100 };
}

export const WHY = {
  silent: "The microphone didn't hear a breath. Come a little closer and start again.",
  short: "That was under a second, so it wasn't kept. Take a full breath first, then go.",
  notnote: "That didn't sound like a held note. Sing one note on “ah” and keep it there, or pick the hiss.",
  nothiss: "That sounded sung. For the hiss, let the air out on a plain “sss” with no voice in it, or pick the note.",
};
export const steadyWord = (w) => (w < 1.2 ? "very steady" : w < 2.5 ? "steady" : w < 4.5 ? "a little uneven" : "uneven");
export function breathLine({ seconds, wobble, faded }) {
  return `${seconds} seconds, ${steadyWord(wobble)} (its loudness strayed ±${wobble} dB)${faded >= 6 ? `, and it ended about ${faded} dB quieter than it began: the air was running out before the note did` : ""}.`;
}
