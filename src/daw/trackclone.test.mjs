import test from "node:test";
import assert from "node:assert/strict";
import { addRegion, addSource, addTrack, cloneBlockedBy, cloneTrack, MAX_REGIONS, newPlaylist, newSession, regionsOf, setTrack } from "./session.js";
import { newInsert } from "./plugins.js";

const withSource = (s, id = "s1", duration = 10) => addSource(s, { id, name: "Vox", duration });
const first = (s) => s.tracks[0];

test("a clone sits straight after the original and plays the same clips over the same audio", () => {
  let s = withSource(newSession());
  const id = first(s).id;
  s = addRegion(s, id, { src: "s1", at: 2 });
  s = setTrack(s, id, { name: "Verse" });
  s = cloneTrack(s, id, null);
  assert.equal(s.tracks.length, 2);
  const [orig, copy] = s.tracks;
  assert.equal(orig.id, id, "the original stays where it was");
  assert.equal(copy.name, "Verse (clone)");
  assert.equal(copy.gain, orig.gain);
  assert.equal(copy.pan, orig.pan);
  const ro = regionsOf(orig)[0];
  const rc = regionsOf(copy)[0];
  assert.equal(rc.src, ro.src, "the same audio");
  assert.deepEqual([rc.at, rc.in, rc.out], [ro.at, ro.in, ro.out], "the same place in the take");
  assert.notEqual(rc.id, ro.id, "a copy of a clip has its own id, so it can be selected and moved on its own");
});

test("a clone starts unsoloed, leaves its group, and keeps the mute the original has", () => {
  let s = withSource(newSession());
  const id = first(s).id;
  s = addRegion(s, id, { src: "s1", at: 0 });
  s = setTrack(s, id, { group: "A", solo: true, mute: true });
  s = cloneTrack(s, id, null);
  const copy = s.tracks[1];
  assert.equal(copy.solo, false);
  assert.equal(copy.group, "", "the copy is not in the original's group, so muting it does not mute the original");
  assert.equal(copy.mute, true, "it keeps the mute it had, which is what the member then sets on purpose");
});

test("a clone copies the take that plays and leaves the other takes with the original", () => {
  let s = withSource(newSession());
  const id = first(s).id;
  s = addRegion(s, id, { src: "s1", at: 0 });
  s = newPlaylist(s, id);
  s = addRegion(s, id, { src: "s1", at: 4 });
  const playing = s.tracks[0].playlists[s.tracks[0].active];
  s = cloneTrack(s, id, null);
  const copy = s.tracks[1];
  assert.equal(copy.playlists.length, 1, "one take on the copy");
  assert.equal(regionsOf(copy).length, playing.regions.length, "the clips of the take that plays");
  assert.equal(copy.playlists[0].name, playing.name);
  assert.equal(s.tracks[0].playlists.length, 2, "the original keeps every take it had");
});

test("a clone's effects are its own, with their own ids", () => {
  let s = withSource(newSession());
  const id = first(s).id;
  s = setTrack(s, id, { inserts: [newInsert("eq")] });
  s = cloneTrack(s, id, null);
  const [a, b] = [s.tracks[0].inserts[0], s.tracks[1].inserts[0]];
  assert.equal(b.type, a.type);
  assert.deepEqual(b.params, a.params);
  assert.notEqual(b.id, a.id, "changing the copy's EQ does not change the original's");
});

test("a clone is one more track, so the tier's count stops it exactly as it stops adding one", () => {
  let s = withSource(newSession());
  s = addTrack(s, "B", 3);
  s = addTrack(s, "C", 3);
  assert.equal(s.tracks.length, 3);
  assert.equal(cloneBlockedBy(s, s.tracks[0].id, 3), "cap");
  assert.equal(cloneTrack(s, s.tracks[0].id, 3), s, "refused: the same session comes back");
  assert.equal(cloneBlockedBy(s, s.tracks[0].id, 6), "", "a higher tier has room for the copy");
  assert.equal(cloneBlockedBy(s, s.tracks[0].id, null), "", "no tier ceiling means no ceiling on clones either");
});

test("copies are named so no two tracks look the same, and a copy of a copy keeps the original's name", () => {
  let s = withSource(newSession());
  const id = first(s).id;
  s = setTrack(s, id, { name: "Verse" });
  s = cloneTrack(s, id, null);
  s = cloneTrack(s, id, null);
  // Every copy sits straight after the original, so the newest copy is the one directly under it.
  assert.deepEqual(s.tracks.map((t) => t.name), ["Verse", "Verse (clone 2)", "Verse (clone)"]);
  const cloneOfClone = cloneTrack(s, s.tracks[1].id, null);
  assert.equal(cloneOfClone.tracks[2].name, "Verse (clone 3)", "a copy of a copy is numbered on the original's name");
  assert.equal(new Set(cloneOfClone.tracks.map((t) => t.name)).size, cloneOfClone.tracks.length);
});

test("a clone says why it cannot be made: no such track, or no room for the copies of its clips", () => {
  let s = withSource(newSession());
  assert.equal(cloneBlockedBy(s, "nope", null), "gone");
  assert.equal(cloneTrack(s, "nope", null), s);
  const id = first(s).id;
  for (let i = 0; i < MAX_REGIONS / 2 + 1; i += 1) s = addRegion(s, id, { src: "s1", at: i * 11 });
  assert.equal(regionsOf(s.tracks[0]).length, MAX_REGIONS / 2 + 1);
  assert.equal(cloneBlockedBy(s, id, null), "clips", "201 clips would be 402 with the copies, over the session's 400");
  assert.equal(cloneTrack(s, id, null), s);
});
