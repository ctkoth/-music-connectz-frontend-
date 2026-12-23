import test from "node:test";
import assert from "node:assert/strict";
import { SIZES, BASE_SIZE, cleanSize, cssOfSize, stepSize, FONTS, cleanTextColor, cssOfFont, findMatches, fontKeyOf } from "./noteFormat.js";

test("fonts are a closed list: ours round-trip, foreign ones are dropped", () => {
  for (const f of FONTS) assert.equal(fontKeyOf(f.css), f.key);
  assert.equal(fontKeyOf("Georgia"), "serif");
  assert.equal(fontKeyOf("Papyrus, fantasy"), "");
  assert.equal(fontKeyOf("url(javascript:x)"), "");
  assert.equal(cssOfFont("nope"), "");
});

test("only plain colours are kept", () => {
  assert.equal(cleanTextColor("#ABCDEF"), "#abcdef");
  assert.equal(cleanTextColor("rgb(255, 0, 16)"), "#ff0010");
  for (const bad of ["red", "rgb(300,0,0)", "url(x)", "#fff", "expression(1)", ""]) assert.equal(cleanTextColor(bad), "", bad);
});

test("find: plain text, case, whole words, no overlaps, empty finds nothing", () => {
  assert.deepEqual(findMatches("Night night NIGHT", "night"), [{ start: 0, end: 5 }, { start: 6, end: 11 }, { start: 12, end: 17 }]);
  assert.equal(findMatches("Night night", "night", { matchCase: true }).length, 1);
  assert.equal(findMatches("tonight night", "night", { whole: true }).length, 1);
  assert.deepEqual(findMatches("aaa", "aa"), [{ start: 0, end: 2 }]);
  assert.equal(findMatches("abc", "").length, 0);
  assert.equal(findMatches("a.b", ".").length, 1);   // not a pattern
});

test("text size is a closed list: px, pt and numbers in, only our sizes out", () => {
  assert.equal(cleanSize("18px"), 18); assert.equal(cleanSize(24), 24); assert.equal(cleanSize("12pt"), 16);
  for (const v of ["19px", "0", "huge", "", null, "1e3px", "999"]) assert.equal(cleanSize(v), null);
  assert.equal(cssOfSize(20), "20px"); assert.equal(cssOfSize(21), "");
});
test("stepping runs up and down the list and stops at the ends", () => {
  assert.equal(stepSize(null, 1), 18); assert.equal(stepSize(null, -1), 14);
  assert.equal(stepSize(48, 1), 48); assert.equal(stepSize(10, -1), 10);
  assert.ok(SIZES.includes(BASE_SIZE));
});
