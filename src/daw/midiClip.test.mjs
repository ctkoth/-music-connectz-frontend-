import test from "node:test";
import assert from "node:assert/strict";
import { cleanMidiClip, MAX_CLIP_NOTES } from "./midiClip.js";
import { addRegion, addSource, newSession, setSession, updateRegion, findRegion } from "./session.js";

test("notes are kept, junk notes are dropped, and no notes means no midi clip", () => {
  const m = cleanMidiClip({ notes: [[0, 60, 0.5, 90], "x", [1, NaN, 1], [0, 1]], sound: "organ", bpm: 100 });
  assert.deepEqual(m, { notes: [[0, 60, 0.5, 90]], sound: "organ", bpm: 100 });
  assert.equal(cleanMidiClip({ notes: [] }), null); assert.equal(cleanMidiClip(null), null); assert.equal(cleanMidiClip({ notes: ["a"] }), null);
});
test("it is bounded and the tempo is sane", () => {
  const many = Array.from({ length: MAX_CLIP_NOTES + 50 }, (_, i) => [i, 60, 1, 90]);
  assert.equal(cleanMidiClip({ notes: many }).notes.length, MAX_CLIP_NOTES);
  assert.equal(cleanMidiClip({ notes: [[0, 60, 1]], bpm: 9000 }).bpm, 120);
});
test("a clip carries its notes through add, update and a save/load round trip", () => {
  let s = newSession();
  s = addSource(s, { id: "a", name: "a.wav", duration: 4, channels: 1, rate: 48000 });
  s = addRegion(s, s.tracks[0].id, { src: "a", at: 0, name: "Piano", midi: { notes: [[0, 60, 1, 90]], sound: "piano", bpm: 120 } });
  const id = s.tracks[0].playlists[0].regions[0].id;
  assert.equal(findRegion(s, id).region.midi.notes.length, 1);
  s = updateRegion(s, id, { midi: { notes: [[0, 62, 1, 90], [1, 64, 1, 90]], sound: "piano", bpm: 120 } });
  assert.equal(findRegion(s, id).region.midi.notes.length, 2);
  const back = setSession(newSession(), JSON.parse(JSON.stringify(s)));
  assert.equal(back.tracks[0].playlists[0].regions[0].midi.notes.length, 2);
  s = updateRegion(s, id, { midi: null });
  assert.equal(findRegion(s, id).region.midi, undefined);
});
