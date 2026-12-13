// A live pattern clip's two halves, kept apart from session.js so session.js can import them: the SNAPSHOT of a rack pattern a session carries
// (`session.patterns[id]`) and the LINK a Playlist clip holds to it (`region.pat`). Pure; patterns are the rack's shape (rack.js), cleaned by it.
import { cleanPattern } from "./rack.js";

export const MAX_SNAPSHOTS = 16;
const clampSwing = (v) => { const n = Number(v); return Number.isFinite(n) ? Math.min(0.6, Math.max(0, n)) : 0; };

/** Everything that changes how a pattern SOUNDS, as one string. Equal strings render equal audio; a name change is not a change. */
export function patHash(pattern, swing = 0) {
  const ch = (pattern?.channels || []).map((c) => `${c.voice}:${Math.round((c.vol ?? 0) * 100)}:${c.note}:${(c.steps || []).map((x) => (x ? 1 : 0)).join("")}`).join("|");
  return `${Math.round(clampSwing(swing) * 100)}~${ch}`;
}

/** A snapshot is the rack pattern plus the swing it was heard with. */
export function snapshotOf(pattern, swing = 0) {
  const p = cleanPattern(pattern, 0);
  return { ...p, swing: clampSwing(swing) };
}

/** The session's snapshots, repaired: at most MAX_SNAPSHOTS, each keyed by its own id. */
export function cleanSnapshots(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw).slice(0, MAX_SNAPSHOTS)) {
    if (!v || typeof v !== "object") continue;
    const snap = snapshotOf({ ...v, id: v.id || k }, v.swing);
    out[snap.id] = snap;
  }
  return out;
}

/** A clip's link, repaired, or null. It only survives while the snapshot it names exists. */
export function cleanPat(raw, snapshots) {
  if (!raw || typeof raw !== "object" || typeof raw.id !== "string" || !snapshots?.[raw.id]) return null;
  const bars = Math.round(Number(raw.bars));
  const bpm = Number(raw.bpm);
  if (!(bars >= 1 && bars <= 64) || !(bpm > 0)) return null;
  return { id: raw.id, bars, bpm: Math.round(bpm * 1000) / 1000, hash: String(raw.hash || "").slice(0, 600) };
}
