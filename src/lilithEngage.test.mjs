import test from "node:test";
import assert from "node:assert/strict";
import { rowLine, leftLine, quests } from "./lilithEngage.js";
test("engagement card wording", () => {
  assert.equal(rowLine({ earned: true }), "Paid today");
  assert.equal(rowLine({ goal: 3, done: 1 }), "1 of 3 so far");
  assert.equal(rowLine({ goal: 1, done: 0 }), "Not yet today");
  assert.equal(leftLine({ left: 15, max: 20 }), "15 of 20 left to earn today");
  assert.equal(leftLine(null), "");
  assert.deepEqual(quests({ quests: [{ key: "a", label: "A" }, { key: "" }] }).map((q) => q.key), ["a"]);
  assert.deepEqual(quests(null), []);
});

import { towardLine } from "./lilithEngage.js";
test("toward a plan, from the server's numbers", () => {
  assert.match(towardLine({ tier: "free", balance: 340, premium: 700, statz: 1500 }), /340 🍥.*700 🍥.*1,500 🍥/);
  assert.match(towardLine({ tier: "premium", balance: 5, premium: 700, statz: 1500 }), /StatZ is 1,500/);
  assert.equal(towardLine({ tier: "statz", balance: 5, premium: 1, statz: 2 }), "");
  assert.equal(towardLine(null), "");
});
