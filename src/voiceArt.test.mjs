import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { VOICE_ART, voiceArt } from "./voiceArt.js";

test("the four voices have their art, and every file is committed", () => {
  assert.deepEqual(Object.keys(VOICE_ART).sort(), ["corey", "leemy", "lilith", "polly"]);
  for (const path of Object.values(VOICE_ART)) assert.ok(existsSync(new URL(`../public${path}`, import.meta.url)), path);
});

test("a server choice or a bare key finds the art, and anything else gets none", () => {
  assert.equal(voiceArt("preset:polly"), "/icons/voice_polly.jpg");
  assert.equal(voiceArt("corey"), "/icons/voice_corey.jpg");
  assert.equal(voiceArt("preset:standard"), "");
  assert.equal(voiceArt("custom:7"), "");
  assert.equal(voiceArt(undefined), "");
});
