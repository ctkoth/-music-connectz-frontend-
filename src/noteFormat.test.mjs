import test from "node:test";
import assert from "node:assert/strict";
import { FONTS, cleanTextColor, cssOfFont, findMatches, fontKeyOf } from "./noteFormat.js";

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
