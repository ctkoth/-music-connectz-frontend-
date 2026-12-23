// MetZ's arithmetic, kept out of the component so it can be tested under plain node (no React, no audio).
// The component only schedules what this says.

export const MIN_BPM = 40;
export const MAX_BPM = 240;
export const clampBpm = (n) => Math.max(MIN_BPM, Math.min(MAX_BPM, Math.round(Number(n)) || 120));

// Ticks per beat. "Triplet" is three even ticks to a beat; swing only applies to eighths.
export const SUBS = [
  { key: "quarter", label: "Beats only", n: 1 },
  { key: "eighth", label: "Eighths", n: 2 },
  { key: "triplet", label: "Triplets", n: 3 },
  { key: "sixteenth", label: "Sixteenths", n: 4 },
];
export const subOf = (key) => SUBS.find((s) => s.key === key) || SUBS[0];

// Beats in a bar. 6/8 and 7/8 count their eighths, as MetZ always has, so the tempo is the speed of the click.
export const SIGNATURES = [
  { beats: 2, label: "2/4" }, { beats: 3, label: "3/4" }, { beats: 4, label: "4/4" },
  { beats: 5, label: "5/4" }, { beats: 6, label: "6/8" }, { beats: 7, label: "7/8" },
];

export const SWING_MIN = 50;   // percent: straight
export const SWING_MAX = 75;   // percent: hard dotted
export const cleanSwing = (n) => Math.max(SWING_MIN, Math.min(SWING_MAX, Math.round(Number(n)) || SWING_MIN));

/** Where tick `j` of a beat falls, as a fraction of the beat (0..1). Swing moves the off-eighth later. */
export function tickOffset(sub, j, swing = SWING_MIN) {
  const n = subOf(sub).n;
  if (n === 2 && j === 1) return cleanSwing(swing) / 100;
  return j / n;
}

// Accent levels per beat: 0 silent, 1 normal, 2 accent. The first beat of a bar is the accent until the member changes it.
export const LEVELS = [{ v: 2, label: "Accent" }, { v: 1, label: "Normal" }, { v: 0, label: "Silent" }];
export function cleanAccents(list, beats) {
  const out = [];
  for (let i = 0; i < beats; i++) {
    const v = Array.isArray(list) ? list[i] : undefined;
    out.push(v === 0 || v === 1 || v === 2 ? v : i === 0 ? 2 : 1);
  }
  return out;
}
/** Pressing a beat steps it down the ladder: accent → normal → silent → accent. */
export const cycleLevel = (v) => (v === 2 ? 1 : v === 1 ? 0 : 2);

/** Tap tempo: keep the taps of this run (a gap over 2 s starts a new one), and read the tempo off the last few. */
export const TAP_GAP_MS = 2000;
export const TAP_KEEP = 6;
export function tapTempo(taps, now) {
  const run = taps.length && now - taps[taps.length - 1] > TAP_GAP_MS ? [] : taps.slice();
  run.push(now);
  const kept = run.slice(-TAP_KEEP);
  if (kept.length < 2) return { taps: kept, bpm: null };
  const gaps = [];
  for (let i = 1; i < kept.length; i++) gaps.push(kept[i] - kept[i - 1]);
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  return { taps: kept, bpm: clampBpm(60000 / mean) };
}

/** Tempo trainer: every `everyBars` bars the tempo moves `step` toward `target`, and stops there. */
export function trainerBpm({ start, target, step, everyBars }, barsDone) {
  const s = clampBpm(start), t = clampBpm(target);
  const move = Math.max(1, Math.round(Number(step) || 1));
  const each = Math.max(1, Math.round(Number(everyBars) || 1));
  const raises = Math.floor(Math.max(0, barsDone) / each) * move;
  return t >= s ? Math.min(t, s + raises) : Math.max(t, s - raises);
}
