import test from "node:test";
import assert from "node:assert/strict";
import { addRegion, addSource, cleanSession, findRegion, moveRegion, newSession, setSession, splitRegion, trimRegion, updateRegion } from "./session.js";
import { applyNotes, beatOfSec, fitOf, followTempo, inSongBeats, isNotes, onFit, secOfBeat, shiftNotes, staleNotes, windowOf } from "./noteClip.js";

const near = (a, b, e = 0.002) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const NOTES = Array.from({ length: 8 }, (_, k) => [60 + k, k, 1, 100]);      // eight beats, one note a beat
const song = (at = 4) => {
  let s = setSession(newSession("t"), { bpm: 120 }); s = addSource(s, { id: "n1", name: "part", duration: 6.5, channels: 2, rate: 48000 }); s = addSource(s, { id: "voice", name: "voice", duration: 3, channels: 1, rate: 48000 });
  s = addRegion(s, s.tracks[0].id, { src: "n1", at, name: "part", midi: { notes: NOTES, sound: "piano", bpm: 120 } });
  return addRegion(s, s.tracks[0].id, { src: "voice", at: 12, name: "voice" });
};
const all = (s) => s.tracks.flatMap((t) => t.playlists.flatMap((p) => p.regions)), clip = (s) => all(s).find((r) => r.midi), voice = (s) => all(s).find((r) => r.name === "voice");
const meta = (id, duration) => ({ id, name: id, duration, channels: 2, rate: 48000 });
const play = (s, dur = null) => { const [n] = staleNotes(s); const d = dur ?? secOfBeat(n.fit, 8) + 2.5; return applyNotes(s, n.regions, meta(`r${n.fit.bpm}`, d), { ...n.midi, fit: n.fit }); };

test("a tempo change moves a clip of notes to its bar and asks for it to be played again; a recording stays where it was", () => {
  const a = song(4), b = followTempo(a, setSession(a, { bpm: 100 }));
  near(clip(b).at, 4.8); near(voice(b).at, 12);
  assert.equal(staleNotes(a).length, 0);
  const [n] = staleNotes(b); assert.equal(n.fit.bpm, 100); assert.deepEqual(n.regions, [clip(b).id]);
  const c = play(b); assert.equal(staleNotes(c).length, 0); near(clip(c).out, 8 * 0.6 + 2.5); assert.equal(clip(c).src, "r100"); assert.ok(isNotes(clip(c)));
});
test("a clip split in two keeps its halves on the same beats, and one new sound does for both", () => {
  const a = song(4), s = splitRegion(a, clip(a).id, 6);          // after four beats
  const halves = (x) => all(x).filter((r) => r.midi).sort((p, q) => p.at - q.at); assert.equal(halves(s).length, 2);
  assert.deepEqual(windowOf(halves(s)[0], 6.5), [1, 5]); assert.equal(windowOf(clip(a), 6.5), null);
  const slow = followTempo(s, setSession(s, { bpm: 60 })), need = staleNotes(slow); assert.equal(need.length, 1); assert.equal(need[0].regions.length, 2);
  const [l, r] = halves(play(slow)); near(l.at, 8); near(l.out - l.in, 4); near(r.at, 12); near(r.in, 4); near(r.out, 8 + 2.5);
});
test("the tempo may change under a clip: every note lands on the song's own beat", () => {
  let s = setSession(song(4), { bpm: 120 }); s = { ...s, tempos: [{ bar: 4, bpm: 60, meter: 4 }] };                   // bar 4 starts at 6 s, four beats into the clip
  const [n] = staleNotes(s); assert.ok(n.fit.line); near(secOfBeat(n.fit, 4), 2); near(secOfBeat(n.fit, 6), 4); near(beatOfSec(n.fit, 4), 6);
  const laid = onFit(NOTES, n.fit); near((laid[5][1] * 60) / n.fit.bpm, 3); near((laid[5][2] * 60) / n.fit.bpm, 1);
  const kept = cleanSession(JSON.parse(JSON.stringify(play(s)))); assert.equal(staleNotes(kept).length, 0); assert.deepEqual(clip(kept).midi.line, n.fit.line);
});
test("moving a clip to where the tempo is another one asks for it too", () => {
  const s = { ...song(4), tempos: [{ bar: 9, bpm: 90, meter: 4 }] }; assert.equal(staleNotes(s).length, 0);
  assert.equal(staleNotes(moveRegion(s, clip(s).id, 20))[0].fit.bpm, 90);
});
test("a clip whose sound was edited as audio is a recording from then on, until its notes are played afresh", () => {
  let s = song(4); s = addSource(s, meta("edited", 6.5)); s = updateRegion(s, clip(s).id, { src: "edited", orig: "n1", semis: 2 });
  assert.equal(isNotes(clip(s)), false); near(clip(followTempo(s, setSession(s, { bpm: 60 }))).at, 4); assert.equal(staleNotes(setSession(s, { bpm: 60 })).length, 0);
  const again = applyNotes(s, [clip(s).id], meta("fresh", 6.5), { ...clip(s).midi, fit: fitOf(s, clip(s)) }); assert.ok(isNotes(clip(again))); assert.equal(clip(again).semis, undefined);
});
test("a clip from before this keeps its notes but is left where it is", () => {
  const s = song(4), old = { ...s, tracks: s.tracks.map((t) => ({ ...t, playlists: t.playlists.map((p) => ({ ...p, regions: p.regions.map((r) => (r.midi ? { ...r, midi: { notes: r.midi.notes, sound: "piano", bpm: 120 } } : r)) })) })) };
  const c = cleanSession(old); assert.equal(isNotes(clip(c)), false); assert.equal(clip(c).midi.notes.length, 8);
});
test("a sound that isn't on this device is made again from the notes", () => {
  const s = song(4); assert.equal(staleNotes(s, (id) => id !== "n1").length, 1); assert.equal(staleNotes(s, (id) => id !== "voice").length, 0);
});
test("a trimmed clip that changes its sound keeps its trim, and Undo has the old one", () => {
  const a = song(4), t = trimRegion(a, clip(a).id, "start", 5), was = clip(t), out = applyNotes(t, [was.id], meta("bell", 7), { notes: NOTES, sound: "bell", fit: fitOf(t, was), name: "part · Bell" });
  near(clip(out).in, 1); near(clip(out).at, 5); near(clip(out).out, 7); assert.equal(clip(out).midi.sound, "bell"); assert.equal(clip(out).name, "part · Bell"); assert.equal(clip(t).midi.sound, "piano");
  assert.equal(findRegion(out, was.id).region.id, was.id);
});
test("transposing moves the notes, never past the keyboard, and never a drum kit", () => {
  assert.deepEqual(shiftNotes({ notes: NOTES, sound: "piano" }, 2)[0], [62, 0, 1, 100]); assert.equal(shiftNotes({ notes: [[126, 0, 1, 100]], sound: "piano" }, 2), null); assert.equal(shiftNotes({ notes: NOTES, sound: "drums" }, 2), null);
});
test("a part played against a song that changes tempo is told in the song's own beats", () => {
  const s = { ...song(4), tempos: [{ bar: 3, bpm: 60, meter: 4 }] };      // from 4 s the song is at 60
  assert.deepEqual(inSongBeats(s, 4, [[60, 2, 2, 90]], 120).map((n) => n.map((v) => Math.round(v * 1000) / 1000)), [[60, 1, 1, 90]]);
});
test("patterns stay on their bar as well", () => {
  const s = song(4), p = { ...s, tracks: s.tracks.map((t) => ({ ...t, playlists: t.playlists.map((l) => ({ ...l, regions: l.regions.map((r) => (r.name === "voice" ? { ...r, pat: { id: "x", bars: 1, bpm: 120, hash: "" } } : r)) })) })) };
  near(voice(followTempo(p, setSession(p, { bpm: 240 }))).at, 6);
});
