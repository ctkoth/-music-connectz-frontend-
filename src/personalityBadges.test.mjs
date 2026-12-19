import { test } from "node:test";
import assert from "node:assert/strict";
import { personalityRows, withoutPersonality, sharedRule, mineOf, COLOR_CLASS } from "./personalityBadges.js";

const cat = [
  { key: "ear", name: "Ear" },
  { key: "personality_intj", name: "Architect INTJ", declared: true, personality: "INTJ", color: "purple", how: "H", effect_note: "N" },
  { key: "personality_infp", name: "Mediator INFP", declared: true, personality: "INFP", color: "green", how: "H", effect_note: "N" },
  { key: "cut_royaltiez", name: "Cut", penalty: true },
];

test("the sixteen are split from the ordinary catalogue, order kept", () => {
  assert.deepEqual(personalityRows(cat).map((r) => r.key), ["personality_intj", "personality_infp"]);
  assert.deepEqual(withoutPersonality(cat).map((r) => r.key), ["ear", "cut_royaltiez"]);
});

test("a badge is a personality one only when the server says declared AND names the type", () => {
  assert.deepEqual(personalityRows([{ key: "x", declared: true }]), []);
  assert.deepEqual(personalityRows(null), []);
  assert.deepEqual(withoutPersonality(undefined), []);
});

test("an older server with no such badges renders nothing, with no invented rule", () => {
  assert.deepEqual(personalityRows([{ key: "ear" }]), []);
  assert.deepEqual(sharedRule([]), { how: "", does: "" });
});

test("the shared rule is the server's sentence, not ours", () => {
  assert.deepEqual(sharedRule(personalityRows(cat)), { how: "H", does: "N" });
});

test("the member's own is whichever one they hold, and none is none", () => {
  const rows = personalityRows(cat);
  assert.equal(mineOf(rows, new Set(["ear", "personality_infp"])).personality, "INFP");
  assert.equal(mineOf(rows, new Set(["ear"])), null);
});

test("every colour the server can send has a class", () => {
  for (const c of ["purple", "green", "cyan", "gold"]) assert.ok(COLOR_CLASS[c], c);
});

import { keepOffer } from "./personalityBadges.js";

test("a visitor is offered the badge with the join wording, a member is told they hold it", () => {
  const badge = { key: "personality_intj", name: "Architect INTJ", icon: "badge_personality_intj.png", emoji: "♟️" };
  const v = keepOffer({ badge, saved: false });
  assert.equal(v.cta, "Keep your badge, discover others' PersonalitieZ");
  assert.match(v.title, /Architect INTJ/);
  const m = keepOffer({ badge, saved: true });
  assert.equal(m.cta, "");
  assert.match(m.title, /You hold/);
});

test("no badge from the server means no offer, never an invented one", () => {
  assert.equal(keepOffer({ saved: false }), null);
  assert.equal(keepOffer({ badge: null }), null);
  assert.equal(keepOffer(null), null);
});

// typeLines: a type's description is its four letters as the server's axes word them.
{
  const { typeLines } = await import("./personalityBadges.js");
  const axes = [
    { left: { code: "I", label: "Inward", blurb: "b1" }, right: { code: "E", label: "Outward", blurb: "b2" } },
    { left: { code: "N", label: "Ideas", blurb: "b3" }, right: { code: "S", label: "Facts", blurb: "b4" } },
  ];
  const assert = (await import("node:assert/strict")).default;
  assert.deepEqual(typeLines(axes, "IS").map((l) => l.code), ["I", "S"]);
  assert.deepEqual(typeLines(axes, "IX"), []);
  assert.deepEqual(typeLines([], "IS"), []);
  assert.deepEqual(typeLines(axes, "ISTJ"), []);
}

{
  const { writeupFor, badgeCode, WRITEUPS } = await import("./personalityWriteups.js");
  const assert = (await import("node:assert/strict")).default;
  assert.equal(Object.keys(WRITEUPS).length, 16);
  assert.ok(writeupFor("entj").about);
  assert.equal(writeupFor("EN--"), null);
  assert.equal(badgeCode({ key: "personality_intj" }), "INTJ");
  assert.equal(badgeCode({ key: "sober" }), "");
}
