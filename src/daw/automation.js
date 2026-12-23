// Automation: a track's volume, pan and effect settings drawn over time, shared by every DawZ workflow.
//
// A lane is a list of points { t (seconds), v (dB for volume, −1…+1 for pan) } and an on/off
// ("read"). While a lane is on and has points it IS the fader (or the pan knob): the static value
// is used only when the lane is off or empty. That is how Pro Tools, Logic and Reaper read it.
//
// The engine schedules a lane as straight-line ramps on the Web Audio param (`schedule`), and the
// screen draws it with `valueAt`. Both interpolate the same way — volume in linear GAIN, because
// that is what `linearRampToValueAtTime` does on a GainNode; pan linearly — so the line the member
// sees is the level they hear, and the bounce (an OfflineAudioContext given the same calls) holds it.
//
// An EFFECT's setting can have a lane too: its key is `fx:<type>:<insertId>:<param>` (the type is in the key so the lane's
// range is known without the track). The engine cannot ramp an effect's setting the way it ramps a fader, because an effect
// is several nodes moved by its own `update`, so it is stepped every FX_STEP seconds — live by a timer, in the bounce by
// suspending the render at the same instants — and the value at each step is `valueAt`, straight-line between points.
// Settings whose change rebuilds the effect (a reverb's decay or type, a tempo sync that jumps the delay time) are not offered.
import { PLUGINS, dbToGain } from "./plugins.js";
import { modulated } from "./lfo.js";

export const PARAMS = {
  volume: { label: "Volume", min: -60, max: 12, unit: "dB", rest: 0 },
  pan: { label: "Pan", min: -1, max: 1, unit: "", rest: 0 },
};
export const FX_STEP = 0.025;
const NOT_AUTOMATABLE = new Set(["decay", "type", "sync", "mode", "slope"]);

export const fxKey = (ins, p) => `fx:${ins.type}:${ins.id}:${p}`;
/** { type, id, p } for an effect lane's key, or null for volume / pan / junk. */
export function parseFx(key) {
  const m = /^fx:([a-z0-9]+):([^:]+):([a-zA-Z0-9]+)$/.exec(String(key || ""));
  if (!m || !PLUGINS[m[1]]?.params?.[m[3]] || NOT_AUTOMATABLE.has(m[3])) return null;
  return { type: m[1], id: m[2], p: m[3] };
}
/** The settings of an effect that can carry a lane: [{ key, p, label }]. */
export const automatable = (ins) => Object.entries(PLUGINS[ins?.type]?.params || {})
  .filter(([p]) => !NOT_AUTOMATABLE.has(p))
  .map(([p, sp]) => ({ key: fxKey(ins, p), p, label: `${PLUGINS[ins.type].label} · ${sp.label}` }));
/** Range and label of any lane, built-in or effect. */
export function specOf(param) {
  if (PARAMS[param]) return PARAMS[param];
  const f = parseFx(param);
  if (!f) return null;
  const sp = PLUGINS[f.type].params[f.p];
  return { label: `${PLUGINS[f.type].label} · ${sp.label}`, min: sp.min, max: sp.max, unit: sp.unit || "", rest: sp.default, fx: f };
}
export const MAX_POINTS = 2000;          // per lane: about 30 points a second for a minute of writing
export const SAME_SPOT = 0.01;           // a point closer than 10 ms to another replaces it
export const WRITE_SPACING = 0.03;       // a fader written while playing keeps a point every 30 ms at most
export const WRITE_TOLERANCE = { volume: 0.25, pan: 0.01 };   // and drops ones the line already passes through

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
export const gainToDb = (g) => (g <= 1e-3 ? -60 : clamp(20 * Math.log10(g), -60, 12));
const clampV = (param, v) => { const sp = specOf(param); return clamp(num(v, sp.rest), sp.min, sp.max); };

/** A lane as stored: on/off and its points sorted by time, junk dropped. */
export function cleanLane(param, raw) {
  const pts = (Array.isArray(raw?.points) ? raw.points : [])
    .map((p) => ({ t: Math.max(0, num(p?.t, NaN)), v: clampV(param, p?.v) }))
    .filter((p) => Number.isFinite(p.t))
    .sort((a, b) => a.t - b.t)
    .slice(0, MAX_POINTS);
  return { on: raw?.on !== false, points: pts };
}

/** A track's automation repaired. Missing lanes are simply absent; an effect lane is kept only while its effect is on the
 *  track (by id and type), so deleting an effect takes its lanes with it. */
export function cleanAuto(raw, inserts = []) {
  const out = {};
  for (const p of Object.keys(PARAMS)) if (raw && raw[p]) out[p] = cleanLane(p, raw[p]);
  const have = new Set((Array.isArray(inserts) ? inserts : []).map((i) => `${i?.type}:${i?.id}`));
  for (const k of Object.keys(raw || {})) {
    const f = parseFx(k);
    if (f && have.has(`${f.type}:${f.id}`)) out[k] = cleanLane(k, raw[k]);
  }
  return out;
}

/** An effect's settings at timeline second `t`: its own, with every lane that is reading put in. */
export function fxParamsAt(track, ins, t, bpm = 120) {
  const q = { ...(ins.params || {}) };
  for (const a of automatable(ins)) if (reads(track, a.key)) q[a.p] = valueAt(a.key, track.auto[a.key].points, t);
  return modulated(q, ins.mods, PLUGINS[ins.type]?.params, t, bpm);   // a live LFO moves what the lane (or the knob) says
}
/** Does this track have any effect lane that is reading? */
export const readsFx = (track) => Object.keys(track?.auto || {}).some((k) => k.startsWith("fx:") && reads(track, k))
  || (track?.inserts || []).some((i) => i?.on !== false && i?.mods?.length);

export const laneOf = (track, param) => track?.auto?.[param] || { on: true, points: [] };
/** Is this lane what the param follows right now? */
export const reads = (track, param) => !!(track?.auto?.[param]?.on && track.auto[param].points.length);
/** How many lanes in the session hold any points — what the tier counts. */
export const laneCount = (session) => session.tracks.reduce((n, t) => n + Object.keys(t.auto || {}).filter((p) => t.auto[p]?.points?.length).length, 0);

const toRaw = (param, v) => (param === "volume" ? dbToGain(v) : v);
const fromRaw = (param, x) => (param === "volume" ? gainToDb(x) : x);

/** The lane's value at time `time`: the first point's before it, the last point's after it, a straight line between (in gain for volume). */
export function valueAt(param, points, time, fallback = specOf(param)?.rest ?? 0) {
  if (!points || !points.length) return fallback;
  if (time <= points[0].t) return points[0].v;
  const last = points[points.length - 1];
  if (time >= last.t) return last.v;
  let lo = 0, hi = points.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (points[mid].t <= time) lo = mid; else hi = mid; }
  const a = points[lo], b = points[hi];
  const f = b.t > a.t ? (time - a.t) / (b.t - a.t) : 1;
  return fromRaw(param, toRaw(param, a.v) + (toRaw(param, b.v) - toRaw(param, a.v)) * f);
}

/** Add a point (replacing one within SAME_SPOT of it). Returns the new lane. */
export function addPoint(param, lane, t, v) {
  const p = { t: Math.max(0, num(t, 0)), v: clampV(param, v) };
  const pts = lane.points.filter((x) => Math.abs(x.t - p.t) >= SAME_SPOT);
  if (pts.length >= MAX_POINTS) return lane;
  pts.push(p);
  pts.sort((a, b) => a.t - b.t);
  return { ...lane, points: pts };
}

/** Move point i, kept between its neighbours so the lane never reorders under a drag. */
export function movePoint(param, lane, i, t, v) {
  if (i < 0 || i >= lane.points.length) return lane;
  const lo = i > 0 ? lane.points[i - 1].t + SAME_SPOT : 0;
  const hi = i < lane.points.length - 1 ? lane.points[i + 1].t - SAME_SPOT : Infinity;
  const pts = lane.points.slice();
  pts[i] = { t: clamp(num(t, pts[i].t), lo, Math.max(lo, hi)), v: clampV(param, v) };
  return { ...lane, points: pts };
}

export const removePoint = (lane, i) => ({ ...lane, points: lane.points.filter((_, k) => k !== i) });

/** Drop points the line already passes through (within `tol`), and any closer than `spacing` to the one kept before. */
export function thin(param, points, tol = WRITE_TOLERANCE[param] ?? (specOf(param).max - specOf(param).min) * 0.002, spacing = WRITE_SPACING) {
  if (points.length <= 2) return points.slice();
  const spaced = [points[0]];
  for (let i = 1; i < points.length - 1; i++) if (points[i].t - spaced[spaced.length - 1].t >= spacing) spaced.push(points[i]);
  spaced.push(points[points.length - 1]);
  const out = [spaced[0]];
  for (let i = 1; i < spaced.length - 1; i++) {
    const a = out[out.length - 1], b = spaced[i + 1];
    if (Math.abs(valueAt(param, [a, b], spaced[i].t) - spaced[i].v) > tol) out.push(spaced[i]);
  }
  out.push(spaced[spaced.length - 1]);
  return out;
}

/**
 * Write what the member did with the fader while it played (latch): everything the lane had
 * between the first and last written moments is replaced by what was written, thinned. A point
 * at each edge keeps the lane's own values either side of the pass.
 */
export function writePass(param, lane, written) {
  if (!written || written.length < 1) return lane;
  const w = written.map((p) => ({ t: Math.max(0, p.t), v: clampV(param, p.v) })).sort((a, b) => a.t - b.t);
  const from = w[0].t, to = w[w.length - 1].t;
  const kept = lane.points.filter((p) => p.t < from - SAME_SPOT || p.t > to + SAME_SPOT);
  const pts = [...kept, ...thin(param, w)].sort((a, b) => a.t - b.t).slice(0, MAX_POINTS);
  return { on: true, points: pts };
}

/**
 * Trim (Pro Tools' Trim mode) — volume only: the fader moves the lane UP OR DOWN by how far it is from where it started, and
 * keeps the shape. `written` are the fader's positions in the pass and `startDb` where it sat when the pass began; inside the
 * pass every point the lane had is moved by the offset at its moment, and the offset is laid in as points of its own, so a
 * fade drawn before stays a fade, 3 dB louder. Outside the pass nothing moves. An empty lane has no shape to keep, so the pass
 * is written as the fader values (startDb is the flat line the offset is measured from).
 */
export function trimPass(lane, written, startDb) {
  const param = "volume";
  if (!written || written.length < 1) return lane;
  const w = written.map((p) => ({ t: Math.max(0, p.t), d: clampV(param, p.v) - clampV(param, startDb) })).sort((a, b) => a.t - b.t);
  const from = w[0].t, to = w[w.length - 1].t;
  const base = lane.points;
  const offsetAt = (t) => valueAt("pan", w.map((x) => ({ t: x.t, v: x.d })), t, 0);   // straight-line in dB, as a fader moves
  const baseAt = (t) => (base.length ? valueAt(param, base, t) : clampV(param, startDb));
  const inside = [...new Set([...w.map((x) => x.t), ...base.filter((p) => p.t >= from - 1e-9 && p.t <= to + 1e-9).map((p) => p.t)])].sort((a, b) => a - b);
  const moved = inside.map((t) => ({ t, v: clampV(param, baseAt(t) + offsetAt(t)) }));
  const edges = [];
  if (base.length) {                                    // hold the lane's own value either side of the pass
    if (from - SAME_SPOT * 2 > 0) edges.push({ t: from - SAME_SPOT * 2, v: baseAt(from - SAME_SPOT * 2) });
    edges.push({ t: to + SAME_SPOT * 2, v: baseAt(to + SAME_SPOT * 2) });
  }
  const kept = base.filter((p) => p.t < from - SAME_SPOT * 2 - 1e-9 || p.t > to + SAME_SPOT * 2 + 1e-9);
  return { on: true, points: [...kept, ...edges, ...thin(param, moved)].sort((a, b) => a.t - b.t).slice(0, MAX_POINTS) };
}

/**
 * Put a lane on a Web Audio param for playback starting at timeline second `from`, which the
 * context plays at its time `t0`. `scale` multiplies the raw value (0 for a muted track).
 */
export function schedule(audioParam, param, lane, from, t0, scale = 1) {
  const pts = lane.points;
  audioParam.cancelScheduledValues(0);
  audioParam.setValueAtTime(toRaw(param, valueAt(param, pts, from)) * scale, t0);
  for (const p of pts) {
    if (p.t <= from) continue;
    audioParam.linearRampToValueAtTime(toRaw(param, p.v) * scale, t0 + (p.t - from));
  }
}
