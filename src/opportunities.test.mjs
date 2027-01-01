import { test } from "node:test";
import assert from "node:assert/strict";
import { BLANK, answersText, bodyOf, closesText, findPath, formFrom, formFromNote, formProblem, narrowed, roomText } from "./opportunities.js";

const ok = { ...BLANK, title: "Singer for a hook", skill: "singz", amount: "50" };

test("closing dates are whole days on the reader's own clock", () => {
  const now = new Date(2027, 0, 1, 23, 50);
  assert.equal(closesText("2027-01-01", now), "Closes today");
  assert.equal(closesText("2027-01-02", now), "Closes tomorrow");
  assert.equal(closesText("2027-01-08", now), "Closes in 7 days");
  assert.equal(closesText("2026-12-31", now), "Closed");
  assert.equal(closesText(null, now), "");
});
test("the form says what is missing, and asks unpaid and trade what the other side gets", () => {
  assert.equal(formProblem(ok), "");
  assert.match(formProblem({ ...ok, skill: "" }), /who/);
  assert.match(formProblem({ ...ok, amount: "" }), /how much/);
  assert.match(formProblem({ ...ok, pay: "split", pct: "0" }), /percent/);
  assert.match(formProblem({ ...ok, pay: "free" }), /what they get/);
  assert.match(formProblem({ ...ok, pay: "trade" }), /trade/);
  assert.match(formProblem({ ...ok, spots: "21" }), /people/);
});
test("only the pay that was picked is sent, and a place only when somebody has to be there", () => {
  const b = bodyOf({ ...ok, pct: "20", place: "Denver" });
  assert.deepEqual([b.pay_cents, b.split_pct, b.place, b.deadline], [5000, undefined, "", null]);
  assert.equal(bodyOf({ ...ok, way: "either", place: " Denver " }).place, "Denver");
});
test("a posting read back gives the same body", () => {
  const b = bodyOf({ ...ok, pay: "split", pct: "20", deadline: "2027-02-01" });
  assert.deepEqual(bodyOf(formFrom({ ...b, pay_cents: 0, pay_unit: "" })), b);
});
test("a profile note starts a posting", () => {
  assert.deepEqual([formFromNote({ help_needed: "a drummer", rate: "$50" }).title, formFromNote({ rate: "$50" }).about], ["a drummer", "Rate: $50"]);
});
test("the question carries only what was set", () => {
  assert.equal(findPath({ q: " ", skill: "" }), "/api/economy/opportunitiez/open/");
  assert.equal(findPath({ q: "hook", fit: true }, 30), "/api/economy/opportunitiez/open/?q=hook&fit=1&offset=30");
  assert.equal(narrowed({ sort: "pay" }), false);
  assert.equal(narrowed({ fit: true }), true);
});
test("counts", () => {
  assert.equal(answersText(1), "1 answer");
  assert.equal(roomText({ up: 6, limit: 6, full: true, next: "Premium keeps 12" }), "6 of 6 up. Premium keeps 12.");
  assert.equal(roomText({ up: 2, limit: null }), "");
});
