import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MAKES, NEEDS, needMove, readNeed, saveNeed, shouldAsk } from "./firstNeed.js";
import { nextMove } from "./nextMove.js";

const none = { score: false, post: false, ratings: 0, ratings_needed: 3 };
test("asked only of somebody who has done nothing and hasn't said later", () => {
  assert.equal(shouldAsk(null, {}), false);
  assert.equal(shouldAsk(none, {}), true);
  assert.equal(shouldAsk(none, { later: true }), false);
  for (const k of ["score", "post", "asked", "answered"]) assert.equal(shouldAsk({ ...none, [k]: true }, {}), false, k);
});
test("the one next move is the question, then the thing they picked", () => {
  assert.equal(needMove(none, {}).tab, "onboardz");
  assert.deepEqual([needMove(none, { key: "feedback", make: "rapz" }).tab, needMove(none, { key: "feedback" }).tab], ["rapz", "onboardz"]);
  assert.equal(needMove(none, { key: "people" }).target, "opportunitiez-post");
  assert.equal(needMove({ ...none, asked: true }, { key: "people" }), null);
  assert.equal(nextMove({ progress: none, need: {} }).move.key, "need");
  assert.equal(nextMove({ progress: none, need: { later: true } }).move.key, "settings");
});
test("every door is a real app, and blocked storage only asks again", () => {
  const app = readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
  for (const t of [...MAKES.map((m) => m.tab), ...NEEDS.map((n) => n.tab).filter(Boolean)]) assert.ok(app.includes(`{ key: "${t}"`), t);
  const bad = { getItem: () => { throw new Error("no"); }, setItem: () => { throw new Error("no"); } };
  assert.deepEqual(readNeed(bad), {}); saveNeed(bad, { key: "work" });
  assert.deepEqual(readNeed({ getItem: () => "3" }), {});
});
