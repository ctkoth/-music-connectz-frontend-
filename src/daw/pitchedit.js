// Pitch editor (Melodyne-style, for ONE voice or ONE melody line): the pitch track autotune.js already reads is cut into NOTES, each note can be
// moved up or down (any amount, in semitones), have its vibrato / drift reduced or exaggerated, or be snapped to a key — and the result is laid
// down with the same TD-PSOLA the Autotune uses, so timing never moves. Pure (Float32Arrays and plain objects in and out), tested under node.
//
//   segment(track)            -> notes [{id, a, b, t0, t1, centre}]   `centre` is the note's own pitch in midi, to a fraction (the median of what was sung)
//   edits                     -> { [noteId]: { shift: semitones, vibrato: 0..2 } }   absent = untouched; vibrato 1 = as sung
//   buildTargets(...)         -> the per-reading {t, f, to} that psola() takes
//   renderEdit(...)           -> corrected channels
import { HOP, NOTE_NAMES, detect, psola, snap } from "./autotune.js";

export const MIN_NOTE_MS = 80;        // shorter than this is a wobble, not a note: left as sung, never editable
export const BRIDGE_MS = 40;          // a gap this short inside one note is still that note
export const SPLIT = 0.8;             // semitones away from the note's own pitch before the next reading may start a NEW note
export const SPLIT_READINGS = 3;      // ...and it has to stay there this many readings, so one stray reading is not a note
export const MAX_NOTES = 800;         // the editor's bound on one clip, not a plan's number
export const MAX_SHIFT = 12;          // semitones either way, the same bound a track's pitch has
export const GLIDE_MS = 30;           // the correction is blended over this long at a note's edges, so a move never clicks
export const MAX_SECONDS = 180;       // the longest stretch opened at once (the detector is the slow part)

export const midiOf = (f) => 69 + 12 * Math.log2(f / 440);
export const freqOf = (m) => 440 * 2 ** ((m - 69) / 12);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const median = (xs) => { const s = xs.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };

/** "A3" for a midi number (rounded). */
export const noteName = (m) => `${NOTE_NAMES[((Math.round(m) % 12) + 12) % 12]}${Math.floor(Math.round(m) / 12) - 1}`;

/** How far a note sits from the nearest semitone, in cents (positive = sharp). */
export const centsFromNote = (m) => Math.round((m - Math.round(m)) * 100);

/** track: [{t, f}] from detect(). -> notes. Readings that belong to no note are simply left as sung. */
export function segment(track) {
  const gap = Math.round(BRIDGE_MS / 1000 / HOP), minReadings = Math.round(MIN_NOTE_MS / 1000 / HOP);
  const notes = [];
  let cur = null, pend = [];
  const close = () => { if (cur) { notes.push(cur); cur = null; } pend = []; };
  const open = (i, m) => ({ a: i, b: i, ms: [m] });
  for (let i = 0; i < track.length; i++) {
    const f = track[i].f;
    if (!(f > 0)) { if (cur && i - cur.b > gap) close(); continue; }
    const m = midiOf(f);
    if (!cur) { cur = open(i, m); continue; }
    if (i - cur.b > gap) { close(); cur = open(i, m); continue; }
    if (Math.abs(m - median(cur.ms)) <= SPLIT) { cur.b = i; cur.ms.push(m); pend = []; continue; }
    pend.push({ i, m });
    // Held away from the note long enough, and agreeing with itself: that is the next note, and the stray readings were its start.
    if (pend.length >= SPLIT_READINGS && pend.every((p) => Math.abs(p.m - median(pend.map((q) => q.m))) <= SPLIT)) {
      const next = { a: pend[0].i, b: i, ms: pend.map((p) => p.m) };
      close(); cur = next;
    }
  }
  close();
  return notes
    .filter((n) => n.b - n.a + 1 >= minReadings)
    .slice(0, MAX_NOTES)
    .map((n, k) => ({ id: k + 1, a: n.a, b: n.b, t0: track[n.a].t, t1: track[n.b].t + HOP, centre: median(n.ms) }));
}

export const hasEdit = (e) => !!e && (Math.abs(e.shift || 0) > 1e-9 || (e.vibrato != null && Math.abs(e.vibrato - 1) > 1e-9));

/** A copy of `edits` with one note's values merged in; a note put back to "as sung" leaves no key. */
export function setEdit(edits, id, patch) {
  const cur = { shift: 0, vibrato: 1, ...(edits[id] || {}), ...patch };
  cur.shift = Math.round(clamp(+cur.shift || 0, -MAX_SHIFT, MAX_SHIFT) * 1000) / 1000;
  cur.vibrato = Math.round(clamp(cur.vibrato == null ? 1 : +cur.vibrato, 0, 2) * 100) / 100;
  const out = { ...edits };
  if (hasEdit(cur)) out[id] = cur; else delete out[id];
  return out;
}

/** Snap notes to the key: each note's shift becomes (nearest scale note to what was SUNG − where it sat) × amount. `ids` limits it (default: every note). */
export function snapEdits(notes, edits, { key = 0, scale = "chromatic", amount = 100, ids = null } = {}) {
  let out = edits;
  for (const n of notes) {
    if (ids && !ids.includes(n.id)) continue;
    out = setEdit(out, n.id, { shift: (snap(n.centre, key, scale) - n.centre) * (amount / 100) });
  }
  return out;
}

/** Where a note will sit (midi, to a fraction) once its edit is applied. */
export const targetMidi = (note, edit) => note.centre + (edit?.shift || 0);

/** The per-reading {t, f, to} for psola(): inside a note the pitch moves by shift and the drift around the note's centre is scaled by `vibrato`;
 *  elsewhere it is left alone. The correction (in semitones) is then averaged over ±GLIDE_MS/2 of its voiced neighbours, so a move eases in and out. */
export function buildTargets(track, notes, edits) {
  const n = track.length, delta = new Float32Array(n);
  for (const note of notes) {
    const e = edits[note.id];
    if (!hasEdit(e)) continue;
    const shift = e.shift || 0, vib = e.vibrato == null ? 1 : e.vibrato;
    for (let i = note.a; i <= note.b; i++) {
      if (!(track[i].f > 0)) continue;
      const m = midiOf(track[i].f);
      delta[i] = note.centre + shift + (m - note.centre) * vib - m;
    }
  }
  const k = Math.max(1, Math.round(GLIDE_MS / 1000 / HOP / 2));
  const smooth = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (!(track[i].f > 0)) continue;
    let s = 0, c = 0;
    for (let j = Math.max(0, i - k); j <= Math.min(n - 1, i + k); j++) if (track[j].f > 0) { s += delta[j]; c++; }
    smooth[i] = c ? s / c : 0;
  }
  return track.map(({ t, f }, i) => ({ t, f, to: f > 0 && smooth[i] ? freqOf(midiOf(f) + smooth[i]) : f }));
}

/** The whole job on already-detected audio. */
export const renderEdit = (channels, rate, track, notes, edits) => psola(channels, rate, buildTargets(track, notes, edits));

/** channels in -> everything the editor needs to draw and edit. */
export function analyse(channels, rate) {
  const track = detect(channels, rate);
  const voiced = track.filter((r) => r.f > 0).length;
  return { track, notes: segment(track), voicedShare: track.length ? voiced / track.length : 0 };
}

/** One line for the member about what an edit set does. */
export function describeEdits(notes, edits) {
  const ids = Object.keys(edits);
  if (!ids.length) return "Nothing moved yet.";
  const cents = notes.filter((n) => hasEdit(edits[n.id])).map((n) => Math.abs((edits[n.id].shift || 0) * 100));
  const avg = cents.length ? Math.round(cents.reduce((s, c) => s + c, 0) / cents.length) : 0;
  return `${ids.length} note${ids.length === 1 ? "" : "s"} changed — pitch moved about ${avg} cents on average.`;
}
