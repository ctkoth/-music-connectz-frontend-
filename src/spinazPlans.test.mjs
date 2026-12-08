import test from "node:test";
import assert from "node:assert/strict";
import { confirmText, costText, currentLine, gainText, groupPlans, replacesLine, shortLine } from "./spinazPlans.js";

const premium = { key: "premium_month", tier: "premium", label: "Premium · month", spinaz: 700, cost: { resource: "spinaz", amount: 700 },
  gain: { tier: "premium", until: "2027-01-07T10:00:00Z", forever: false }, replaces_days: 0, short: 0, founding: false };

test("the cost carries its resource and a minus", () => {
  assert.equal(costText(premium), "−700 🍥");
  assert.equal(costText({ cost: { amount: 21000 } }), "−21,000 🍥");
});

test("what it buys is a date, or for good", () => {
  assert.equal(gainText(premium), "Premium until Jan 7, 2027");
  assert.equal(gainText({ gain: { tier: "statz", until: null, forever: true } }), "StatZ for good");
  assert.equal(gainText({ gain: { tier: "statz", until: null, forever: false } }), null);
  assert.equal(gainText(null), null);
});

test("how far short is said before the press, and not at all when it is covered", () => {
  assert.equal(shortLine({ short: 450 }), "You need 450 more 🍥.");
  assert.equal(shortLine({ short: 0 }), "");
});

test("going up says what the days left are worth: nothing", () => {
  assert.match(replacesLine({ replaces_days: 12 }), /12 days left.*not credited/);
  assert.match(replacesLine({ replaces_days: 1 }), /1 day left/);
  assert.equal(replacesLine({ replaces_days: 0 }), "");
});

test("the confirm names the price, the gain and that it is not refunded", () => {
  const t = confirmText({ ...premium, replaces_days: 5 });
  assert.match(t, /−700 🍥 for Premium until Jan 7, 2027/);
  assert.match(t, /5 days left/);
  assert.match(t, /not refunded/);
});

test("where the member stands is worded, and a card plan is never stacked on", () => {
  assert.match(currentLine({ current: { tier: "premium", until: "2027-01-07T10:00:00Z" } }), /Premium until Jan 7, 2027/);
  assert.equal(currentLine({ current: { lifetime: true } }), "You have StatZ for good.");
  assert.match(currentLine({ current: { tier: "statz", billed_elsewhere: true } }), /billed another way/);
  assert.equal(currentLine({ current: { tier: "free" } }), "");
  assert.equal(currentLine(null), "");
});

test("founding plans lead, then StatZ, then Premium; an empty group is not drawn", () => {
  const rows = [premium,
    { key: "statz_month", tier: "statz", founding: false },
    { key: "founding_month", tier: "statz", founding: true }];
  assert.deepEqual(groupPlans(rows).map((g) => g.key), ["founding", "statz", "premium"]);
  assert.deepEqual(groupPlans([premium]).map((g) => g.key), ["premium"]);
  assert.deepEqual(groupPlans(undefined), []);
});
