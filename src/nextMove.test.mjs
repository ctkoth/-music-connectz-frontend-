import { test } from "node:test";
import assert from "node:assert/strict";
import { doneMap, justDone, nextMove } from "./nextMove.js";

const p = (o = {}) => ({ score: false, post: false, ratings: 0, ratings_needed: 3, ...o });
const who = { birthday: "2000-01-01", personas: [{ key: "producer", skills: [{ name: "Mixing" }] }] };
const all4 = { ...who, progress: p({ score: true, post: true, ratings: 3 }), personality: "INFP" };
const quest = (key, o = {}) => ({ key, label: `Do ${key}`, goal: 1, done: 0, earned: false, spinaz: 50, open_in: { tab: "postz", target: "composer" }, ...o });

test("nothing shows before the server answers", () => assert.equal(nextMove({ progress: null }), null));

test("one move at a time, in order", () => {
  const at = (o) => nextMove({ progress: p(), ...o }).move.key;
  assert.equal(at({}), "settings");
  assert.equal(at({ settings: true }), "birthday");
  assert.equal(at({ settings: true, birthday: "2000-01-01" }), "profile");
  assert.equal(at({ birthday: "2000-01-01", personas: [{ key: "producer" }] }), "type");
  assert.equal(at({ birthday: "2000-01-01", personas: [{ key: "producer" }], personality: "INFP" }), "skills");
  assert.equal(at({ ...who, personality: "INFP" }), "post");
  assert.equal(at({ ...who, personality: "INFP", progress: p({ post: true }) }), "score");
  assert.equal(at({ ...who, personality: "INFP", progress: p({ post: true, score: true }) }), "rate");
});

test("somebody already past the settings is never sent back to them", () => {
  assert.notEqual(nextMove({ progress: p(), personas: [{ key: "producer" }] }).move.key, "settings");
  assert.notEqual(nextMove({ progress: p({ post: true }) }).move.key, "settings");
});

test("a half-answered type is not a badge", () => assert.equal(nextMove({ ...who, progress: p({ score: true }), personality: "IN--" }).move.key, "type"));

test("all done with no quests still leaves something to do", () => {
  const r = nextMove(all4);
  assert.equal(r.move.key, "again");
  assert.equal(r.done, r.total);
});

test("quests wait for a score, a type, a post and ratings, then lead, and a missing birthday never holds them back", () => {
  assert.equal(nextMove({ ...all4, birthday: "", personas: [], engage: { left: 200, quests: [quest("post")] } }).daily, true);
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

test("a skipped step is not asked for again, and is never called done", () => {
  const st = { progress: { post: false, score: false, ratings: 0 }, personality: "", birthday: "", personas: [] };
  const n = nextMove({ ...st, skipped: { settings: true } });
  assert.equal(n.move.key, "birthday");
  const s = n.all.find((m) => m.key === "settings");
  assert.deepEqual([s.done, s.skipped], [false, true]);
});
