import { test } from "node:test";
import assert from "node:assert/strict";
import { addSkip, answerPays, answerWords, pick, readSkips, waited } from "./firstAnswer.js";
import { notifTarget } from "./notifTarget.js";

const store = (v = {}) => ({ getItem: (k) => v[k] ?? null, setItem: (k, x) => { v[k] = x; } });
const a = { item: "post:4", username: "sam", title: "Verse", kind: "post", new: true, pays: { energy: 1, spinaz: 10 } };
const b = { item: "job:9", username: "kim", kind: "job", pays: { energy: 0, spinaz: 0 } };
test("one at a time, in the server's order, past the ones passed on", () => {
  const s = store();
  assert.equal(pick([a, b], readSkips(s)), a);
  assert.equal(pick([a, b], addSkip(s, "post:4")), b);
  assert.equal(pick([a, b], addSkip(s, "job:9")), null);
  assert.deepEqual(readSkips(s), ["job:9", "post:4"]);
  for (const junk of [null, undefined, {}, [null], [{ item: "post:1" }]]) assert.equal(pick(junk), null);
  assert.deepEqual(readSkips(store({ mcz_answer_skips: "3" })), []);
  const shut = { getItem: () => { throw new Error("no"); }, setItem: () => { throw new Error("no"); } };
  assert.deepEqual(addSkip(shut, "post:1"), ["post:1"]);
});
test("the gain is named only when there is one", () => {
  assert.deepEqual(answerPays(a), [[1, "energy"], [10, "spinaz"]]);
  assert.deepEqual(answerPays(b), []);
  assert.deepEqual(answerPays({}), []);
  assert.equal(answerWords(a).who, "@sam, new here, is waiting for a first opinion");
  assert.equal(answerWords(b).cta, "See the job");
  assert.deepEqual([waited(30), waited(50)], ["30 hours", "2 days"]);
});
test("every kind of ask opens somewhere", () => {
  for (const i of ["post:4", "board:3:3", "job:9", "answers:waiting"]) assert.ok(notifTarget({ item_id: i }), i);
});
