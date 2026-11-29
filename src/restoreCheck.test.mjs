import test from "node:test";
import assert from "node:assert/strict";
import { restoreSizeProblem } from "./restoreCheck.js";

test("a copy of the same size may go back", () => {
  assert.equal(restoreSizeProblem(49103452, 49103452), null);
});

test("a different size is said, with both numbers, before anything is sent", () => {
  const msg = restoreSizeProblem(49103453, 49103452);
  assert.ok(msg, "a mismatch must be refused here");
  assert.ok(msg.includes((49103453).toLocaleString()), "the file's size is said");
  assert.ok(msg.includes((49103452).toLocaleString()), "the master's size is said");
  assert.match(msg, /the master is [\d,]+ bytes/, "the master's size carries its unit");
  assert.match(msg, /nothing was sent/);
});

test("an unknown original leaves the decision to the server rather than guessing", () => {
  assert.equal(restoreSizeProblem(100, 0), null);
  assert.equal(restoreSizeProblem(100, undefined), null);
});
