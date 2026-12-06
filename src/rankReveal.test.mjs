import test from "node:test";
import assert from "node:assert/strict";
import { FLASH_MS, LEAD_MS, RANK_SOUND, STEP_MS, rankSound, revealPlan } from "./rankReveal.js";

const LADDER = ["acceptable", "alright", "thorough", "decent", "legendary", "supreme", "perfect"].map((key) => ({ key }));

test("a rank lights every rung from the bottom up to the one earned, one after another", () => {
  const plan = revealPlan(LADDER, "decent");
  assert.deepEqual(Object.keys(plan.delays), ["acceptable", "alright", "thorough", "decent"]);
  assert.equal(plan.lit, 4);
  assert.equal(plan.delays.acceptable, LEAD_MS);
  assert.equal(plan.delays.alright, LEAD_MS + STEP_MS);
  assert.equal(plan.delays.thorough, LEAD_MS + 2 * STEP_MS);
  assert.equal(plan.delays.decent, LEAD_MS + 3 * STEP_MS);
});

test("the rungs above the one earned are never lit: the ladder shows what is ahead, it does not pretend to have reached it", () => {
  const plan = revealPlan(LADDER, "thorough");
  for (const key of ["decent", "legendary", "supreme", "perfect"]) assert.equal(plan.delays[key], undefined, key);
  assert.equal(plan.lit, 3);
});

test("the single flash falls after the last rung has lit, and the sound lands with it", () => {
  for (const { key } of LADDER) {
    const plan = revealPlan(LADDER, key);
    assert.ok(plan.glowAt > Math.max(...Object.values(plan.delays)), key);
    assert.equal(plan.endsAt, plan.glowAt + FLASH_MS);
    assert.equal(rankSound(plan), RANK_SOUND);
  }
});

test("a take with no rank has no reveal, no flash and no sound", () => {
  assert.equal(revealPlan(LADDER, null), null);
  assert.equal(revealPlan(LADDER, undefined), null);
  assert.equal(revealPlan(LADDER, ""), null);
  assert.equal(rankSound(null), null);
});

test("a rung the ladder does not have, or no ladder at all, is not celebrated", () => {
  assert.equal(revealPlan(LADDER, "mythic"), null);
  assert.equal(revealPlan([], "decent"), null);
  assert.equal(revealPlan(null, "decent"), null);
  assert.equal(revealPlan(undefined, "decent"), null);
});

test("the lowest and the highest rungs both work, and a longer climb takes longer", () => {
  const low = revealPlan(LADDER, "acceptable");
  assert.equal(low.lit, 1);
  const top = revealPlan(LADDER, "perfect");
  assert.equal(top.lit, 7);
  assert.ok(top.glowAt > low.glowAt);
  // the longest reveal is still under three seconds: nobody waits on a flourish to read their score
  assert.ok(top.endsAt < 3000, String(top.endsAt));
});

test("the sound is the badge sound the opt-in system already has", async () => {
  assert.equal(RANK_SOUND, "badge");
  const { SOUND_KEYS } = await import("node:fs").then(async (fs) => {
    const src = fs.readFileSync(new URL("./sound.js", import.meta.url), "utf8");
    return { SOUND_KEYS: [...src.matchAll(/^\s{2}([a-z_]+):\s*\[/gm)].map((m) => m[1]) };
  });
  assert.ok(SOUND_KEYS.includes(RANK_SOUND), "the sound key exists in sound.js");
});
