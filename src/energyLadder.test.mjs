import test from "node:test";
import assert from "node:assert/strict";
import { dailyByPlan, ladderLine } from "./energyLadder.js";

const T = [
  { label: "Free", energy_per_hour: 2 },
  { label: "Premium", energy_per_hour: 6 },
  { label: "StatZ", energy_per_hour: 10 },
];
test("a day is the hourly floor times 24, per plan, in the server's order", () => {
  assert.deepEqual(dailyByPlan(T).map((r) => r.daily), [48, 144, 240]);
});
test("the line says at least and names every plan", () => {
  const s = ladderLine(T);
  assert.match(s, /at least/);
  assert.match(s, /Free 48 ⚡ · Premium 144 ⚡ · StatZ 240 ⚡/);
});
test("no rates, one plan or junk says nothing rather than guessing", () => {
  assert.equal(ladderLine(null), "");
  assert.equal(ladderLine([{ label: "Free", energy_per_hour: 2 }]), "");
  assert.equal(ladderLine([{ label: "A" }, { label: "B", energy_per_hour: 0 }]), "");
});
