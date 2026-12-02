import { test } from "node:test";
import assert from "node:assert/strict";
import { addLabel, applyLine, delta, optionRows, planDelta } from "./addLifts.js";

const data = { now: { brolic: 4, plan: 6.7 }, options: [
  { adds: 1, lifts: [{ exercise_id: 9, name: "Pulldown", own_rating: 6, why: "You already train it" }],
    brolic: 4, brolic_change: 0, title: null, plan: 8.3, exercises: [{ exercise_id: 9 }], changes: ["Moved Pulldown"] },
  { adds: 2, lifts: [{ exercise_id: 9, name: "Pulldown", own_rating: 6 }, { exercise_id: 7, name: "Curl", own_rating: null }],
    brolic: 3, brolic_change: -1, title: null, plan: 6.7, exercises: [], changes: [] }] };

test("each option shows both scores and how far each moves, with a real minus", () => {
  const [a, b] = optionRows(data);
  assert.equal(a.brolicChange, "no change");
  assert.equal(a.planChange, "+1.6");
  assert.equal(b.brolicChange, "−1");
  assert.equal(b.planChange, "no change");
});

test("a lift already trained is marked, so the rise is explained", () => {
  const [, b] = optionRows(data);
  assert.deepEqual(b.lifts.map((l) => l.trained), [true, false]);
});

test("labels and the apply sentence say what saving does", () => {
  assert.equal(addLabel(1), "Add 1 exercise");
  assert.equal(addLabel(3), "Add 3 exercises");
  const [a, b] = optionRows(data);
  assert.equal(applyLine(a), "Add 1 exercise and 1 Planner fix");
  assert.equal(applyLine(b), "Add 2 exercises");
});

test("nothing to compare with claims no change", () => {
  assert.equal(delta(null), "");
  assert.equal(planDelta(null, 5), "");
  assert.deepEqual(optionRows(null), []);
});
