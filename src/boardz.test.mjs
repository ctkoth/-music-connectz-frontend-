import test from "node:test";
import assert from "node:assert/strict";
import { canPost, groupBoards, replyCount, threadCount } from "./boardz.js";
test("boards split into community and services, and an unknown group is community", () => {
  const g = groupBoards([{ key: "a" }, { key: "b", group: "services" }, { key: "c", group: "community" }]);
  assert.deepEqual(g.community.map((b) => b.key), ["a", "c"]);
  assert.deepEqual(g.services.map((b) => b.key), ["b"]);
});
test("counts read as words", () => {
  assert.equal(threadCount(1), "1 thread");
  assert.equal(threadCount(0), "0 threads");
  assert.equal(replyCount(1), "1 reply");
  assert.equal(replyCount(3), "3 replies");
});
test("a thread needs a title of three characters and a body", () => {
  assert.equal(canPost("ab", "hi"), false);
  assert.equal(canPost("Need a drummer", "  "), false);
  assert.equal(canPost("Need a drummer", "Soul, 90 bpm"), true);
});
