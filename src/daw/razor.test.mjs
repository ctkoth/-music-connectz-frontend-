import test from "node:test";
import assert from "node:assert/strict";
import { addRegion, addSource, addTrack, cleanRazor, endOf, newSession, razorCut, razorRipple, razorSplit, razorTouches, regionsOf } from "./session.js";

function two() {
  let s = newSession("t");
  s = addTrack(s, "B", 8);
  s = addSource(s, { id: "src1", name: "a", duration: 10, channels: 1, rate: 48000 });
  s = { ...s, editMode: "slip" };
  const [t1, t2] = s.tracks;
  s = addRegion(s, t1.id, { src: "src1", at: 0, name: "one" });
  s = addRegion(s, t2.id, { src: "src1", at: 2, name: "two" });
  return s;
}
const clips = (s, i) => regionsOf(s.tracks[i]).map((r) => [+r.at.toFixed(3), +endOf(r).toFixed(3), +r.in.toFixed(3)]);

test("a razor is cleaned: reversed ends fixed, missing tracks dropped, a click is nothing", () => {
  const s = two(); const [a, b] = s.tracks;
  assert.deepEqual(cleanRazor(s, { start: 6, end: 3, trackIds: [b.id, "ghost", a.id] }), { start: 3, end: 6, trackIds: [a.id, b.id] });
  assert.equal(cleanRazor(s, { start: 3, end: 3.01, trackIds: [a.id] }), null);
  assert.equal(cleanRazor(s, { start: 1, end: 4, trackIds: ["ghost"] }), null);
  assert.equal(cleanRazor(s, null), null);
});

test("split cuts both edges on the chosen tracks only and removes nothing", () => {
  const s = two(); const [a, b] = s.tracks;
  const r = razorSplit(s, { start: 3, end: 6, trackIds: [a.id] });
  assert.equal(r.cuts, 2);
  assert.deepEqual(clips(r.session, 0), [[0, 3, 0], [3, 6, 3], [6, 10, 6]]);
  assert.deepEqual(clips(r.session, 1), [[2, 12, 0]], "the other track is untouched");
  assert.equal(razorSplit(s, { start: 11, end: 12, trackIds: [a.id] }).made, false);
});

test("cut removes the inside, keeps each outside piece from the right point of the recording, and leaves the gap", () => {
  const s = two(); const [a, b] = s.tracks;
  const r = razorCut(s, { start: 3, end: 6, trackIds: [a.id, b.id] });
  assert.deepEqual(clips(r.session, 0), [[0, 3, 0], [6, 10, 6]]);
  assert.deepEqual(clips(r.session, 1), [[2, 3, 0], [6, 12, 4]]);
  assert.equal(r.made, true);
  assert.equal(razorCut(s, { start: 20, end: 25, trackIds: [a.id] }).made, false);
});

test("cut also drops automation points inside the span on those tracks, and keeps the ones outside", () => {
  let s = two(); const [a, b] = s.tracks;
  s = { ...s, tracks: s.tracks.map((t) => ({ ...t, auto: { vol: { on: true, points: [{ t: 1, v: 0 }, { t: 4, v: -6 }, { t: 8, v: 0 }] } } })) };
  const r = razorCut(s, { start: 3, end: 6, trackIds: [a.id] });
  assert.deepEqual(r.session.tracks[0].auto.vol.points.map((p) => p.t), [1, 8]);
  assert.deepEqual(r.session.tracks[1].auto.vol.points.map((p) => p.t), [1, 4, 8], "the other track keeps its automation");
});

test("ripple closes the gap on the razor's tracks only", () => {
  const s = two(); const [a] = s.tracks;
  let s2 = addRegion(s, a.id, { src: "src1", at: 11, name: "later" });
  const r = razorRipple(s2, { start: 3, end: 6, trackIds: [a.id] });
  assert.deepEqual(clips(r.session, 0), [[0, 3, 0], [3, 7, 6], [8, 18, 0]]);
  assert.deepEqual(clips(r.session, 1), [[2, 12, 0]], "track B did not move");
});

test("touches counts clips (and the ones that cross an edge) before anything is pressed", () => {
  const s = two(); const [a, b] = s.tracks;
  assert.deepEqual(razorTouches(s, { start: 3, end: 6, trackIds: [a.id, b.id] }), { clips: 2, crossing: 2 });
  assert.deepEqual(razorTouches(s, { start: -1, end: 20, trackIds: [a.id] }), { clips: 1, crossing: 0 });
  assert.deepEqual(razorTouches(s, null), { clips: 0, crossing: 0 });
});

test("the input session is never changed", () => {
  const s = two(); const [a] = s.tracks; const before = JSON.stringify(s);
  razorSplit(s, { start: 3, end: 6, trackIds: [a.id] }); razorCut(s, { start: 3, end: 6, trackIds: [a.id] }); razorRipple(s, { start: 3, end: 6, trackIds: [a.id] });
  assert.equal(JSON.stringify(s), before);
});
