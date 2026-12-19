import test from "node:test";
import assert from "node:assert/strict";
import { filtering, foldersFull, foldersLine, listUrl, metaBody, showLocalOnly, tagsFromText } from "./noteOrganise.js";

test("the list address carries only what is on screen", () => {
  assert.equal(listUrl(), "/api/economy/works/?app=sentencez");
  assert.equal(listUrl({ q: " mid night ", folder: "Album", tag: "hook", pinned: true }),
    "/api/economy/works/?app=sentencez&q=mid+night&folder=Album&tag=hook&pinned=1");
  assert.match(listUrl({ folder: "none" }), /folder=none/);
});
test("only changed fields are sent", () => {
  const was = { pinned: false, folder: "A", tags: ["x"] };
  assert.deepEqual(metaBody(was, { pinned: false, folder: "A", tags: ["x"] }), {});
  assert.deepEqual(metaBody(was, { pinned: true }), { pinned: true });
  assert.deepEqual(metaBody(was, { folder: "" }), { folder: "" });
  assert.deepEqual(metaBody(was, { tags: ["x", "y"] }), { tags: ["x", "y"] });
});
test("tags are split on commas and hashes", () => {
  assert.deepEqual(tagsFromText("hook, verse 2 #bridge\n\n  "), ["hook", "verse 2", "bridge"]);
  assert.deepEqual(tagsFromText(""), []);
});
test("filters and the folder count", () => {
  assert.equal(filtering({}), false);
  assert.equal(filtering({ q: "  " }), false);
  assert.equal(filtering({ folder: "A" }), true);
  assert.equal(showLocalOnly({ folder: "all" }), true);
  assert.equal(showLocalOnly({ tag: "x" }), false);
  assert.equal(foldersLine(2, 3), "2 of 3 folders");
  assert.match(foldersLine(5, null), /as many as you like/);
  assert.equal(foldersFull(3, 3), true);
  assert.equal(foldersFull(9, null), false);
});
