import test from "node:test"; import assert from "node:assert/strict";
import { indentOf, outlineOf } from "./noteOutline.js";
const doc = (nodes) => ({ descendants: (fn) => nodes.forEach((n, i) => fn(n, i * 10)) });
const h = (level, text) => ({ type: { name: "heading" }, attrs: { level }, textContent: text });
const p = (text) => ({ type: { name: "paragraph" }, attrs: {}, textContent: text });
test("headings only, in order, with their place; blanks and paragraphs are skipped", () => {
  const out = outlineOf(doc([h(1, "Verse"), p("words"), h(2, "  "), h(2, "Hook"), h(3, "Bridge")]));
  assert.deepEqual(out.map((x) => [x.level, x.text, x.pos]), [[1, "Verse", 0], [2, "Hook", 30], [3, "Bridge", 40]]);
});
test("a note with no document or no headings has an empty outline", () => { assert.deepEqual(outlineOf(null), []); assert.deepEqual(outlineOf(doc([p("x")])), []); });
test("indent is relative to the shallowest heading used", () => {
  const items = outlineOf(doc([h(2, "A"), h(3, "B"), h(2, "C")]));
  assert.deepEqual(items.map((i) => indentOf(items, i)), [0, 1, 0]);
});
