// Tempo and meter changes: the song's tempo map, shared by every DawZ workflow.
//
// The session's own `bpm` and `meter` are bar 1. `s.tempos` lists the changes after that, each at the START of a bar:
// { bar, bpm, meter, ramp }. `ramp` means the tempo GLIDES into this change over the bars before it (Pro Tools' and
// Logic's tempo ramp), straight-line in beats; without it the tempo steps at the bar line.
//
// Time stays in seconds everywhere else. This module is only how seconds are read as bars and beats: the ruler, the bars|beats
// counter, Grid mode's snap, the click, the count-in, Spot and Conform all read it, so they agree. A recording is never moved
// by a tempo change — a take played free is still where it was played — which is the same rule the single tempo always had.
//
// The arithmetic of a ramp: with the tempo rising linearly from a to b over N beats (k = (b − a) / N beats per minute per
// beat), the time to reach beat x is ∫ 60 / (a + k·x') dx' = (60 / k)·ln((a + k·x) / a), and its inverse is
// x = a·(e^{k·t/60} − 1) / k. A step change is the k = 0 case, 60·x / a. Pure, so it runs and is tested under node.

export const MAX_TEMPOS = 64;
export const MAX_BAR = 9999;
const BPM_MIN = 30, BPM_MAX = 300;          // session.js's BPM range, repeated here so this file imports nothing
const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** The changes as stored: bar ≥ 2, whole numbers, one per bar (the later one wins), sorted, at most MAX_TEMPOS. Junk is dropped. */
export function cleanTempos(raw) {
  const byBar = new Map();
  for (const c of Array.isArray(raw) ? raw : []) {
    const bar = Math.round(num(c?.bar, NaN));
    if (!(bar >= 2 && bar <= MAX_BAR)) continue;
    byBar.set(bar, {
      bar, bpm: clamp(Math.round(num(c?.bpm, 120) * 100) / 100, BPM_MIN, BPM_MAX),
      meter: clamp(Math.round(num(c?.meter, 4)), 1, 12), ...(c?.ramp ? { ramp: true } : {}),
    });
  }
  return [...byBar.values()].sort((a, b) => a.bar - b.bar).slice(0, MAX_TEMPOS);
}

export const hasTempoChanges = (s) => Array.isArray(s?.tempos) && s.tempos.length > 0;

let cacheKey = null, cacheVal = null;
/**
 * The song as segments, one per change: { bar, t (start, seconds), beat (start, beats from the top), bpm0, bpm1 (the tempo at
 * its end — the next change's when that one ramps), meter, len (beats; Infinity for the last) }.
 */
export function tempoSegments(s) {
  const tempos = Array.isArray(s?.tempos) ? s.tempos : [];
  const bpm = clamp(num(s?.bpm, 120), BPM_MIN, BPM_MAX), meter = clamp(Math.round(num(s?.meter, 4)), 1, 12);
  if (cacheKey && cacheKey.tempos === tempos && cacheKey.bpm === bpm && cacheKey.meter === meter) return cacheVal;
  const ch = [{ bar: 1, bpm, meter }, ...cleanTempos(tempos)];
  const segs = [];
  let t = 0, beat = 0;
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i], next = ch[i + 1];
    const len = next ? (next.bar - c.bar) * c.meter : Infinity;
    const seg = { bar: c.bar, t, beat, bpm0: c.bpm, bpm1: next && next.ramp ? next.bpm : c.bpm, meter: c.meter, len, ramp: !!c.ramp };
    segs.push(seg);
    if (next) { t += secIn(seg, len); beat += len; }
  }
  cacheKey = { tempos, bpm, meter }; cacheVal = segs;
  return segs;
}

const slope = (seg) => (Number.isFinite(seg.len) && seg.len > 0 ? (seg.bpm1 - seg.bpm0) / seg.len : 0);
/** Seconds from the start of a segment to `x` beats into it. */
export function secIn(seg, x) {
  const k = slope(seg);
  if (Math.abs(k) < 1e-12) return (60 * x) / seg.bpm0;
  return (60 / k) * Math.log((seg.bpm0 + k * x) / seg.bpm0);
}
/** Beats from the start of a segment to `dt` seconds into it. */
export function beatsIn(seg, dt) {
  const k = slope(seg);
  if (Math.abs(k) < 1e-12) return (dt * seg.bpm0) / 60;
  return (seg.bpm0 * (Math.exp((k * dt) / 60) - 1)) / k;
}

/** The segment playing at `sec`. */
export function segAt(s, sec) {
  const segs = tempoSegments(s);
  let lo = 0, hi = segs.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (segs[mid].t <= sec + 1e-9) lo = mid; else hi = mid - 1; }
  return segs[lo];
}
function segAtBeat(s, beat) {
  const segs = tempoSegments(s);
  let lo = 0, hi = segs.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (segs[mid].beat <= beat + 1e-9) lo = mid; else hi = mid - 1; }
  return segs[lo];
}
function segAtBar(s, bar) {
  const segs = tempoSegments(s);
  let lo = 0, hi = segs.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (segs[mid].bar <= bar) lo = mid; else hi = mid - 1; }
  return segs[lo];
}

/** The tempo (BPM) at `sec` — mid-ramp, the tempo at that moment. */
export function tempoAt(s, sec) {
  const seg = segAt(s, Math.max(0, sec));
  return seg.bpm0 + slope(seg) * Math.min(seg.len, beatsIn(seg, Math.max(0, sec) - seg.t));
}
export const meterAt = (s, sec) => segAt(s, Math.max(0, sec)).meter;

/** Beats from the top of the song to `sec` (fractional). */
export function beatAt(s, sec) {
  const seg = segAt(s, Math.max(0, sec));
  return seg.beat + beatsIn(seg, Math.max(0, sec) - seg.t);
}
/** The second at which beat `b` (from the top, fractional) falls. */
export function timeAtBeat(s, b) {
  const seg = segAtBeat(s, Math.max(0, b));
  return seg.t + secIn(seg, Math.max(0, b) - seg.beat);
}
/** Where bar `bar` (1-based) starts, plus `beat` beats (0-based, fractional) into it. */
export function timeAtBar(s, bar, beat = 0) {
  const n = Math.max(1, Math.floor(bar));
  const seg = segAtBar(s, n);
  return timeAtBeat(s, seg.beat + (n - seg.bar) * seg.meter + Math.max(0, beat));
}

/** { bar, beat, tick } at `sec`: 1-based bar and beat, ticks 0–959, the meter of that bar respected. */
export function barsBeatsOf(s, sec) {
  const seg = segAt(s, Math.max(0, sec));
  const x = beatsIn(seg, Math.max(0, sec) - seg.t) + 1e-9;
  const bar = seg.bar + Math.floor(x / seg.meter);
  const inBar = x - Math.floor(x / seg.meter) * seg.meter;
  return { bar, beat: Math.floor(inBar) + 1, tick: Math.min(959, Math.floor((inBar - Math.floor(inBar)) * 960)) };
}

/** The nearest grid line to `sec`, a line every `step` beats counted from each bar line, so a 3/4 bar after a 4/4 one starts a
 *  fresh grid instead of being snapped off its own downbeat. */
export function snapToGrid(s, sec, step) {
  const t = Math.max(0, sec);
  const seg = segAt(s, t);
  const segs = tempoSegments(s);
  const next = segs[segs.indexOf(seg) + 1];
  const x = beatsIn(seg, t - seg.t);
  const bar = Math.floor(x / seg.meter + 1e-9) * seg.meter;          // the bar this second is in
  const inBar = x - bar;
  const lo = bar + Math.floor(inBar / step + 1e-9) * step;
  const cands = [lo, lo + step, bar + seg.meter].filter((b) => b <= seg.len + 1e-9).map((b) => seg.t + secIn(seg, b));
  if (next) cands.push(next.t);
  cands.push(seg.t);
  return cands.reduce((best, c) => (Math.abs(c - t) < Math.abs(best - t) ? c : best), cands[0]);
}

/** Every bar line and beat between `from` and `to` seconds: [{ t, bar, beat (1-based), down }]. Capped, for the ruler and the click. */
export function beatsBetween(s, from, to, cap = 20000) {
  const out = [];
  let b = Math.max(0, Math.ceil(beatAt(s, Math.max(0, from)) - 1e-6));
  while (out.length < cap) {
    const t = timeAtBeat(s, b);
    if (t > to + 1e-9) break;
    const seg = segAtBeat(s, b);
    const x = b - seg.beat;
    const inBar = ((x % seg.meter) + seg.meter) % seg.meter;
    out.push({ t, bar: seg.bar + Math.floor(x / seg.meter + 1e-9), beat: Math.round(inBar) + 1, down: Math.abs(inBar) < 1e-6 });
    b += 1;
  }
  return out;
}

/** Bar lines only between `from` and `to`: [{ t, bar }]. */
export function barsBetween(s, from, to, cap = 4000) {
  const out = [];
  let bar = barsBeatsOf(s, Math.max(0, from)).bar;
  if (timeAtBar(s, bar) < from - 1e-9) bar += 1;
  while (out.length < cap) {
    const t = timeAtBar(s, bar);
    if (t > to + 1e-9) break;
    out.push({ t, bar });
    bar += 1;
  }
  return out;
}

/** The changes as the ruler shows them: [{ t, bar, bpm, meter, ramp, label }]. */
export function tempoMarks(s) {
  return tempoSegments(s).slice(1).map((g) => ({
    t: g.t, bar: g.bar, bpm: g.bpm0, meter: g.meter, ramp: g.ramp,
    label: `${g.ramp ? "↗" : "♩"}${fmtBpm(g.bpm0)}${g.meter !== tempoSegments(s)[tempoSegments(s).indexOf(g) - 1].meter ? ` ${g.meter}/4` : ""}`,
  }));
}
export const fmtBpm = (b) => (Math.round(b * 100) % 100 ? String(Math.round(b * 100) / 100) : String(Math.round(b)));

/** Add or replace the change at `bar` (bar 1 is the session's own tempo, set with setSession). */
export function setTempoChange(s, bar, { bpm, meter, ramp } = {}) {
  const n = Math.round(num(bar, NaN));
  if (!(n >= 2)) return s;
  const list = cleanTempos(s.tempos);
  const prev = list.filter((c) => c.bar < n).at(-1) || { bpm: s.bpm, meter: s.meter };
  const here = list.find((c) => c.bar === n);
  if (!here && list.length >= MAX_TEMPOS) return s;
  const c = { bar: n, bpm: num(bpm, here?.bpm ?? prev.bpm), meter: num(meter, here?.meter ?? prev.meter), ramp: ramp ?? !!here?.ramp };
  return { ...s, tempos: cleanTempos([...list.filter((x) => x.bar !== n), c]) };
}
export const removeTempoChange = (s, bar) => ({ ...s, tempos: cleanTempos(s.tempos).filter((c) => c.bar !== Math.round(Number(bar))) });

/** A sentence for the header: "120 BPM" or "120 BPM · 7 changes (now 96 BPM, 3/4)". */
export function tempoSummary(s, at = 0) {
  if (!hasTempoChanges(s)) return `${fmtBpm(s.bpm)} BPM`;
  const n = s.tempos.length, now = tempoAt(s, at), m = meterAt(s, at);
  return `${fmtBpm(s.bpm)} BPM · ${n} change${n === 1 ? "" : "s"} (here ${fmtBpm(Math.round(now * 10) / 10)} BPM, ${m}/4)`;
}
