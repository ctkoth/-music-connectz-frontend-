import test from "node:test";
import assert from "node:assert/strict";
import { ruleBody, formProblem, defaultForm, stateWord, dueOccurrences, dueCount, dayText, stillDueLine, leftIfPostedLine, autoState } from "./budgetRules.js";

test("a complete form builds a body, an incomplete one says what is missing", () => {
  const f = { ...defaultForm(["Housing", "Bills"]), amount: "900", day: 1, note: " Rent " };
  assert.equal(formProblem(f), "");
  assert.deepEqual(ruleBody(f), { kind: "expense", amount: "900", category: "Bills", note: "Rent", cadence: "monthly", day: 1, starts: undefined, ends: null });
  assert.equal(formProblem({ ...f, amount: " " }), "Enter an amount.");
  assert.equal(formProblem({ ...f, day: 32 }), "Pick a day.");
  assert.equal(formProblem({ ...f, cadence: "weekly", day: 7 }), "Pick a day.");
  assert.equal(formProblem({ ...f, cadence: "weekly", day: 4 }), "");
  assert.equal(formProblem({ ...f, starts: "2026-05-01", ends: "2026-04-01" }), "It can't end before it starts.");
});

test("due means pending only; a paused rule is not counted", () => {
  const r = { active: true, occurrences: [{ on: "2026-10-01", state: "pending" }, { on: "2026-10-09", state: "posted" }, { on: "2026-10-23", state: "later" }] };
  assert.equal(dueOccurrences(r).length, 1);
  assert.equal(dueCount([r, { ...r, active: false }]), 1);
  assert.equal(stateWord("later"), "later this month");
});

test("dates are calendar days, not instants", () => {
  assert.equal(dayText("2026-10-01"), "Oct 1");
  assert.equal(dayText("2026-12-31"), "Dec 31");
  assert.equal(dayText(""), "");
});

test("still due says direction and the left line is said only when something is due", () => {
  assert.equal(stillDueLine({ still_due_out_cents: 0, still_due_in_cents: 0 }), "Nothing still due this month.");
  assert.equal(stillDueLine({ still_due_out_cents: 90000, still_due_in_cents: 5000 }), "Still due this month: $900.00 out and $50.00 in.");
  assert.equal(leftIfPostedLine({ still_due_out_cents: 0, still_due_in_cents: 0, left_cents: 5 }), "");
  const l = leftIfPostedLine({ still_due_out_cents: 90000, still_due_in_cents: 0, left_cents: 100000, left_if_posted_cents: 10000 });
  assert.match(l, /\$100\.00/);
  assert.match(l, /now \$1000\.00/);
  assert.ok(!/good|bad|should|save/i.test(l));
});

test("auto has four states and a lapse reads as resting, never off", () => {
  assert.equal(autoState({ can_auto: false, auto_on: false }), "locked");
  assert.equal(autoState({ can_auto: true, auto_on: false }), "off");
  assert.equal(autoState({ can_auto: true, auto_on: true, auto_running: true }), "on");
  assert.equal(autoState({ can_auto: false, auto_on: true, auto_running: false }), "resting");
});
