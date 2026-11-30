import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NO_TIER_CLASS, RUNG_CLASS, RUNG_STATES, TIER_CLASS, TIER_KEYS, rungStates, tierArt, tierClass } from "./scoreCard.js";

// The ladder as the server serves it: lowest rung first, with the thresholds Corey set and the ones we chose.
const LADDER = [
  { key: "thorough", name: "Thorough", emoji: "💯", at: 6.9 },
  { key: "decent", name: "Decent", emoji: "🥈", at: 7.5 },
  { key: "legendary", name: "Legendary", emoji: "🥇", at: 8.9 },
  { key: "supreme", name: "Supreme", emoji: "🌟", at: 9.4 },
  { key: "perfect", name: "Perfect", emoji: "💎", at: 9.9 },
];
const states = (earned, next) => rungStates(LADDER, earned, next).map((r) => r.state);

test("every tier the server can award has a look, and nothing else does", () => {
  assert.deepEqual(TIER_KEYS, ["thorough", "decent", "legendary", "supreme", "perfect"]);
  for (const key of TIER_KEYS) assert.ok(TIER_CLASS[key], key);
  assert.equal(Object.keys(TIER_CLASS).length, TIER_KEYS.length);
});

test("a number under the first rung wears the plain chip, not a tier's", () => {
  assert.equal(tierClass(null), NO_TIER_CLASS);
  assert.equal(tierClass(undefined), NO_TIER_CLASS);
  assert.equal(tierClass("bogus"), NO_TIER_CLASS);
  assert.equal(tierClass("perfect"), TIER_CLASS.perfect);
});

test("each tier's art is the file the Thorough badges already ship, full badge and numeral crop", () => {
  const root = path.resolve(import.meta.dirname, "..", "public");
  for (const key of TIER_KEYS) {
    assert.equal(tierArt(key), `/icons/badge_${key}.jpg`);
    assert.equal(tierArt(key, true), `/icons/badge_${key}_mark.jpg`);
    assert.ok(fs.existsSync(path.join(root, tierArt(key))), `${key} badge art`);
    assert.ok(fs.existsSync(path.join(root, tierArt(key, true))), `${key} numeral crop`);
  }
});

test("the rungs below the one earned have been passed, the earned one is lit, the next one is outlined, the rest wait", () => {
  assert.deepEqual(states("decent", "legendary"), ["passed", "earned", "next", "locked", "locked"]);
});

test("with no rung earned yet, the first rung is the next one and every other rung waits", () => {
  assert.deepEqual(states(null, "thorough"), ["next", "locked", "locked", "locked", "locked"]);
});

test("at the top, every rung below Perfect has been passed and Perfect is the one lit", () => {
  assert.deepEqual(states("perfect", null), ["passed", "passed", "passed", "passed", "earned"]);
});

test("the rungs keep the server's order and every field it sent", () => {
  const drawn = rungStates(LADDER, "decent", null);
  assert.deepEqual(drawn.map((r) => r.key), LADDER.map((r) => r.key));
  assert.equal(drawn[1].at, 7.5);
  assert.equal(drawn[1].name, "Decent");
});

test("every state has a look, and no state is missing from the list", () => {
  assert.deepEqual(RUNG_STATES, ["earned", "passed", "next", "locked"]);
  for (const s of RUNG_STATES) assert.ok(RUNG_CLASS[s], s);
});
