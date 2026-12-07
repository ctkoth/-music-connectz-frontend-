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
