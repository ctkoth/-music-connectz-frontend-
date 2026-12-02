// The clip menu's mute: a clip can be muted and unmuted, the flag survives a save and reload, and an unmuted clip carries no flag.
import test from "node:test";
import assert from "node:assert/strict";
import { addRegion, addSource, cleanSession, newSession, regionsOf, updateRegion } from "./session.js";

const withClip = () => {
  let s = addSource(newSession(), { id: "s1", name: "Vox", duration: 10 });
  s = addRegion(s, s.tracks[0].id, { src: "s1", at: 2 });
  return { s, id: regionsOf(s.tracks[0])[0].id };
};

test("a clip can be muted and unmuted, and an unmuted clip carries no mute flag", () => {
  let { s, id } = withClip();
  s = updateRegion(s, id, { mute: true });
  assert.equal(regionsOf(s.tracks[0])[0].mute, true);
  s = updateRegion(s, id, { mute: false });
  assert.equal(regionsOf(s.tracks[0])[0].mute, false);
});

test("a muted clip stays muted after a save and reload, and an unmuted one stays unmuted", () => {
  let { s, id } = withClip();
  s = updateRegion(s, id, { mute: true });
  const back = cleanSession(JSON.parse(JSON.stringify(s)));
  assert.equal(regionsOf(back.tracks[0])[0].mute, true);
  const plain = cleanSession(JSON.parse(JSON.stringify(withClip().s)));
  assert.equal(regionsOf(plain.tracks[0])[0].mute, undefined);
});

// Several selected clips: moving them by one amount keeps their spacing, and deleting each one leaves the rest where they were.
import { moveRegion, removeRegion } from "./session.js";
test("moving a selection by one amount keeps the clips' spacing, and deleting a selection leaves the rest", () => {
  let s = addSource(newSession(), { id: "s1", name: "Vox", duration: 2 });
  const tid = s.tracks[0].id;
  s = addRegion(s, tid, { src: "s1", at: 0 });
  s = addRegion(s, tid, { src: "s1", at: 4 });
  s = addRegion(s, tid, { src: "s1", at: 8 });
  const [a, b, c] = regionsOf(s.tracks[0]);
  const moved = [a.id, b.id].reduce((acc, id) => moveRegion(acc, id, (id === a.id ? a.at : b.at) + 1), s);
  const at = regionsOf(moved.tracks[0]).map((r) => r.at);
  assert.deepEqual(at, [1, 5, 8], "the first two moved by one second, the third stayed");
  const left = [a.id, c.id].reduce((acc, id) => removeRegion(acc, id), s);
  assert.deepEqual(regionsOf(left.tracks[0]).map((r) => r.id), [b.id]);
});

// Merge: two of three clips become one new clip where the first began; the third is left exactly where it was.
import { consolidateRegions } from "./session.js";
test("merging two of three clips leaves the third alone and puts the merged clip where the first began", () => {
  let s = addSource(newSession(), { id: "s1", name: "Vox", duration: 2 });
  const tid = s.tracks[0].id;
  s = addRegion(s, tid, { src: "s1", at: 0 });
  s = addRegion(s, tid, { src: "s1", at: 3 });
  s = addRegion(s, tid, { src: "s1", at: 20 });
  const [a, b, c] = regionsOf(s.tracks[0]);
  const out = consolidateRegions(s, tid, [a.id, b.id], { id: "m1", name: "Vox (merged)", duration: 5, channels: 2, rate: 48000, at: 0 });
  const after = regionsOf(out.tracks[0]);
  assert.equal(after.length, 2);
  assert.ok(after.some((r) => r.id === c.id && r.at === 20), "the unselected clip did not move");
  const merged = after.find((r) => r.src === "m1");
  assert.equal(merged.at, 0);
  assert.equal(merged.out - merged.in, 5, "it covers both clips and the gap between them");
});

// Split at the playhead: every clip it is inside is cut, on every track; a clip it is not inside is left whole.
import { addTrack, splitRegion } from "./session.js";
test("splitting at one time cuts every clip that time is inside, on every track, and no others", () => {
  let s = addSource(newSession(), { id: "s1", name: "Vox", duration: 4 });
  s = addTrack(s);
  const [t1, t2] = s.tracks;
  s = addRegion(s, t1.id, { src: "s1", at: 0 });    // 0..4, the cut at 2 is inside
  s = addRegion(s, t2.id, { src: "s1", at: 1 });    // 1..5, inside too
  s = addRegion(s, t2.id, { src: "s1", at: 10 });   // 10..14, not under 2
  const ids = s.tracks.flatMap((t) => regionsOf(t).map((r) => r.id));
  const out = ids.reduce((a, id) => splitRegion(a, id, 2), s);
  assert.equal(regionsOf(out.tracks[0]).length, 2);
  assert.equal(regionsOf(out.tracks[1]).length, 3, "the 1..5 clip is cut, the 10..14 clip is whole");
});
