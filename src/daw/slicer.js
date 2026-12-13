// Fruity Möbius's slicer (FL's Fruity Slicer / Slicex): cut a recording into up to 16 slices, then play the slices back from a 16-step
// grid in any order. The pure half: where the cuts go, what a step plays, and the render that lays the slices on the grid. No audio
// device, no clock; the screen plays what this returns. Pure and tested.
import { findTransients } from "./transients.js";
import { STEPS, barSeconds, stepTimes } from "./rack.js";

export const MAX_SLICES = 16;
export const MAX_SECONDS = 60;
const FADE_IN = 0.001, FADE_OUT = 0.004;   // a cut is never a click

/** Cut points (seconds) for `n` equal parts: [0, ..., duration]. */
export function equalBounds(duration, n) {
  const k = Math.max(1, Math.min(MAX_SLICES, Math.round(n)));
  return Array.from({ length: k + 1 }, (_, i) => (i === k ? duration : (duration * i) / k));
}

/**
 * Cuts at the recording's hits: [0, hit, hit, ..., duration]. Never more than MAX_SLICES slices: if the detector finds more, the minimum
 * gap between hits is widened until it does not. A recording with no hits is one slice (the whole thing), never an invented cut.
 */
export function hitBounds(channels, rate, { sensitivity = 0.5 } = {}) {
  const duration = (channels[0]?.length || 0) / rate;
  let gap = 0.06, hits = [];
  for (let i = 0; i < 24; i++) {
    hits = findTransients(channels, rate, { sensitivity, minGap: gap }).filter((t) => t > 0.02 && t < duration - 0.02);
    if (hits.length + 1 <= MAX_SLICES) break;
    gap *= 1.35;
  }
  hits = hits.slice(0, MAX_SLICES - 1);
  return [0, ...hits, duration];
}

/** [{start, end}] from cut points. */
export const toSlices = (bounds) => bounds.slice(0, -1).map((b, i) => ({ start: b, end: bounds[i + 1] })).filter((s) => s.end - s.start > 0.005);

/** A sequence is STEPS entries, each a slice index or -1 (rest). */
export const emptySeq = () => Array(STEPS).fill(-1);
export const cleanSeq = (seq, n) => Array.from({ length: STEPS }, (_, i) => { const v = Math.round(Number(seq?.[i])); return Number.isFinite(v) && v >= 0 && v < n ? v : -1; });
/** Each slice on the step where it started, as if the recording were one bar: the original, rebuilt from its pieces. */
export const originalOrder = (n) => { const s = emptySeq(); for (let j = 0; j < n && j < STEPS; j++) s[Math.min(STEPS - 1, Math.round((j * STEPS) / n))] = j; return s; };
/** The same slices, last to first. */
export const reverseOrder = (n) => { const s = originalOrder(n); const idx = s.map((v, i) => (v >= 0 ? i : -1)).filter((i) => i >= 0); const vals = idx.map((i) => s[i]).reverse(); const out = emptySeq(); idx.forEach((i, k) => { out[i] = vals[k]; }); return out; };
/** A deterministic shuffle of which slice sits on each step that has one (a seed, so Undo-by-seed and tests are exact). */
export function shuffled(seq, seed = 1) {
  let x = (seed >>> 0) || 1;
  const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  const idx = seq.map((v, i) => (v >= 0 ? i : -1)).filter((i) => i >= 0);
  const vals = idx.map((i) => seq[i]);
  for (let i = vals.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [vals[i], vals[j]] = [vals[j], vals[i]]; }
  const out = seq.slice(); idx.forEach((i, k) => { out[i] = vals[k]; });
  return out;
}

/** Playback speed that makes a recording of `duration` seconds span `fitBars` bars at `bpm` (0 = as recorded). Pitch follows speed, and the screen says so. */
export const speedFor = (duration, fitBars, bpm, beats = 4) => (fitBars > 0 && duration > 0 ? duration / (fitBars * barSeconds(bpm, beats)) : 1);

/**
 * Lay the slices on the grid. `channels` are the recording's samples; the result is the same number of channels, `bars` bars long.
 * cut: a slice stops where the next one starts (a drum loop behaves); off, slices ring out to their own end and overlap.
 */
export function renderSequence(channels, rate, slices, seq, { bpm = 120, swing = 0, bars = 1, cut = true, speed = 1, beats = 4 } = {}) {
  const total = Math.max(1, Math.round(barSeconds(bpm, beats) * bars * rate));
  const out = channels.map(() => new Float32Array(total));
  const sq = cleanSeq(seq, slices.length);
  const times = stepTimes(bpm, swing, bars);
  const trig = [];
  for (let i = 0; i < times.length; i++) if (sq[i % STEPS] >= 0) trig.push({ t: times[i], slice: sq[i % STEPS] });
  const sp = speed > 0 ? speed : 1;
  trig.forEach((tr, k) => {
    const s = slices[tr.slice]; if (!s) return;
    const from = s.start * rate, frames = (s.end - s.start) * rate;
    let outLen = Math.floor(frames / sp);
    if (cut && k + 1 < trig.length) outLen = Math.min(outLen, Math.floor((trig[k + 1].t - tr.t) * rate));
    const at = Math.round(tr.t * rate);
    const fi = Math.max(1, Math.round(FADE_IN * rate)), fo = Math.max(1, Math.round(FADE_OUT * rate));
    for (let c = 0; c < channels.length; c++) {
      const src = channels[c];
      for (let n = 0; n < outLen; n++) {
        const o = at + n; if (o >= total) break;
        const p = from + n * sp; const i0 = Math.floor(p); if (i0 + 1 >= src.length) break;
        const f = p - i0; let v = src[i0] * (1 - f) + src[i0 + 1] * f;
        if (n < fi) v *= n / fi;
        const left = outLen - n; if (left < fo) v *= left / fo;
        out[c][o] += v;
      }
    }
  });
  return out;
}

/** A readable name for the file that goes to the Playlist. */
export const sliceFileName = (name, bars) => `${String(name || "Slices").replace(/\.[a-z0-9]+$/i, "").slice(0, 40)} — sliced ×${bars}.wav`;
