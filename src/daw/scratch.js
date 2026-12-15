// Scratch pads (Studio One's): try an arrangement idea without losing the one you have. A pad is a named copy of the song's
// ARRANGEMENT (tracks, sections, markers, loop) kept beside it on the session; the sound itself is shared, never duplicated.
// Opening a pad swaps it in for the live arrangement and says so — the arrangement you had is kept as its own pad first (once,
// unless an identical one is already there), so nothing is ever lost by looking. Pure and tested.
import { uid } from "./session.js";

export const MAX_PADS = 8;                           // the engine's bound (each pad is a copy of the tracks), not a tier
const KEEP = ["tracks", "sections", "markers", "loop"];

const take = (s) => JSON.parse(JSON.stringify(Object.fromEntries(KEEP.filter((k) => s[k] !== undefined).map((k) => [k, s[k]]))));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const padsOf = (s) => (Array.isArray(s.pads) ? s.pads : []);

/** The arrangement as it is, as a pad. `null` when the pads are full. */
export function savePad(s, name) {
  if (padsOf(s).length >= MAX_PADS) return null;
  const n = padsOf(s).length + 1;
  return { ...s, pads: [...padsOf(s), { id: uid("pad"), name: String(name || `Idea ${n}`).slice(0, 40), snap: take(s) }] };
}
/** Does the live arrangement equal this pad? */
export const isOpen = (s, pad) => same(take(s), pad.snap);

/** Swap a pad in. The arrangement being replaced is kept as a pad first when no pad already holds it and there is room. */
export function openPad(s, id) {
  const pad = padsOf(s).find((p) => p.id === id);
  if (!pad || isOpen(s, pad)) return { session: s, kept: false };
  let base = s, kept = false;
  if (!padsOf(s).some((p) => isOpen(s, p)) && padsOf(s).length < MAX_PADS) { base = savePad(s, "Before " + pad.name.slice(0, 30)); kept = true; }
  const next = { ...base, ...JSON.parse(JSON.stringify(pad.snap)) };
  for (const k of KEEP) if (pad.snap[k] === undefined) delete next[k];
  return { session: next, kept };
}
export const renamePad = (s, id, name) => ({ ...s, pads: padsOf(s).map((p) => (p.id === id ? { ...p, name: String(name || p.name).slice(0, 40) } : p)) });
export const deletePad = (s, id) => ({ ...s, pads: padsOf(s).filter((p) => p.id !== id) });
/** Pads left alone by a reload: only well-formed ones, at most MAX_PADS. */
export function cleanPads(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter((p) => p && typeof p.id === "string" && p.snap && Array.isArray(p.snap.tracks) && p.snap.tracks.length)
    .slice(0, MAX_PADS).map((p) => ({ id: p.id, name: String(p.name || "Idea").slice(0, 40), snap: p.snap }));
}
/** Every source a pad still uses, so pruning never takes the sound out from under one. */
export function padSources(s) {
  const used = new Set();
  padsOf(s).forEach((p) => p.snap.tracks.forEach((t) => (t.playlists || []).forEach((pl) => (pl.regions || []).forEach((r) => used.add(r.src)))));
  return used;
}
