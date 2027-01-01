import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { askedForCraft, CRAFT_WAIT_MS } from "./craftRatings.js";

test("a rating is listed when it was asked for, and only to its owner", () => {
  assert.equal(askedForCraft({ mine: true, craft: { score: 8 } }), true);
  assert.equal(askedForCraft({ mine: true, craft: {}, rating_note: "couldn't reach the rater" }), true);
  assert.equal(askedForCraft({ mine: true, craft: {}, rating_note: "no craft rating asked for" }), false);
  assert.equal(askedForCraft({ mine: true, craft: {}, rating_note: "" }), false);
  assert.equal(askedForCraft({ mine: false, craft: { score: 8 } }), false);
  assert.equal(askedForCraft(null), false);
});

test("DirectZ shows the rating and waits long enough to get it", () => {
  const src = readFileSync(new URL("./apps/DirectZ.jsx", import.meta.url), "utf8");
  assert.match(src, /<CraftRatings\b/);
  assert.match(src, /timeoutMs: CRAFT_WAIT_MS/);
  assert.ok(CRAFT_WAIT_MS > 120_000, "longer than the server's own limit");
});
