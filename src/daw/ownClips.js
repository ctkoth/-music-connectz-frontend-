// The clip launcher's own clips: audio the member recorded or imported, offered as pads beside the engine's loops. Pure and tested.
// A pad loops, and the launcher books starts on the bar, so a clip is fitted to WHOLE BARS at the running tempo: cut where it is longer,
// followed by silence where it is shorter. It is never stretched, so the sound is the member's own, unchanged.
export const OWN_FAMILY = "Your clips";
export const MAX_OWN = 48;
export const MAX_OWN_BARS = 16;
export const ownId = (regionId) => `clip:${regionId}`;
export const isOwn = (id) => typeof id === "string" && id.startsWith("clip:");

/** The clips on the session's tracks, in track order, each as a pad entry. Muted tracks still count (a pad is its own thing). */
export function listOwnClips(session, playlistOf) {
  const out = [];
  for (const t of session?.tracks || []) {
    for (const r of playlistOf(t)?.regions || []) {
      if (!r?.src || !(r.out > r.in)) continue;
      out.push({ id: ownId(r.id), family: OWN_FAMILY, own: true, src: r.src, from: r.in, to: r.out, label: `${t.name} — ${String(r.name || "clip").slice(0, 30)}` });
      if (out.length >= MAX_OWN) return out;
    }
  }
  return out;
}

/** Whole bars a clip is fitted to: the nearest, at least one, at most MAX_OWN_BARS. */
export function barsFor(seconds, bpm, beatsPerBar = 4) {
  const bar = (60 / bpm) * beatsPerBar;
  return Math.max(1, Math.min(MAX_OWN_BARS, Math.round(seconds / bar)));
}

/** Frame range of a clip and the length it is fitted to: { start, frames (source), total (fitted) }. */
export function fitFrames(sampleRate, from, to, bpm, beatsPerBar = 4) {
  const bars = barsFor(to - from, bpm, beatsPerBar);
  const total = Math.round(bars * beatsPerBar * (60 / bpm) * sampleRate);
  const start = Math.round(from * sampleRate);
  const frames = Math.min(Math.round((to - from) * sampleRate), total);
  return { start, frames, total, bars };
}
