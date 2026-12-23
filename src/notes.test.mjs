import test from "node:test";
import assert from "node:assert/strict";
import { mergeNotes, noteDocument, noteHtml, noteName, wordCount } from "./notes.js";

test("an old plain-text note keeps its lines, escaped", () => {
  assert.equal(noteHtml({ text: "a <b>\n\nc" }), "<p>a &lt;b&gt;</p><p></p><p>c</p>");
  assert.equal(noteHtml({ html: "<p>x</p>" }), "<p>x</p>");
  assert.equal(noteHtml(null), "");
});

test("the list holds each note once, newest first, and searches titles", () => {
  const list = mergeNotes([{ wid: "a", name: "Old", updated: 1 }, { wid: "b", name: "Verse", updated: 2 }], [{ wid: "a", name: "New", updated: 3 }]);
  assert.deepEqual(list.map((n) => n.name), ["New", "Verse"]);
  assert.deepEqual(mergeNotes(list, [], "ver").map((n) => n.wid), ["b"]);
});

test("names, counts and the document", () => {
  assert.equal(noteName("", "first line\nsecond"), "first line");
  assert.equal(noteName("", ""), "Untitled");
  assert.equal(wordCount("  two   words\n"), 2);
  assert.match(noteDocument("<x>", "<p>y</p>"), /<h1>&lt;x&gt;<\/h1><p>y<\/p>/);
});

test("a newer device copy keeps the account's pin, folder and tags, and pinned notes lead", () => {
  const list = mergeNotes([{ wid: "a", name: "A", updated: 1, pinned: true, folder: "Album", tags: ["hook"] }, { wid: "b", name: "B", updated: 9 }], [{ wid: "a", name: "A2", updated: 5 }]);
  assert.deepEqual(list.map((n) => n.wid), ["a", "b"]);
  assert.deepEqual([list[0].name, list[0].pinned, list[0].folder, list[0].tags], ["A2", true, "Album", ["hook"]]);
});

import { exportHtml } from "./notes.js";
test("a checklist exports as plain checkboxes, ticked or not, and leaves other lists alone", () => {
  const html = '<ul data-type="taskList"><li data-checked="true" data-type="taskItem"><label><input type="checkbox" checked="checked"><span></span></label><div><p>Mix the verse</p></div></li><li data-checked="false" data-type="taskItem"><label><input type="checkbox"><span></span></label><div><p>Master it</p></div></li></ul><ul><li><p>plain</p></li></ul>';
  const out = exportHtml(html);
  assert.ok(out.includes("☑") && out.includes("☐") && !out.includes("<input") && !out.includes("<label"));
  assert.ok(out.includes("Mix the verse") && out.includes("<ul><li><p>plain</p></li></ul>"));
});
