import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NO_TIER_CLASS, TIER_CLASS, TIER_KEYS, tierArt, tierClass } from "./scoreCard.js";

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
