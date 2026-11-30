import test from "node:test";
import assert from "node:assert/strict";
import { scoreSummary, summaryLine } from "./scoreSummary.js";

const labels = { flow: "Flow 🌊", timing: "Timing ⏱️", breath: "Breath 🫁", clarity: "Clarity 🔍" };

test("the strongest and the weakest part are named, with their numbers", () => {
  const sum = scoreSummary({ flow: 8, timing: 6, breath: 4, clarity: 7 }, labels);
  assert.deepEqual(sum.strongest.map((p) => p.key), ["flow"]);
  assert.deepEqual(sum.weakest.map((p) => p.key), ["breath"]);
  assert.equal(sum.even, false);
  assert.equal(summaryLine(sum), "Strongest: Flow 🌊 8 · Weakest: Breath 🫁 4");
});

test("a tie at the top names every part that tied, and no one is picked over the others", () => {
  const sum = scoreSummary({ flow: 8, timing: 8, breath: 4, clarity: 6 }, labels);
  assert.deepEqual(sum.strongest.map((p) => p.key), ["flow", "timing"]);
});

test("parts that all scored the same are said to be even, not split into a best and a worst", () => {
  const sum = scoreSummary({ flow: 6, timing: 6 }, labels);
  assert.equal(sum.even, true);
  assert.equal(summaryLine(sum), "Every part scored the same.");
});

test("with fewer than two parts there is nothing to compare, so nothing is said", () => {
  assert.equal(scoreSummary({ flow: 7 }, labels), null);
  assert.equal(summaryLine(null), "");
});

test("a part with no number, or with no name from the server, is left out rather than guessed", () => {
  const sum = scoreSummary({ flow: 8, timing: null, breath: 3, mystery: 9 }, labels);
  assert.deepEqual(sum.strongest.map((p) => p.key), ["flow"]);
  assert.deepEqual(sum.weakest.map((p) => p.key), ["breath"]);
});
