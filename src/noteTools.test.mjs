import test from "node:test";
import assert from "node:assert/strict";
import { CHALLENGES, nextChallenge, wordFacts } from "./noteTools.js";

test("a challenge never repeats the one on screen", () => {
  for (const roll of [0, 0.5, 0.999]) assert.notEqual(nextChallenge(CHALLENGES[0], roll), CHALLENGES[0]);
});

test("word facts count repeats and skip little words", () => {
  const f = wordFacts("run run run the the the hill");
  assert.deepEqual(f.repeats, [["run", 3]]);
  assert.equal(f.total, 7);
  assert.equal(wordFacts("").fresh, 0);
});
