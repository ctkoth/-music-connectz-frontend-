// Keyframes for a clip's picture: size, position and opacity changing over time —
// Vegas's Pan/Crop, the thing that makes a still photo drift or a title slide in.
// Pure maths so it runs (and is tested) under plain node.
//
// A key is `{ t, scale, x, y, opacity }`: `t` is seconds from the START OF THE CLIP
// (so moving the clip moves its animation with it), and every key holds all four
// values. Between two keys a value changes in a straight line; before the first key
// and after the last it HOLDS that key. With no keys a clip uses its own static
// Size / Left-right / Up-down / Opacity, exactly as before this existed.
//
// Nothing is guessed: a key is a number a member put there.

const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const MAX_KEYS = 24;
export const MAX_T = 3600;
export const SAME_SPOT = 0.05;   // two keys closer than this are the same key
export const FIELDS = {
  scale: { label: "Size", min: 5, max: 300, unit: "%" },
  x: { label: "Left / right", min: -100, max: 100, unit: "%" },
  y: { label: "Up / down", min: -100, max: 100, unit: "%" },
  opacity: { label: "Opacity", min: 0, max: 100, unit: "%" },
};

/** The clip's own values — what it looks like with no animation. */
export const staticOf = (c) => ({
  scale: clamp(num(c?.scale, 100), FIELDS.scale.min, FIELDS.scale.max),
  x: clamp(num(c?.x, 0), FIELDS.x.min, FIELDS.x.max),
  y: clamp(num(c?.y, 0), FIELDS.y.min, FIELDS.y.max),
  opacity: clamp(num(c?.opacity, 100), FIELDS.opacity.min, FIELDS.opacity.max),
});

function cleanKey(k, fallback) {
  const out = { t: clamp(num(k?.t, 0), 0, MAX_T) };
  for (const [f, s] of Object.entries(FIELDS)) out[f] = clamp(num(k?.[f], fallback[f]), s.min, s.max);
  return out;
}

/** Sorted, in range, no two on the same spot (the later wins), at most MAX_KEYS. */
export function cleanKeys(keys, fallback = staticOf(null)) {
  if (!Array.isArray(keys)) return [];
  const sorted = keys.filter((k) => k && typeof k === "object").map((k) => cleanKey(k, fallback)).sort((a, b) => a.t - b.t);
  const out = [];
  for (const k of sorted) {
    if (out.length && k.t - out[out.length - 1].t < SAME_SPOT) out[out.length - 1] = k;
    else out.push(k);
  }
  return out.slice(0, MAX_KEYS);
}

/** What the picture looks like `rel` seconds into the clip. */
export function animAt(c, rel) {
  const keys = c?.keys;
  const base = staticOf(c);
  if (!keys || !keys.length) return base;
  if (rel <= keys[0].t) return pick(keys[0]);
  const last = keys[keys.length - 1];
  if (rel >= last.t) return pick(last);
  let i = 0;
  while (keys[i + 1].t <= rel) i++;
  const a = keys[i], b = keys[i + 1];
  const k = (rel - a.t) / (b.t - a.t);
  const out = {};
  for (const f of Object.keys(FIELDS)) out[f] = a[f] + (b[f] - a[f]) * k;
  return out;
}
const pick = (k) => ({ scale: k.scale, x: k.x, y: k.y, opacity: k.opacity });

/** The index of a key within SAME_SPOT of `rel`, or -1. */
export const keyIndexAt = (keys, rel) => (keys || []).findIndex((k) => Math.abs(k.t - rel) < SAME_SPOT);

/**
 * Change values AT `rel`, the way Vegas's auto-key does: a key already there is edited, otherwise a new key
 * is made holding what the picture looks like right now with the change on top. The first key on a clip
 * with none also plants one at its start holding the static look, so the animation begins where the
 * clip began instead of jumping to the first key.
 */
export function setKeyAt(c, rel, patch) {
  const t = clamp(num(rel, 0), 0, MAX_T);
  const keys = (c.keys || []).map((k) => ({ ...k }));
  const i = keyIndexAt(keys, t);
  const here = animAt(c, t);
  if (i >= 0) {
    keys[i] = cleanKey({ ...keys[i], ...patch, t: keys[i].t }, here);
    return cleanKeys(keys, here);
  }
  if (!keys.length && t >= SAME_SPOT) keys.push(cleanKey({ ...staticOf(c), t: 0 }, here));
  keys.push(cleanKey({ ...here, ...patch, t }, here));
  return cleanKeys(keys, here);
}

export const removeKeyAt = (keys, i) => (keys || []).filter((_, j) => j !== i);

/**
 * The start edge moved `d` seconds into the clip (positive trims it in, negative gives it back). The
 * animation stays on the same frames: later keys shift, and a trim in plants a key at the new start
 * holding what the picture looked like there.
 */
export function rebaseKeys(c, d) {
  const keys = c.keys || [];
  if (!keys.length || !d) return keys;
  if (d < 0) return keys.map((k) => ({ ...k, t: k.t - d }));
  const start = { ...animAt(c, d), t: 0 };
  return cleanKeys([start, ...keys.filter((k) => k.t > d + SAME_SPOT).map((k) => ({ ...k, t: k.t - d }))], staticOf(c));
}

/** A cut at `into` seconds: the first half keeps what is before it and ends on the cut's value; the second begins on it. */
export function splitKeys(c, into) {
  const keys = c.keys || [];
  if (!keys.length) return [[], []];
  const here = { ...animAt(c, into), t: into };
  const a = cleanKeys([...keys.filter((k) => k.t < into - SAME_SPOT), here], staticOf(c));
  return [a, rebaseKeys(c, into)];
}

/** Hold what the picture looks like at `rel` for the whole clip and drop the animation. */
export function freezeAt(c, rel) {
  return { ...animAt(c, rel), keys: [] };
}
