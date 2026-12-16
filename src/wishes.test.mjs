import test from "node:test";
import assert from "node:assert/strict";
import { budgetLine, dollars, fill, importBody, parseDollars, progressLine, rewardBody, safeHref, wishBody, wishCount } from "./wishes.js";

test("a typed price becomes cents, blank clears, junk is refused not guessed", () => {
  assert.deepEqual(parseDollars("$1,249.50"), { cents: 124950 });
  assert.deepEqual(parseDollars("59"), { cents: 5900 });
  assert.deepEqual(parseDollars("  "), { cents: null });
  for (const bad of ["abc", "5.999", "-3", "1e3", "$$5", "100001"]) assert.ok(parseDollars(bad).error, bad);
});

test("dollars words a price and says nothing for none", () => {
  assert.equal(dollars(5900), "$59");
  assert.equal(dollars(5995), "$59.95");
  assert.equal(dollars(null), "");
});

test("a bad price stops the wish before it is sent", () => {
  assert.ok(wishBody({ name: "x", kind: "gear", price: "lots" }).error);
  assert.deepEqual(wishBody({ name: "x", kind: "gear", price: "5", link: "" }).body, { name: "x", kind: "gear", note: "", link: "", price_cents: 500, budget_category: "" });
});

test("the plan's number is said before a wish is added", () => {
  assert.equal(wishCount(3, 12), "3 of 12 wishes");
  assert.equal(wishCount(30, null), "30 wishes");
});

test("progress is counts, and the fill is capped", () => {
  assert.equal(progressLine({ state: "building", goal: 10, done: 3 }), "3 of 10 tasks · 7 more to go");
  assert.match(progressLine({ state: "earned", goal: 10, done: 12 }), /Earned/);
  assert.equal(progressLine({ state: "claimed" }), "Claimed");
  assert.equal(fill({ goal: 10, done: 12 }), 1);
  assert.equal(fill({ goal: 0, done: 0 }), 0);
});

test("a reward needs a whole-number goal and something to be a prize", () => {
  assert.ok(rewardBody({ goal: "x", title: "a" }).error);
  assert.ok(rewardBody({ goal: 0, title: "a" }).error);
  assert.ok(rewardBody({ goal: 5 }).error);
  assert.deepEqual(rewardBody({ goal: "5", wish: "7" }).body, { goal: 5, only_verified: false, note: "", wish: 7 });
});

test("the price rides into gear only when ticked", () => {
  assert.equal(importBody({ wish: 1, kind: "other" }).with_price, false);
  assert.equal(importBody({ wish: 1, kind: "other", with_price: true }).with_price, true);
});

test("only a web address becomes an anchor", () => {
  assert.equal(safeHref("https://shop.example.com/x"), "https://shop.example.com/x");
  for (const bad of ["javascript:alert(1)", "data:text/html,x", "", null, "https://a.com/<b>"]) assert.equal(safeHref(bad), "", String(bad));
});

test("budget words come from the server, never made up here", () => {
  assert.equal(budgetLine(null), "");
  assert.equal(budgetLine({ reason: "It costs $59.00 and $12.00 is left this month." }), "It costs $59.00 and $12.00 is left this month.");
});
