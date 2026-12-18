import test from "node:test";
import assert from "node:assert/strict";
import { cuesOf, currentIndex, untilNext, stepTo, clock } from "./show.js";

const S = { sections: [{ id: "b", name: "Verse", start: 10, end: 30 }, { id: "a", name: "Intro", start: 0, end: 10 }, { id: "c", name: "Chorus", start: 30, end: 50 }] };
test("sections are the cues, in time order", () => assert.deepEqual(cuesOf(S).map((c) => c.name), ["Intro", "Verse", "Chorus"]));
test("with no sections the markers are the cues", () => {
  const c = cuesOf({ sections: [], markers: [{ id: "m2", t: 20, name: "Drop" }, { id: "m1", t: 5 }] });
  assert.deepEqual(c.map((x) => [x.name, x.at]), [["Mark 2", 5], ["Drop", 20]]);
});
test("nothing at all is no cues", () => assert.deepEqual(cuesOf({}), []));
test("the current cue is the last one started", () => {
  const c = cuesOf(S);
  assert.equal(currentIndex(c, 0), 0); assert.equal(currentIndex(c, 29.9), 1); assert.equal(currentIndex(c, 30), 2); assert.equal(currentIndex(c, 999), 2);
  assert.equal(currentIndex(cuesOf({ sections: [{ id: "x", name: "X", start: 5, end: 9 }] }), 1), -1);
});
test("time to the next cue, and none after the last", () => {
  const c = cuesOf(S);
  assert.equal(untilNext(c, 4), 6); assert.equal(untilNext(c, 35), null);
});
test("next goes forward and stops at the last; previous restarts then steps back", () => {
  const c = cuesOf(S);
  assert.equal(stepTo(c, 12, 1), 30); assert.equal(stepTo(c, 40, 1), 30);
  assert.equal(stepTo(c, 18, -1), 10); assert.equal(stepTo(c, 10.5, -1), 0); assert.equal(stepTo(c, 3, -1), 0);
  assert.equal(stepTo([], 3, 1), null);
});
test("clock is m:ss", () => assert.equal(clock(75.4), "1:15"));
