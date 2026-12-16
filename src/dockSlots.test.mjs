import test from "node:test";
import assert from "node:assert/strict";
import { dockSlots, clampAuto, DEFAULT_MOST_USED, DEFAULT_LAST_USED } from "./dockSlots.js";

const d = (total, extra = {}) => dockSlots({ total, ...extra });
const shape = (s) => [s.most, s.last, s.pinSpots];

test("defaults: two most used and one last used, but Free's three still leave a pin", () => {
  assert.deepEqual([DEFAULT_MOST_USED, DEFAULT_LAST_USED], [2, 1]);
  assert.deepEqual(shape(d(3)), [1, 1, 1], "Free: one of each");
  assert.deepEqual(shape(d(6)), [2, 1, 3]);
  assert.deepEqual(shape(d(12)), [2, 1, 9]);
});

test("Free keeps the defaults whatever is stored; Premium may choose both numbers", () => {
  assert.deepEqual(shape(d(3, { stored: { most: 0, last: 0 }, canCustomize: false })), [1, 1, 1]);
  assert.deepEqual(shape(d(6, { stored: { most: 3, last: 2 }, canCustomize: true })), [3, 2, 1]);
  assert.deepEqual(shape(d(6, { stored: { most: 0, last: 0 }, canCustomize: true })), [0, 0, 6]);
  assert.deepEqual(shape(d(6, { stored: { most: 6, last: 6 }, canCustomize: true })), [6, 0, 0], "never more than the dock holds; a chosen number is theirs to spend");
  assert.deepEqual(shape(d(6, { stored: { most: "x" }, canCustomize: true })), [2, 1, 3], "junk is 'did not choose'");
  assert.deepEqual(shape(d(6, { stored: 4, canCustomize: true })), [2, 1, 3], "an old single-number value is ignored");
});

test("choosing one number leaves the other at its default, never past the dock", () => {
  assert.deepEqual(shape(d(6, { stored: { most: 4 }, canCustomize: true })), [4, 1, 1]);
  assert.deepEqual(shape(d(3, { stored: { most: 3 }, canCustomize: true })), [3, 0, 0]);
});

test("automatic spots fill only what the pins leave, so the dock never passes the tier's number", () => {
  const s = d(6, { pinned: 3 });
  assert.deepEqual([s.mostShown, s.lastShown], [2, 1]);
  const t = d(6, { pinned: 5 });
  assert.deepEqual([t.mostShown, t.lastShown], [1, 0]);
  assert.deepEqual([d(3, { pinned: 3 }).mostShown, d(3, { pinned: 3 }).lastShown], [0, 0]);
});

test("nobody loses a pin when a number moves; only a new one is refused", () => {
  const over = d(6, { pinned: 8 });
  assert.equal(over.canAddPin, false);
  assert.deepEqual([over.mostShown, over.lastShown], [0, 0]);
  assert.equal(d(6, { pinned: 2 }).canAddPin, true);
  assert.equal(d(6, { pinned: 3 }).canAddPin, false, "3 pins fill the 3 pin spots beside 2 + 1 automatic");
});

test("the choosers cannot squeeze out pins the member holds, or each other", () => {
  const s = d(6, { pinned: 2, canCustomize: true });
  assert.equal(s.mostMax, 3);   // 6 - 2 pins - 1 last
  assert.equal(s.lastMax, 2);   // 6 - 2 pins - 2 most
  assert.equal(clampAuto(9, 2), 2);
  assert.equal(clampAuto(-3, 2), 0);
  assert.equal(clampAuto(NaN, 2), 0);
});

test("the owner's unlimited dock has unlimited pins and still honours the automatic numbers", () => {
  const s = d(Infinity, { pinned: 30, canCustomize: true, stored: { most: 3, last: 2 } });
  assert.equal(s.pinSpots, Infinity);
  assert.deepEqual([s.mostShown, s.lastShown], [3, 2]);
  assert.equal(s.canAddPin, true);
});
