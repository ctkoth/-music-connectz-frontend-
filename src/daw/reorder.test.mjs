import test from "node:test";
import assert from "node:assert/strict";
import { moveItem, stepItem } from "./reorder.js";

const L = ["A", "B", "C", "D"];

test("a dragged row lands before or after the row it is dropped on", () => {
  assert.deepEqual(moveItem(L, 0, 2, true), ["B", "C", "A", "D"]);   // A after C
  assert.deepEqual(moveItem(L, 3, 1, false), ["A", "D", "B", "C"]);  // D before B
  assert.deepEqual(moveItem(L, 2, 0, false), ["C", "A", "B", "D"]);  // C before A
  assert.deepEqual(moveItem(L, 0, 3, true), ["B", "C", "D", "A"]);   // A after the last row
});

test("dropping a row where it already sits changes nothing, and the same list comes back", () => {
  assert.equal(moveItem(L, 0, 1, false), L);   // before B: it is already there
  assert.equal(moveItem(L, 1, 1, true), L);    // onto itself
  assert.equal(moveItem(L, 1, 0, true), L);    // after A: it is already there
});

test("a bad index changes nothing", () => {
  assert.equal(moveItem(L, -1, 0), L);
  assert.equal(moveItem(L, 0, 9), L);
  assert.equal(moveItem(L, 0.5, 1), L);
  const empty = [];
  assert.equal(moveItem(empty, 0, 0), empty);
});

test("one step up or down moves a row by one, and the ends do nothing", () => {
  assert.deepEqual(stepItem(L, 2, -1), ["A", "C", "B", "D"]);
  assert.deepEqual(stepItem(L, 1, 1), ["A", "C", "B", "D"]);
  assert.equal(stepItem(L, 0, -1), L);
  assert.equal(stepItem(L, 3, 1), L);
});

test("the list it was given is never changed", () => {
  const before = [...L];
  moveItem(L, 0, 3, true);
  stepItem(L, 1, -1);
  assert.deepEqual(L, before);
});
