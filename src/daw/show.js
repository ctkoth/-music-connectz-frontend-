// The Show page's logic (Studio Dragon's answer to Studio One's Show Page): the song as a short list of CUES you jump between, read from what the
// session already holds. Sections are the cues; with none, the markers are. Pure: nothing here plays anything or changes the session.
export const NO_CUES = "Name some song sections in Arrange (or drop markers on the ruler) and they become the cues here.";

/** The song's cues in time order: [{ id, name, at, end|null, color|null }]. A section's `end` is its own; a marker's runs to the next cue. */
export function cuesOf(s) {
  const secs = (s?.sections || []).filter((x) => Number.isFinite(x?.start));
  if (secs.length) return secs.map((x) => ({ id: x.id, name: x.name || "Section", at: x.start, end: x.end ?? null, color: x.color || null, kind: "section" })).sort((a, b) => a.at - b.at);
  const marks = (s?.markers || []).filter((m) => Number.isFinite(m?.t ?? m?.at));
  return marks.map((m, i) => ({ id: String(m.id ?? i), name: m.name || m.label || `Mark ${i + 1}`, at: m.t ?? m.at, end: null, color: null, kind: "marker" })).sort((a, b) => a.at - b.at);
}

/** Index of the cue the playhead is in (the last one that has started), or -1 before the first. */
export function currentIndex(cues, t) {
  let at = -1;
  for (let i = 0; i < cues.length; i++) { if (cues[i].at <= t + 1e-6) at = i; else break; }
  return at;
}

/** Seconds until the next cue starts, or null when this is the last one (never a made-up end). */
export function untilNext(cues, t) {
  const i = currentIndex(cues, t);
  const next = cues[i + 1];
  return next ? Math.max(0, next.at - t) : null;
}

/** Where a Next / Previous press goes. Previous inside the first 2 s of a cue goes to the one before, otherwise it restarts this one. */
export function stepTo(cues, t, dir) {
  if (!cues.length) return null;
  const i = currentIndex(cues, t);
  if (dir > 0) return cues[Math.min(cues.length - 1, i + 1)].at;
  if (i < 0) return cues[0].at;
  return t - cues[i].at > 2 || i === 0 ? cues[i].at : cues[i - 1].at;
}

export const clock = (sec) => { const s = Math.max(0, Math.round(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
