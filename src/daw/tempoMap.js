// A tempo and meter map: the song's tempo and time signature can change at a bar. The session's own `bpm` and `meter` are the map's
// first segment (from bar 1), and `s.tempo` holds the changes after it — [{ bar, bpm, meter }], `bar` 1-based and at least 2, sorted,
// one to a bar. With no changes everything here answers exactly what the single bpm and meter always did, so a session made before this
// existed is untouched.
//
// Audio stays where it is in SECONDS (a recording does not stretch because the tempo moved); the map only changes where the bars, beats,
// grid, click and bars|beats counter fall. That is the Pro Tools behaviour for audio on a time-based track, and the screen says so.
// Moving an earlier change moves every bar line after it, and the audio does not follow. Pure, so it is tested.

export const MAX_CHANGES = 64;
export const MAX_BAR = 999;
const BPM = { min: 30, max: 300 };
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);

/** Repair a stored map: integer bars 2..999, bpm 30..300, meter 1..12, sorted, one per bar, at most 64. Junk is dropped, never guessed at. */
export function cleanTempo(raw) {
  const seen = new Set();
  return (Array.isArray(raw) ? raw : [])
    .map((x) => ({ bar: Math.round(num(x?.bar, NaN)), bpm: clamp(Math.round(num(x?.bpm, NaN) * 100) / 100, BPM.min, BPM.max), meter: clamp(Math.round(num(x?.meter, 4)), 1, 12) }))
    .filter((x) => Number.isFinite(x.bar) && x.bar >= 2 && x.bar <= MAX_BAR && Number.isFinite(x.bpm))
    .sort((a, b) => a.bar - b.bar)
    .filter((x) => (seen.has(x.bar) ? false : (seen.add(x.bar), true)))
    .slice(0, MAX_CHANGES);
}

/** The map as segments: where each starts (bar, seconds and beats from the top) and how long a beat lasts in it. */
export function segments(s) {
  const out = [{ bar: 1, t0: 0, beats0: 0, bpm: s.bpm, meter: s.meter, beat: 60 / s.bpm }];
  for (const c of cleanTempo(s.tempo)) {
    const p = out[out.length - 1];
    const bars = c.bar - p.bar;
    out.push({ bar: c.bar, t0: p.t0 + bars * p.meter * p.beat, beats0: p.beats0 + bars * p.meter, bpm: c.bpm, meter: c.meter, beat: 60 / c.bpm });
  }
  return out;
}
export const hasChanges = (s) => Array.isArray(s.tempo) && s.tempo.length > 0;

const segAtTime = (segs, t) => { let i = 0; while (i + 1 < segs.length && segs[i + 1].t0 <= t + 1e-9) i++; return segs[i]; };
const segAtBeats = (segs, b) => { let i = 0; while (i + 1 < segs.length && segs[i + 1].beats0 <= b + 1e-9) i++; return segs[i]; };
const segAtBar = (segs, bar) => { let i = 0; while (i + 1 < segs.length && segs[i + 1].bar <= bar) i++; return segs[i]; };

/** Beats from the top of the song at a time (fractional). */
export const timeToBeats = (s, t) => { const g = segAtTime(segments(s), Math.max(0, t)); return g.beats0 + (Math.max(0, t) - g.t0) / g.beat; };
/** The time at a count of beats from the top. */
export const beatsToTime = (s, b) => { const g = segAtBeats(segments(s), Math.max(0, b)); return g.t0 + (Math.max(0, b) - g.beats0) * g.beat; };

/** Where a time is as bar | beat | tick (1-based, 960 ticks to a beat). */
export function positionAt(s, t) {
  const g = segAtTime(segments(s), Math.max(0, t));
  const rel = (Math.max(0, t) - g.t0) / g.beat;
  const whole = Math.floor(rel + 1e-9);
  return { bar: g.bar + Math.floor(whole / g.meter), beat: (whole % g.meter) + 1, tick: Math.min(959, Math.floor((rel - whole) * 960)), bpm: g.bpm, meter: g.meter };
}
/** The time of bar | beat | tick. */
export function timeAt(s, bar, beat = 1, tick = 0) {
  const g = segAtBar(segments(s), Math.max(1, bar));
  return g.t0 + ((Math.max(1, bar) - g.bar) * g.meter + (beat - 1) + tick / 960) * g.beat;
}
export const tempoAt = (s, t) => { const g = segAtTime(segments(s), Math.max(0, t)); return { bpm: g.bpm, meter: g.meter }; };

/** The Nth beat from the top: when it falls and whether it is the first of a bar (the click's accent). */
export function beatInfo(s, k) {
  const g = segAtBeats(segments(s), Math.max(0, k));
  return { t: g.t0 + (k - g.beats0) * g.beat, accent: Math.round(k - g.beats0) % g.meter === 0 };
}

/** The grid line nearest a time, with a grid of `gridBeats` beats (1/4 = 1 beat, 1/8 = 0.5 …). */
export const snapToGrid = (s, t, gridBeats) => beatsToTime(s, Math.round(timeToBeats(s, t) / gridBeats) * gridBeats);

/** Add or replace the change at `bar` (a bar below 2 changes the opening tempo and meter instead). Returns the new session. */
export function setTempoAt(s, bar, bpm, meter) {
  const b = Math.round(num(bar, 1)), v = clamp(Math.round(num(bpm, s.bpm) * 100) / 100, BPM.min, BPM.max), m = clamp(Math.round(num(meter, s.meter)), 1, 12);
  if (b <= 1) return { ...s, bpm: Math.round(v), meter: m };
  if (b > MAX_BAR) return s;
  const rest = cleanTempo(s.tempo).filter((c) => c.bar !== b);
  if (rest.length >= MAX_CHANGES) return s;
  return { ...s, tempo: cleanTempo([...rest, { bar: b, bpm: v, meter: m }]) };
}
export const removeTempoAt = (s, bar) => ({ ...s, tempo: cleanTempo(s.tempo).filter((c) => c.bar !== bar) });
