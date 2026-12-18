// Audio to MIDI: one voice or one instrument playing one note at a time becomes notes in the piano roll.
// It reads the pitch track autotune.js already makes (YIN, every HOP seconds) and turns it into notes. Pure and tested.
//
// What it is, said on the screen: ONE line of melody, pitches rounded to the nearest semitone, timing as played (the
// piano roll quantizes), every velocity the same because loudness is not read. Chords and drums are not notes it can
// find — it answers with fewer notes, or none, rather than inventing some.
import { HOP, detect } from "./autotune.js";

export const MIN_NOTE_MS = 80;       // shorter than this is a wobble between two notes, not a note
export const BRIDGE_MS = 40;         // a gap this short inside one pitch is the same note
export const MAX_NOTES = 2000;       // the engine's bound on one conversion
export const VELOCITY = 100;

export const midiOf = (f) => 69 + 12 * Math.log2(f / 440);

/** The middle of each five readings, so one stray reading cannot make a note of its own. */
function smooth(ps) {
  const out = ps.slice();
  for (let i = 0; i < ps.length; i++) {
    const w = [];
    for (let k = -2; k <= 2; k++) { const v = ps[i + k]; if (v != null) w.push(v); }
    if (ps[i] == null || w.length < 3) continue;
    w.sort((a, b) => a - b);
    out[i] = w[w.length >> 1];
  }
  return out;
}

/** track: [{t, f}] as detect() returns it. -> [[pitch, startBeat, lengthBeats, velocity]] */
export function notesFromPitch(track, { bpm = 120 } = {}) {
  const b = Math.min(300, Math.max(20, +bpm || 120)) / 60;
  const ps = smooth(track.map((r) => (r.f > 0 ? Math.round(midiOf(r.f)) : null)));
  // Runs of one pitch, in readings.
  const runs = [];
  for (let i = 0; i < ps.length; i++) {
    if (ps[i] == null) continue;
    const last = runs[runs.length - 1];
    if (last && last.p === ps[i] && i - last.end <= 1) last.end = i;
    else runs.push({ p: ps[i], start: i, end: i });
  }
  // A run too short to be a note is dropped; the same pitch either side of what is left (or of a short gap) is one note.
  const minReadings = Math.round(MIN_NOTE_MS / 1000 / HOP);
  const gap = Math.round(BRIDGE_MS / 1000 / HOP);
  const merged = [];
  for (const r of runs.filter((x) => x.end - x.start + 1 >= minReadings)) {
    const last = merged[merged.length - 1];
    if (last && last.p === r.p && r.start - last.end - 1 <= gap) last.end = r.end;
    else merged.push({ ...r });
  }
  const notes = [];
  for (const r of merged) {
    const t0 = track[r.start].t, t1 = track[r.end].t + HOP;
    notes.push([r.p, +(t0 * b).toFixed(4), +Math.max(0.05, (t1 - t0) * b).toFixed(4), VELOCITY]);
    if (notes.length >= MAX_NOTES) break;
  }
  return notes;
}

/** channels + rate straight from a track's audio. -> { notes, voicedShare } */
export function audioToNotes(channels, rate, { bpm = 120 } = {}) {
  const track = detect(channels, rate);
  const voiced = track.filter((r) => r.f > 0).length;
  return { notes: notesFromPitch(track, { bpm }), voicedShare: track.length ? voiced / track.length : 0 };
}
