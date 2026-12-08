import test from "node:test";
import assert from "node:assert/strict";
import { earnLine, statusLine, cleanBudget, genresFrom, promoPaidLine, promoHeldLine, declinedLine } from "./promoz.js";

const promo = { listen: 1, comment: 2, comment_min_chars: 20, left: 90, eligible: true, why: "", earned: [], mine: false };

test("a listener is told what each action pays before pressing anything", () => {
  const l = earnLine(promo);
  assert.deepEqual(l.bits.map((b) => b.gain), [1, 2]);
  assert.match(l.bits[0].what, /30 seconds/);
  assert.match(l.bits[1].what, /20\+ characters/);
  assert.equal(l.left, 90);
});
test("nothing is said to the promoter about their own campaign, or when there is none", () => {
  assert.equal(earnLine({ ...promo, mine: true }), null);
  assert.equal(earnLine(null), null);
});
test("a member who cannot earn is told why, with the server's sentence", () => {
  const l = earnLine({ ...promo, eligible: false, why: "It's aimed at jazz." });
  assert.equal(l.eligible, false);
  assert.equal(l.why, "It's aimed at jazz.");
});
test("what was already earned is marked, never offered twice", () => {
  const l = earnLine({ ...promo, earned: ["listen"] });
  assert.equal(l.bits[0].done, true);
  assert.equal(l.bits[1].done, false);
});
test("the receipt names what was counted", () => {
  const s = statusLine({ paid: 3, budget: 200, people: 1, listens: 1, comments: 1, left: 197 });
  assert.match(s, /3 of 200/);
  assert.match(s, /1 member: 1 listen, 1 comment/);
});
test("a budget is a whole number inside the server's range", () => {
  assert.equal(cleanBudget("250", 100, 2000), 250);
  assert.equal(cleanBudget("50", 100, 2000), null);
  assert.equal(cleanBudget("abc", 100, 2000), null);
  assert.equal(cleanBudget("5000", 100, 2000), null);
});
test("genres are trimmed, lower-cased, unique and at most five", () => {
  assert.deepEqual(genresFrom(" Drill, drill ,Jazz\nTrap"), ["drill", "jazz", "trap"]);
  assert.equal(genresFrom("a,b,c,d,e,f,g").length, 5);
});

test("only what the server says it paid is shown, and nothing is said for nothing", () => {
  assert.match(promoPaidLine(2), /\+2 /);
  for (const none of [0, null, undefined, "", "x", -1]) assert.equal(promoPaidLine(none), "");
});

test("a held comment says how much, for how long, and that it can be refused", () => {
  assert.match(promoHeldLine(2, 10), /\+2 .* held for 10 min, paid if your comment stands/);
  assert.equal(promoHeldLine(0, 10), "");
  assert.equal(promoHeldLine(undefined, 10), "");
});

test("the card says how many comments the promoter declined, and nothing when none", () => {
  assert.match(declinedLine({ comments_declined: 2, comments_total: 5 }), /declined 2 of 5 comments/);
  assert.equal(declinedLine({ comments_declined: 0, comments_total: 5 }), "");
  assert.equal(declinedLine({}), "");
});

test("the card's comment line states the hold, and the receipt names what is held and declined", () => {
  const l = earnLine({ ...promo, hold_minutes: 10, comments_declined: 1, comments_total: 3 });
  assert.match(l.bits[1].what, /held 10 min/);
  assert.match(l.declined, /declined 1 of 3/);
  const t = statusLine({ paid: 1, budget: 200, people: 1, listens: 1, comments: 1, held: 2, declined: 1, left: 197 });
  assert.match(t, /2 .* held for comments/);
  assert.match(t, /1 comment declined/);
});
