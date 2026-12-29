import { test } from "node:test";
import assert from "node:assert/strict";
import { doneMap, justDone, nextMove } from "./nextMove.js";

const p = (o = {}) => ({ score: false, post: false, ratings: 0, ratings_needed: 3, ...o });
const all4 = { progress: p({ score: true, post: true, ratings: 3 }), personality: "INFP" };
const quest = (key, o = {}) => ({ key, label: `Do ${key}`, goal: 1, done: 0, earned: false, spinaz: 50, open_in: { tab: "postz", target: "composer" }, ...o });

test("nothing shows before the server answers", () => assert.equal(nextMove({ progress: null }), null));

test("one move at a time, in order", () => {
  assert.equal(nextMove({ progress: p() }).move.key, "score");
  assert.equal(nextMove({ progress: p({ score: true }) }).move.key, "type");
  assert.equal(nextMove({ progress: p({ score: true }), personality: "INFP" }).move.key, "post");
  assert.equal(nextMove({ progress: p({ score: true, post: true }), personality: "INFP" }).move.key, "rate");
});

test("a half-answered type is not a badge", () => assert.equal(nextMove({ progress: p({ score: true }), personality: "IN--" }).move.key, "type"));

test("all done with no quests still leaves something to do", () => {
  const r = nextMove(all4);
  assert.equal(r.move.key, "again");
  assert.equal(r.done, r.total);
});

test("quests wait for the four starters, then lead", () => {
  const engage = { left: 200, quests: [quest("take", { earned: true, done: 1 }), quest("post")] };
  assert.equal(nextMove({ progress: p(), engage }).daily, false);
  const r = nextMove({ ...all4, engage });
  assert.deepEqual([r.move.key, r.move.spinaz, r.done, r.total, r.daily], ["q:post", 50, 1, 2, true]);
});

test("a quest past the day's ceiling is never offered, because it would not pay", () => {
  const r = nextMove({ ...all4, engage: { left: 5, quests: [quest("take", { earned: true, done: 1 }), quest("post"), quest("comment", { spinaz: 5 })] } });
  assert.deepEqual(r.all.map((m) => m.key), ["q:take", "q:comment"]);
});

test("a finished move is announced once, and never on the first look", () => {
  const a = nextMove({ progress: p() }).all, b = nextMove({ progress: p({ score: true }) }).all;
  assert.deepEqual(justDone(null, b), []);
  assert.deepEqual(justDone(doneMap(a), b).map((m) => m.key), ["score"]);
  assert.deepEqual(justDone(doneMap(b), b), []);
});
