import test from "node:test";
import assert from "node:assert/strict";
import { improvePayload } from "./improve.js";

const res = {
  dimensions: [{ key: "rhyme", score: 8, fix: "a" }, { key: "story", score: 4, fix: "b", fixer: "storybeats" }],
  suggestions: [{ key: "pun", name: "Pun", try: "x" }, { key: "irony", name: "Irony", try: "y" }],
};

test("sends the weak parts and only the ticked devices", () => {
  const p = improvePayload("words", res, ["pun"]);
  assert.deepEqual(p.factors, ["storybeats"]);
  assert.equal(p.notes.storybeats, "b");
  assert.equal(p.goal, "Work in Pun, for example: x");
});

test("with nothing weak or ticked, sends the lowest part", () => {
  const p = improvePayload("words", { dimensions: [{ key: "rhyme", score: 8 }, { key: "story", score: 7 }] });
  assert.deepEqual(p.factors, ["storybeats"]);
});
