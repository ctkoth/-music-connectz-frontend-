import test from "node:test";
import assert from "node:assert/strict";
import { profileChildren } from "./profileDoors.js";
import { parentsOf } from "./parents.js";

test("ProfileZ is the parent of the four Corey named, and they know it", () => {
  const keys = profileChildren().map((k) => k.key);
  for (const k of ["preferencez", "substancez", "nationalitiez", "wishlistz", "equipmentz"]) {
    assert.ok(keys.includes(k), k);
    assert.ok(parentsOf(k).includes("ProfileZ"), `${k} has a back button to ProfileZ`);
  }
  assert.ok(!keys.includes("profilez"), "the parent is not its own child");
});

test("ReWardZ is a Lilith child, and Lilith is the parent its back button names", () => {
  assert.deepEqual(parentsOf("rewardz"), ["Lilith"]);
});
