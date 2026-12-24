import test from "node:test";
import assert from "node:assert/strict";
import { nudged, ownRest, restBody, restSteps, restTarget, restText, withRests } from "./liftRest.js";
import { estimateRoutineSeconds, routineTimeNote } from "./routineTime.js";
import { restLine } from "./sessionChange.js";

test("a lift's own rest, and none when it uses the workout's", () => {
  assert.equal(ownRest({ 7: 180 }, 7), 180);
  assert.equal(ownRest({ 7: 180 }, 8), null);
  assert.equal(ownRest(null, 7), null);
  assert.deepEqual(restSteps([30, 60], 45), [30, 45, 60]);
  assert.deepEqual(restSteps([30, 60], 60), [30, 60]);
  assert.deepEqual(restSteps(undefined, null), []);
  assert.deepEqual([restBody("90"), restBody(""), restBody(null)], [{ seconds: 90 }, { seconds: null }, { seconds: null }]);
  assert.equal(restText(65), "1:05");
});

test("the running rest: own first, a nudge only on its own set, never under a second", () => {
  assert.equal(restTarget(180, 60, null, 1), 180);
  assert.equal(restTarget(null, 60, null, 1), 60);
  let n = nudged(null, 1, 15);
  n = nudged(n, 1, 15);
  assert.equal(restTarget(180, 60, n, 1), 210);
  assert.equal(restTarget(180, 60, n, 2), 180, "the next set starts clean");
  assert.deepEqual(nudged(n, 2, -15), { id: 2, add: -15 });
  assert.equal(restTarget(null, 30, { id: 1, add: -90 }, 1), 1);
});

test("the routine's length uses each lift's own rest and says so", () => {
  const items = [{ exercise_id: 1, sets: 3, reps: 10 }, { exercise_id: 2, sets: 3, reps: 10 }];
  const plain = estimateRoutineSeconds(items, 60);
  assert.equal(estimateRoutineSeconds(withRests(items, { 1: 180 }), 60), plain + 2 * 120);
  assert.equal(estimateRoutineSeconds(withRests(items, {}), 60), plain);
  assert.match(routineTimeNote(60, true), /a lift's own rest/);
  assert.doesNotMatch(routineTimeNote(60), /own rest/);
});

test("the end-of-session line compares with the rest you set when you set one", () => {
  const r = { avg_rest_seconds: 80, rest_sets: 2, rest_target_seconds: 75, rest_own_target_seconds: 140 };
  assert.equal(restLine(r, restText), "Average rest 1:20 over 2 sets — the rests you set average 2:20");
  assert.match(restLine({ ...r, rest_own_target_seconds: null }, restText), /goal's target is 1:15/);
});
