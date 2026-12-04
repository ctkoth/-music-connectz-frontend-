import test from "node:test";
import assert from "node:assert/strict";
import { readPostUrl, readPreviewUrl, readPostBody, readDoorUsable, sourceLine } from "./readPost.js";

test("the preview carries the token in the query, encoded", () => {
  assert.equal(readPostUrl("singz"), "/api/singz/read/post/");
  assert.equal(readPreviewUrl("rapz", "a:b/c"), "/api/rapz/read/post/?token=a%3Ab%2Fc");
});
test("the body is the token and a visibility that is only public or members", () => {
  assert.deepEqual(readPostBody("t", "restricted"), { token: "t", visibility: "restricted" });
  assert.deepEqual(readPostBody("t", "private"), { token: "t", visibility: "public" });
  assert.deepEqual(readPostBody("t"), { token: "t", visibility: "public" });
});
test("a door without a token or a coach is not offered", () => {
  assert.equal(readDoorUsable({ kind: "post_read", token: "x" }, "singz"), true);
  assert.equal(readDoorUsable({ kind: "post_read" }, "singz"), false);
  assert.equal(readDoorUsable({ kind: "post_read", token: "x" }, ""), false);
  assert.equal(readDoorUsable({ kind: "post_take", token: "x" }, "singz"), false);
});
test("it says whose work the post is about", () => {
  assert.match(sourceLine({ kind: "post", author: "ann", title: "Verse" }), /post by ann/);
  assert.match(sourceLine({ kind: "link" }), /linked video/);
  assert.match(sourceLine({ kind: "file", label: "mix" }), /“mix”/);
  assert.equal(sourceLine(null), "");
});
