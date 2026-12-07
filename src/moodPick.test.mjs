import test from "node:test";
import assert from "node:assert/strict";
import { groupMoods, quickMoods, toggleKey } from "./moodPick.js";
const L = [{ key: "a", group: "G1" }, { key: "b", group: "G2" }, { key: "c", group: "G1" }];
test("groups keep order", () => { const g = groupMoods(L); assert.deepEqual(g.map((r) => r.group), ["G1", "G2"]); assert.equal(g[0].moods.length, 2); });
test("quick drops unknown", () => assert.deepEqual(quickMoods(L, ["b", "zz"]).map((m) => m.key), ["b"]));
test("toggle caps and clears", () => {
  assert.deepEqual(toggleKey(["a", "b"], "a", 3), ["b"]);
  assert.deepEqual(toggleKey(["a", "b", "c"], "d", 3), ["a", "b", "c"]);
  assert.deepEqual(toggleKey([], "a", 3), ["a"]);
});
