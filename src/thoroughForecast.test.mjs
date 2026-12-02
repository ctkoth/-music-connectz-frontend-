import { test } from "node:test";
import assert from "node:assert/strict";
import { changeText, forecastRows, paceText, sessionsLabel, topNote } from "./thoroughForecast.js";

const data = { now: 4, top_at: 8, options: [
  { sessions: 1, held: 4, up: 4, weeks_at_twice_a_week: 1 },
  { sessions: 8, held: 9, up: 10, weeks_at_twice_a_week: 4 }] };

test("rows carry the change from where the routine is now, and mark the one that reaches 10", () => {
  const [a, b] = forecastRows(data);
  assert.equal(a.label, "1 more session");
  assert.equal(a.heldChange, 0);
  assert.equal(b.heldChange, 5);
  assert.equal(b.top, true);
  assert.equal(a.top, false);
});

test("no rating yet means no change is claimed, never a made-up zero", () => {
  assert.equal(forecastRows({ ...data, now: null })[0].heldChange, null);
  assert.equal(changeText(null), "");
});

test("a change is signed with a real minus", () => {
  assert.equal(changeText(3), "+3");
  assert.equal(changeText(-2), "−2");
  assert.equal(changeText(0), "no change");
});

test("the top note says what 10 needs, and says so when sessions alone cannot reach it", () => {
  assert.match(topNote(data), /8 more sessions/);
  assert.match(topNote(data), /tops out at 9/);
  assert.match(topNote({ ...data, top_at: null }), /isn't reachable/);
  assert.equal(paceText(1), "about 1 week at twice a week");
  assert.equal(sessionsLabel(4), "4 more sessions");
});
