// Region / batch render (Reaper): every clip on its own file, as it sounds in the mix (effects on, fader and pan not printed, same as
// Freeze). This is the list of what would be rendered and what each file is called; the render itself is the Workspace's printTrack.
import { playlistOf, endOf } from "./session.js";

export const MAX_BATCH = 64;          // the engine's bound (a download per clip), not a plan's number
export const TAIL = 3;                // seconds of reverb/delay kept past a clip, the same tail Freeze keeps

const safe = (s) => String(s || "").replace(/[^\w-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "clip";

/** Clips that would be rendered: every clip on every track's playing take, skipping muted tracks. `limit` cuts the list and says how many were left. */
export function batchPlan(session, { limit = MAX_BATCH } = {}) {
  const all = [];
  for (const t of session.tracks || []) {
    if (t.mute) continue;
    for (const r of playlistOf(t).regions || []) all.push({ id: r.id, trackId: t.id, track: t.name, name: r.name, start: r.at, end: endOf(r) });
  }
  all.sort((a, b) => a.start - b.start || String(a.track).localeCompare(String(b.track)));
  const used = new Map();
  const clips = all.slice(0, limit).map((c, i) => {
    const base = `${String(i + 1).padStart(2, "0")}-${safe(c.track)}-${safe(c.name)}`;
    const n = (used.get(base) || 0) + 1; used.set(base, n);
    return { ...c, file: `${n > 1 ? `${base}-${n}` : base}.wav` };
  });
  return { clips, total: all.length, left: Math.max(0, all.length - clips.length) };
}

/** Rough size of the files before anything is rendered: 24-bit stereo at 48 kHz, with the tail. */
export function batchMb(plan) {
  return plan.clips.reduce((n, c) => n + (c.end - c.start + TAIL) * 48000 * 2 * 3, 0) / 1048576;
}
