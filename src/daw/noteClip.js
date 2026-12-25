// A clip made from notes belongs to the bars, not to the clock. It keeps the notes it was made from (midiClip.js) and its sound is a render of them;
// this file says where each beat of that render falls, when the render no longer fits the song (the tempo changed, or the sound isn't on this
// device), and how a new one goes in without the clip leaving its bar or losing its trim. Recordings stay where they were played, and so does a
// clip whose sound has since been edited as audio (`midi.src` is no longer what it plays). Pure and tested; the rendering is the Workspace's.
import { MIN_LEN, addSource, pruneSources } from "./session.js";
import { beatAt, hasTempoChanges, tempoAt, timeAtBeat } from "./tempoMap.js";
import { beatsOf } from "./midi.js";
import { MAX_LINE } from "./midiClip.js";

const CLOSE = 0.001;      // seconds
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
// Before the top of the song its first tempo simply goes on: a clip trimmed at its front can have begun there.
const songBeat = (s, sec) => (sec >= 0 ? beatAt(s, sec) : (sec * tempoAt(s, 0)) / 60);
const songSec = (s, beat) => (beat >= 0 ? timeAtBeat(s, beat) : (beat * 60) / tempoAt(s, 0));

/** Where a beat of a part falls in its render, and which beat a second is. A fit is { bpm, line? }: `line` is when beats 0, 1, 2… fall, for a tempo that changes on the way. */
export function secOfBeat({ bpm, line }, b) {
  if (!line) return (b * 60) / bpm;
  const k = clamp(Math.floor(b), 0, line.length - 2);
  return line[k] + (line[k + 1] - line[k]) * (b - k);
}
export function beatOfSec({ bpm, line }, t) {
  if (!line) return (t * bpm) / 60;
  let k = 0;
  while (k < line.length - 2 && line[k + 1] <= t) k++;
  return k + (t - line[k]) / (line[k + 1] - line[k]);
}

/** Is this clip's sound still the one made from its notes? */
export const isNotes = (r) => !!r?.midi?.src && r.midi.src === r.src;

/** What a part has to be rendered at to sit on the song's bars where its clip is now. */
export function fitOf(s, r, notes = r.midi.notes) {
  const b0 = songBeat(s, r.at) - beatOfSec(r.midi, r.in), start = songSec(s, b0), bpm = tempoAt(s, Math.max(0, start)), n = Math.ceil(beatsOf(notes)) + 2;
  if (!hasTempoChanges(s) || n >= MAX_LINE) return { bpm };
  const line = Array.from({ length: n + 1 }, (_, k) => Math.round((songSec(s, b0 + k) - start) * 1e6) / 1e6);
  return line.every((t, k) => Math.abs(t - (k * 60) / bpm) < CLOSE) ? { bpm } : { bpm, line };
}

/** Notes moved so that, played at the fit's one tempo, each falls where the song's tempo puts it. */
export const onFit = (notes, fit) => (!fit.line ? notes : notes.map(([p, at, len, ...rest]) => { const a = secOfBeat(fit, at), z = secOfBeat(fit, at + len); return [p, (a * fit.bpm) / 60, ((z - a) * fit.bpm) / 60, ...rest]; }));

/** Notes timed at one steady tempo (as played), told in the song's own beats from second `at`. */
export const inSongBeats = (s, at, notes, bpm) => { const b0 = songBeat(s, at), to = (b) => songBeat(s, at + (b * 60) / bpm) - b0; return notes.map(([p, st, len, ...rest]) => [p, to(st), Math.max(0.01, to(st + len) - to(st)), ...rest]); };

const each = (s, fn) => s.tracks.map((t) => { let t2 = t; const playlists = t.playlists.map((p) => { const regions = p.regions.map(fn); return regions.some((r, i) => r !== p.regions[i]) ? { ...p, regions } : p; }); if (playlists.some((p, i) => p !== t.playlists[i])) t2 = { ...t, playlists }; return t2; });

/** The renders a session needs, each with the clips waiting for it. `has(src)`: is that sound on this device? */
export function staleNotes(s, has = () => true) {
  const need = new Map();
  each(s, (r) => {
    if (!isNotes(r)) return r;
    const fit = fitOf(s, r), end = Math.ceil(beatsOf(r.midi.notes));
    let ok = has(r.src);
    for (let k = 1; ok && k <= end; k = fit.line || r.midi.line ? k + 1 : k < end ? end : end + 1) ok = Math.abs(secOfBeat(fit, k) - secOfBeat(r.midi, k)) <= CLOSE;
    if (ok) return r;
    const key = JSON.stringify([r.midi.sound, r.midi.patch || 0, fit, r.midi.notes]);
    if (!need.has(key)) need.set(key, { key, fit, midi: r.midi, name: r.name, regions: [] });
    need.get(key).regions.push(r.id);
    return r;
  });
  return [...need.values()];
}

/** Put a new render under clips. A clip that ran to the end of its part still does; a trimmed one starts and stops on the same beats. */
export function applyNotes(s, ids, meta, { fit, notes, sound, patch, name }) {
  const want = new Set(ids), next = addSource(s, { id: meta.id, name: meta.name, duration: meta.duration, channels: meta.channels, rate: meta.rate });
  return pruneSources({ ...next, tracks: each(next, (r) => {
    if (!want.has(r.id) || !r.midi) return r;
    const { orig: _o, semis: _s, warp: _w, from: _f, ...rest } = r, whole = r.out >= (s.sources[r.src]?.duration ?? r.out) - 0.01;
    const a = clamp(secOfBeat(fit, beatOfSec(r.midi, r.in)), 0, meta.duration - MIN_LEN), z = whole ? meta.duration : clamp(secOfBeat(fit, beatOfSec(r.midi, r.out)), a + MIN_LEN, meta.duration);
    return { ...rest, name: name || r.name, src: meta.id, in: a, out: z, fadeIn: Math.min(r.fadeIn || 0, z - a), fadeOut: Math.min(r.fadeOut || 0, z - a), midi: { notes, sound, ...(patch ? { patch } : {}), ...fit, src: meta.id } };
  }) });
}

/** After a tempo change every clip made of notes, or of a rack pattern, goes to where its beat is now. Recordings stay put. */
export function followTempo(prev, next) {
  if (prev === next || !prev?.tracks || (prev.bpm === next.bpm && prev.meter === next.meter && JSON.stringify(prev.tempos || []) === JSON.stringify(next.tempos || []))) return next;
  const tracks = each(next, (r) => {
    if (!isNotes(r) && !r.pat) return r;
    const at = Math.max(0, songSec(next, songBeat(prev, r.at)));
    return Math.abs(at - r.at) < 1e-6 ? r : { ...r, at };
  });
  return tracks.some((t, i) => t !== next.tracks[i]) ? { ...next, tracks } : next;
}

/** Which beats of its part a clip plays, counted from 1, or null when it plays all of it. */
export function windowOf(r, duration) {
  if (r.in < 0.01 && r.out >= duration - 0.01) return null;
  const say = (b) => Math.round(b * 10) / 10 + 1;
  return [say(beatOfSec(r.midi, r.in)), say(beatOfSec(r.midi, r.out))];
}

/** The notes moved by whole semitones, or null when one would leave the keyboard or the sound is a drum kit (another pitch there is another drum). */
export function shiftNotes(midi, by) {
  if (midi.sound === "drums" || !Number.isInteger(by) || !by) return null;
  const notes = midi.notes.map(([p, ...rest]) => [p + by, ...rest]);
  return notes.every(([p]) => p >= 0 && p <= 127) ? notes : null;
}
