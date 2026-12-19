import test from "node:test";
import assert from "node:assert/strict";
import { countLine, createBody, linkText, outLine } from "./noteLinks.js";

test("a link is the title in double brackets, with brackets and breaks removed", () => {
  assert.equal(linkText("Chorus"), "[[Chorus]]");
  assert.equal(linkText(" a [b]\nc "), "[[a  b  c]]");
});
test("a new note from a link carries the title and nothing else", () => {
  const b = createBody("Hook", 5);
  assert.deepEqual(b, { name: "Hook", updated: 5, data: { title: "Hook", text: "", html: "" } });
  assert.equal(createBody("x".repeat(300)).name.length, 120);
});
test("words", () => {
  assert.match(outLine({ title: "A", wid: null }), /no note has this title/);
  assert.equal(outLine({ title: "A", wid: "w" }), "A");
  assert.equal(countLine([1], []), "1 link out · 0 linking here");
});
