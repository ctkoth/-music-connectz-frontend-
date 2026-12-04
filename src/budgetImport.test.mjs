import test from "node:test";
import assert from "node:assert/strict";
import { usd, changeText, compareLine, previewLine, canImport, importBody, editBody, isArrived, listQuery } from "./budgetImport.js";

test("usd and signed change", () => {
  assert.equal(usd(-1250), "−$12.50");
  assert.equal(changeText(0), "no change");
  assert.equal(changeText(1200), "+$12.00");
  assert.equal(changeText(-500), "−$5.00");
});

test("compare says why when there is no earlier month, and never a verdict", () => {
  assert.equal(compareLine(null), "");
  assert.equal(compareLine({ prev: null, why_none: "Nothing last month." }), "Nothing last month.");
  const line = compareLine({ prev: {}, prev_month: "2026-09", change: { spent_cents: -3500, income_cents: 0 } });
  assert.equal(line, "Out $35.00 less than 2026-09 · In the same");
  assert.ok(!/good|bad|better|worse|save/i.test(line));
});

test("the preview line counts what was read, new, already here and unreadable", () => {
  assert.equal(previewLine({ read: 4, new: 4, already_in: 0, rejected_n: 2 }), "4 lines read · 4 new · 2 couldn't be read");
  assert.equal(previewLine({ read: 1, new: 0, already_in: 1, rejected_n: 0 }), "1 line read · 0 new · 1 already here");
});

test("Import is live only after a preview with something new", () => {
  assert.equal(canImport(null), false);
  assert.equal(canImport({ dry: true, new: 0 }), false);
  assert.equal(canImport({ dry: true, new: 3 }), true);
  assert.equal(canImport({ dry: false, new: 3 }), false);
});

test("a preview body can never add, and the sign switch is explicit", () => {
  assert.deepEqual(importBody("x", { dry: true }), { csv: "x", dry: true, negative_is_expense: true });
  assert.equal(importBody("x", { dry: false, negativeIsExpense: false }).negative_is_expense, false);
  assert.equal(importBody("x", {}).dry, false);
});

test("an edit sends only what changed, and an arrived line sends only category and note", () => {
  const line = { kind: "expense", category: "Food", amount_cents: 1000, on: "2026-10-05", note: "a", source: "manual" };
  assert.deepEqual(editBody(line, { kind: "expense", category: "Food", amount: "10", on: "2026-10-05", note: "a" }), {});
  assert.deepEqual(editBody(line, { kind: "expense", category: "Gear", amount: "12.5", on: "2026-10-05", note: "a" }),
    { category: "Gear", amount: "12.5" });
  assert.deepEqual(editBody(line, { kind: "income", category: "Food", amount: "10", on: "2026-10-05", note: "a", arrived: true }), {});
  assert.equal(isArrived({ source: "bank" }), true);
  assert.equal(isArrived({ source: "manual" }), false);
  assert.equal(isArrived({ source: "rule" }), false);
});

test("the list query adds only filters that are set", () => {
  assert.equal(listQuery("2026-10"), "?month=2026-10");
  assert.equal(listQuery("2026-10", { q: " taco ", category: "Food" }), "?month=2026-10&q=taco&category=Food");
});
