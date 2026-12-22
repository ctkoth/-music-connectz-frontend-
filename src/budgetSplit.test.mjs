import test from "node:test";
import assert from "node:assert/strict";
import { startParts, leftCents, leftLine, splitProblem, splitBody, usdText, MAX_PARTS } from "./budgetSplit.js";

const line = { id: 1, category: "Other", amount_cents: 12000, kind: "expense" };

test("starts with two parts, the line's category first, and never the same name twice", () => {
  const p = startParts(line);
  assert.equal(p.length, 2);
  assert.notEqual(p[0].category, p[1].category);
  assert.equal(startParts({ ...line, category: "Gear" })[1].category, "Other");
});

test("what is left is the line minus every part that has an amount", () => {
  assert.equal(leftCents(line, [{ amount: "80" }, { amount: "" }]), 4000);
  assert.equal(leftCents(line, [{ amount: "80.50" }, { amount: "39.50" }]), 0);
  assert.equal(leftCents(line, [{ amount: "$80" }, { amount: "50" }]), -1000);
});

test("a blank last part takes the rest, and the words say so", () => {
  const l = leftLine(line, [{ amount: "80" }, { amount: "" }]);
  assert.equal(l.ok, true);
  assert.match(l.text, /\$40\.00 goes to the last part/);
});

test("short and over are both said, and neither is allowed", () => {
  const s = leftLine(line, [{ amount: "80" }, { amount: "30" }]);
  assert.equal(s.ok, false); assert.match(s.text, /\$10\.00 short/);
  const o = leftLine(line, [{ amount: "80" }, { amount: "50" }]);
  assert.equal(o.ok, false); assert.match(o.text, /\$10\.00 over/);
});

test("an exact sum is fine, and a blank last part with nothing left is not", () => {
  assert.equal(splitProblem(line, [{ amount: "80" }, { amount: "40" }]), "");
  assert.match(splitProblem(line, [{ amount: "120" }, { amount: "" }]), /nothing/);
});

test("a blank amount anywhere but last, a zero, and a single part are refused", () => {
  assert.match(splitProblem(line, [{ amount: "" }, { amount: "120" }]), /above zero/);
  assert.match(splitProblem(line, [{ amount: "0" }, { amount: "120" }]), /above zero/);
  assert.match(splitProblem(line, [{ amount: "120" }]), /at least two/);
  assert.match(splitProblem(line, Array.from({ length: MAX_PARTS + 1 }, () => ({ amount: "1" }))), /at most/);
});

test("the body sends a blank last amount blank and carries notes", () => {
  const b = splitBody([{ category: "Gear", amount: "80", note: "" }, { category: "Food", amount: "", note: "lunch" }]);
  assert.deepEqual(b, { parts: [{ category: "Gear", amount: "80", note: "" }, { category: "Food", amount: "", note: "lunch" }] });
});

test("usdText never prints a minus", () => { assert.equal(usdText(-1050), "$10.50"); });
