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
  assert.deepEqual(wishBody({ name: "x", kind: "gear", price: "5", link: "" }).body, { name: "x", kind: "gear", note: "", link: "", price_cents: 500, budget_category: "", skill: "" });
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

test("a fall is worded like a rise, and too few to compare is a dash", async () => {
  const { changeText, yearsText } = await import("./wishes.js");
  assert.equal(changeText(1.2), "▲ +1.2");
  assert.equal(changeText(-0.8), "▼ −0.8");
  assert.equal(changeText(0), "no change");
  assert.equal(changeText(null), "—");
  assert.equal(yearsText(null), "no dates yet");
  assert.equal(yearsText(2.5), "2.5 yr");
});

test("skills, prices and shop folding build what the server reads", async () => {
  const { skillsBody, priceBody, splitShops, fromCoachBody } = await import("./wishes.js");
  assert.deepEqual(skillsBody("SM7B", ["Singer", "Singer"], "2026-12-01"), { name: "SM7B", skills: ["Singer"], acquired: "2026-12-01" });
  assert.equal(skillsBody("SM7B", [], undefined).acquired, undefined);
  assert.equal(skillsBody("SM7B", [], "").acquired, "");
  assert.deepEqual(priceBody({ price: "$129.99", shop: " Sweetwater " }), { body: { price_cents: 12999, shop: "Sweetwater" } });
  assert.ok(priceBody({ price: "" }).error);
  assert.ok(priceBody({ price: "abc" }).error);
  const s = splitShops(Array.from({ length: 50 }, (_, i) => i), 6);
  assert.equal(s.top.length, 6);
  assert.equal(s.rest.length, 44);
  assert.deepEqual(splitShops(undefined), { top: [], rest: [] });
  assert.deepEqual(fromCoachBody(3, 0, 1), { take_id: 3, item: 0, product: 1 });
});

test("gains are green and losses are red", async () => {
  const { changeClass } = await import("./wishes.js");
  assert.match(changeClass(1), /emerald/);
  assert.match(changeClass(-0.5), /ember/);
  assert.match(changeClass(0), /slate-400/);                 // no change is grey
  assert.doesNotMatch(changeClass(null), /emerald|ember/);
});

test("a projection always carries a question mark and says nothing without enough behind it", async () => {
  const { projectionLine, wishBody } = await import("./wishes.js");
  assert.equal(projectionLine(null), null);
  const none = projectionLine({ skill: "Singer", projected: null, pieces: [], why: "Nothing projected: it needs 2 pieces." });
  assert.equal(none.value, null);
  assert.match(none.head, /\?$/);
  const up = projectionLine({ skill: "Singer", projected: 2.2, pieces: [{}, {}], why: "" });
  assert.match(up.text, /▲ \+2\.2\?/);
  assert.match(projectionLine({ skill: "S", projected: -1, pieces: [{}, {}] }).text, /▼ −1\?/);
  assert.equal(wishBody({ name: "x", kind: "gear", price: "", skill: "Singer" }).body.skill, "Singer");
});

import { answerBody, askLine } from "./wishes.js";
test("answering is yes (skill + asked) or no (asked only), and the question reads as a question", () => {
  assert.deepEqual(answerBody("Singer"), { skill: "Singer", skill_asked: true });
  assert.deepEqual(answerBody(""), { skill_asked: true });
  assert.equal(askLine({ skill: "Singer" }), "Is it for Singer?");
  assert.equal(askLine(null), "");
  assert.equal(wishBody({ name: "x", kind: "gear", price: "", skill_asked: true }).body.skill_asked, true);
});
