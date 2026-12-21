import test from "node:test";
import assert from "node:assert/strict";
import { spell, staffPos, clefFor, splitLength, layout } from "./notation.js";

test("middle C and the staff lines are where a reader expects", () => {
  assert.equal(spell(60).name, "C4");
  assert.equal(spell(61).name, "C#4"); assert.equal(spell(61).sharp, true);
  assert.equal(staffPos(64, "treble"), 0);      // E4 is the bottom treble line
  assert.equal(staffPos(60, "treble"), -2);     // middle C hangs one ledger line below
  assert.equal(staffPos(77, "treble"), 8);      // F5 is the top line
  assert.equal(staffPos(43, "bass"), 0);        // G2 is the bottom bass line
  assert.equal(staffPos(60, "bass"), 10);       // middle C one ledger line above the bass staff
  assert.equal(staffPos(61, "treble"), staffPos(60, "treble"));   // a sharp shares its natural's line
});
test("a part below middle C reads in bass clef", () => {
  assert.equal(clefFor([[40, 0, 1, 90], [45, 1, 1, 90]]), "bass");
  assert.equal(clefFor([[72, 0, 1, 90]]), "treble");
  assert.equal(clefFor([]), "treble");
});
test("a length is written as values that add up to it", () => {
  for (const b of [0.25, 0.5, 0.75, 1, 1.25, 2.5, 3.5, 4]) assert.equal(splitLength(b).reduce((t, v) => t + v.beats, 0), b);
  assert.equal(splitLength(1.5)[0].name, "dotted quarter");
});
test("every bar adds up to four beats, with rests in the gaps", () => {
  const { bars, count } = layout([[60, 0, 1, 90], [62, 2, 1, 90], [64, 5, 2, 90]]);
  assert.equal(count, 2);
  for (const b of bars) assert.equal(b.reduce((t, e) => t + e.value.beats, 0), 4);
  assert.ok(bars[0].some((e) => e.rest));
});
test("a note over a bar line is cut and tied", () => {
  const { bars } = layout([[60, 3, 2, 90]]);
  const a = bars[0].find((e) => !e.rest), b = bars[1].find((e) => !e.rest);
  assert.equal(a.tiedTo, true); assert.equal(b.tiedFrom, true); assert.equal(b.tiedTo, false);
  assert.equal(a.value.beats + b.value.beats, 2);
});
test("notes that start together are one chord; positions snap to sixteenths", () => {
  const { bars } = layout([[60, 0.02, 1, 90], [64, 0, 1, 90], [67, 0.01, 1, 90]]);
  assert.deepEqual(bars[0][0].pitches, [60, 64, 67]);
});
test("junk and empty input make nothing and do not throw", () => {
  assert.deepEqual(layout([]).bars, []);
  assert.deepEqual(layout([["x"], null, [60, 0, 0, 90]]).bars, []);
  assert.ok(layout([[60, 0, 1, 90]], { maxBars: 1 }).count === 1);
});
