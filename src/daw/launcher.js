// The clip launcher's pads, as the session keeps them: what each holds, which bars of it go round, what it plays through and what it does
// next. Pure and tested. launch.js books what plays when; PerformancePanel makes the sound.
//
// A pad is a clip of its own: one of the engine's loops, or a stretch of a recording the session holds. It does not point at a clip on the
// timeline, so cutting or deleting that clip leaves the pad alone, and a recording is kept for as long as a pad plays it (`padSounds`).
// Everything goes round in whole bars. The sound is first fitted to bars, as recorded (cut, or followed by silence) or stretched to the
// beat with its pitch kept; then `from` and `bars` say which of those bars are the loop.
import { BEATS_PER_BAR, QUANTS, followValue, parseFollow } from "./launch.js";
import { STRETCH_MAX, STRETCH_MIN } from "./tempoMatch.js";

export const COLS = 4, ROWS = 3, SLOTS = COLS * ROWS;
export const LOOP_BARS = 4;                       // the engine's loops are made four bars long
export const MAX_CLIP_BARS = 16;
export const RECORD_BARS = [1, 2, 4, 8];
export const NUDGE_MAX = 0.25;                    // seconds either way

const num = (v, d) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : d);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const whole = (v, d, lo, hi) => clamp(Math.round(num(v, d)), lo, hi);

/** Whether a pad holds the member's own sound rather than one of the engine's loops. */
export const isOwnSlot = (slot) => !!slot?.src;

export function cleanSlot(raw, sources) {
  if (!raw || typeof raw !== "object") return null;
  const follow = followValue(parseFollow(raw.follow));
  const shared = { from: whole(raw.from, 0, 0, MAX_CLIP_BARS - 1), bars: whole(raw.bars, 0, 0, MAX_CLIP_BARS), ...(follow ? { follow } : {}) };      // bars 0: all of it
  if (typeof raw.loop === "string" && raw.loop) return { loop: raw.loop.slice(0, 60), ...shared };
  if (!raw.src || !sources?.[raw.src]) return null;
  const start = Math.max(0, num(raw.in, 0)), end = num(raw.out, sources[raw.src].duration);
  if (!(end - start > 0.02)) return null;
  const bpm = num(raw.bpm, 0), nudge = clamp(Math.round(num(raw.nudge, 0) * 1000) / 1000, -NUDGE_MAX, NUDGE_MAX);
  return {
    src: String(raw.src), in: start, out: end, name: String(raw.name || "Clip").slice(0, 60), ...shared,
    ...(raw.fit === "stretch" ? { fit: "stretch" } : {}), ...(bpm >= 20 && bpm <= 400 ? { bpm } : {}), ...(nudge ? { nudge } : {}),
  };
}

/** The launcher as a session keeps it, or null when it holds nothing. A pad whose recording is gone is empty; a column whose track is gone plays to the master. */
export function cleanLauncher(raw, sources, tracks) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.slots)) return null;
  const ids = new Set((tracks || []).map((t) => t.id));
  return {
    quant: QUANTS.some((q) => q.key === raw.quant) ? raw.quant : "bar",
    cols: Array.from({ length: COLS }, (_, c) => (ids.has(raw.cols?.[c]) ? raw.cols[c] : null)),
    slots: Array.from({ length: SLOTS }, (_, i) => cleanSlot(raw.slots[i], sources)),
  };
}

/** The recordings the pads play, so none of them is cleared away while a pad still needs it. */
export const padSounds = (session) => (session?.launcher?.slots || []).filter((x) => x?.src).map((x) => x.src);

/** One pad changed (null empties it). */
export const setSlot = (launcher, i, slot) => ({ ...launcher, slots: launcher.slots.map((x, k) => (k === i ? slot : x)) });

/** A clip on the timeline as a pad: the same stretch of the same recording, on its own from here on. */
export function slotFromRegion(region, trackName = "") {
  const name = String(region.name || "clip").replace(/\.[a-z0-9]{2,4}$/i, "");
  return { src: region.src, in: region.in, out: region.out, name: (trackName && !name.startsWith(trackName) ? `${trackName}: ${name}` : name).slice(0, 60), from: 0, bars: 0 };
}

const barSecs = (bpm) => (60 / bpm) * BEATS_PER_BAR;

/** How a pad's own sound meets the bars at this tempo: how many it fills, and how far it is stretched to do it (1 is not at all). */
export function fitOf(slot, bpm) {
  if (!isOwnSlot(slot)) return { bars: LOOP_BARS, ratio: 1 };
  const secs = slot.out - slot.in, count = (tempo) => clamp(Math.round(secs / barSecs(tempo)), 1, MAX_CLIP_BARS);
  // A take knows the tempo it was played at, so it is the same number of bars at any other. Anything else is taken to be the nearest number.
  const bars = count(slot.fit === "stretch" && slot.bpm ? slot.bpm : bpm), ratio = (bars * barSecs(bpm)) / secs;
  if (slot.fit !== "stretch" || ratio < STRETCH_MIN || ratio > STRETCH_MAX) return { bars: count(bpm), ratio: 1 };
  return { bars, ratio };
}

/** Which bars of the pad go round: { from, bars }, always inside what it holds. */
export function loopOf(slot, bpm) {
  const all = fitOf(slot, bpm).bars, from = clamp(slot.from || 0, 0, all - 1);
  return { from, bars: slot.bars ? clamp(slot.bars, 1, all - from) : all - from };
}

/** The frames a pad's own clip is cut from: { start, take (frames there are), total (frames it is fitted to), ratio }. A clip moved past its
 *  recording's start begins with silence (`lead`). */
export function framesOf(slot, rate, bpm, length) {
  const { bars, ratio } = fitOf(slot, bpm), total = Math.round(bars * barSecs(bpm) * rate), wanted = Math.round((slot.in + (slot.nudge || 0)) * rate);
  const start = clamp(wanted, 0, length), take = Math.max(0, Math.min(length - start, Math.round((slot.out - slot.in) * rate)));
  return { start, take, total, ratio, bars, lead: Math.max(0, -wanted) };
}

/** `bars` of a sound from bar `from`, exactly that long, with its two ends softened over 2 ms so going round can't click. */
export function cutBars(channels, rate, bpm, { from, bars }) {
  const a = Math.round(from * barSecs(bpm) * rate), n = Math.max(1, Math.round(bars * barSecs(bpm) * rate)), soft = Math.min(Math.round(0.002 * rate), n >> 1);
  return channels.map((c) => {
    const out = new Float32Array(n);
    out.set(c.subarray(a, a + n));
    for (let i = 0; i < soft; i++) { const k = (i + 0.5) / soft; out[i] *= k; out[n - 1 - i] *= k; }
    return out;
  });
}

/** When a take into a pad starts and ends, in beats: the first bar line with at least a beat of warning, or after a bar of clicks when nothing is running. */
export function recordPlan(beat, bars) {
  const start = beat === null ? BEATS_PER_BAR : Math.ceil((beat + 1) / BEATS_PER_BAR - 1e-9) * BEATS_PER_BAR;
  return { start, end: start + bars * BEATS_PER_BAR };
}

/** How far through its loop a pad is, 0..1, for the bar drawn on it. `since` is the beat it started on. */
export const roundAt = (beat, since, bars) => { const n = bars * BEATS_PER_BAR, p = ((beat - since) % n) / n; return beat < since ? 0 : p; };

// ---- Playing the pads from something other than the screen ----------------------------------------------------------------

/** By where a key is, not what is printed on it, so it holds on any keyboard: three rows of four pads and a row of scenes. */
export const PAD_KEYS = ["Digit1", "Digit2", "Digit3", "Digit4", "KeyQ", "KeyW", "KeyE", "KeyR", "KeyA", "KeyS", "KeyD", "KeyF"];
export const SCENE_KEYS = ["KeyZ", "KeyX", "KeyC"];
export const keyName = (code) => code.replace(/^(Digit|Key)/, "");
/** { pad } or { scene } for a key, or null. */
export function fromKey(code) {
  const pad = PAD_KEYS.indexOf(code), scene = SCENE_KEYS.indexOf(code);
  return pad >= 0 ? { pad } : scene >= 0 ? { scene } : null;
}
/** The same for a pad controller, which counts its pads up from note 36; the three after those are the scenes. */
export const FIRST_NOTE = 36;
export function fromNote(note) {
  const n = note - FIRST_NOTE;
  return n >= 0 && n < SLOTS ? { pad: n } : n >= SLOTS && n < SLOTS + ROWS ? { scene: n - SLOTS } : null;
}
