import { test } from "node:test";
import assert from "node:assert/strict";
import { nextMove } from "./nextMove.js";

const p = (o = {}) => ({ score: false, post: false, ratings: 0, ratings_needed: 3, ...o });

test("nothing shows before the server answers", () => assert.equal(nextMove({ progress: null }), null));

test("one move at a time, in order", () => {
  assert.equal(nextMove({ progress: p() }).move.key, "score");
  assert.equal(nextMove({ progress: p({ score: true }) }).move.key, "type");
  assert.equal(nextMove({ progress: p({ score: true }), personality: "INFP" }).move.key, "post");
  assert.equal(nextMove({ progress: p({ score: true, post: true }), personality: "INFP" }).move.key, "rate");
});

test("a half-answered type is not a badge", () => assert.equal(nextMove({ progress: p({ score: true }), personality: "IN--" }).move.key, "type"));

test("all done still leaves something to do", () => {
  const r = nextMove({ progress: p({ score: true, post: true, ratings: 3 }), personality: "INFP" });
  assert.equal(r.move.key, "again");
  assert.equal(r.done, r.total);
});
