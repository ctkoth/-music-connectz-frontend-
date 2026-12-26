import test from "node:test";
import assert from "node:assert/strict";
import { planLine, planTitle, upgradeChoices, upgradeLine, waysOut } from "./myPlan.js";

const card = { how: "card", tier: "statz", label: "StatZ", price_cents: 1500, every: "month",
  renews_at: "2027-01-20T12:00:00Z", can_cancel: true, refund: { eligible: false } };

test("the plan reads as what it is, and what happens next", () => {
  assert.equal(planTitle(card), "StatZ · $15 a month");
  assert.equal(planTitle({ ...card, founding: true, price_cents: 1050 }), "Founding StatZ · $10.50 a month");
  assert.equal(planLine(card), "Renews January 20, 2027.");
  assert.match(planLine({ ...card, renews_at: null, cancelled: true, ends_at: "2027-01-20T12:00:00Z" }), /^Cancelled\. Yours until January 20, 2027/);
  assert.match(planLine({ ...card, past_due: true }), /didn't go through/);
});

test("inside ten days the refund leads; after them cancelling says there is none", () => {
  const early = waysOut({ ...card, refund: { eligible: true, days_left: 7 } });
  assert.deepEqual(early.map((w) => w.key), ["refund", "cancel"]);
  assert.match(early[0].says, /Full refund.*7 days left/);
  const late = waysOut(card);
  assert.deepEqual(late.map((w) => w.label), ["Cancel my plan"]);
  assert.match(late[0].says, /until January 20, 2027.*No refund/);
  assert.deepEqual(waysOut({ ...card, can_cancel: false }), []);
});

test("somebody on Premium is told it stops, and what carries over, before paying for StatZ", () => {
  assert.equal(upgradeLine(card), "");
  assert.match(upgradeLine({ ...card, tier: "premium", unused_cents: 350 }), /never pay for both\. The \$3\.50 left/);
  assert.equal(upgradeLine({ how: "spinaz", tier: "premium" }), "");
});

test("the upgrade says what is charged now and what comes after it", () => {
  const plans = { year: { cents: 14300, difference_cents: 14300, then_cents: 15000 }, month: { cents: 680, difference_cents: 800, then_cents: 1500 },
    lifetime: { cents: 24905, difference_cents: 29300, then_cents: 0 } };
  assert.deepEqual(upgradeChoices({ plans }), [
    { plan: "month", cents: 680, now: "−$6.80 💵 first month", then: "then $15 a month", was: "$8" },
    { plan: "year", cents: 14300, now: "−$143 💵 first year", then: "then $150 a year", was: "" },
    { plan: "lifetime", cents: 24905, now: "−$249.05 💵 once", then: "lifetime, nothing after", was: "$293" }]);
  assert.deepEqual(upgradeChoices(null), []);
});
