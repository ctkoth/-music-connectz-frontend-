import test from "node:test";
import assert from "node:assert/strict";
import { countHint, countMax, hashtagBody, hashtagNote, platformFor } from "./hashtags.js";

// The server's list, as GET /api/economy/sentencez/ serves it (the numbers are the server's, not typed here).
const PLATFORMS = [
  { key: "x", label: "X", default: 2, limit: null, advice: "Two or fewer. More reads as spam." },
  { key: "ig", label: "Instagram", default: 3, limit: 5, advice: "Three is the safe default." },
  { key: "yt", label: "YouTube", default: 3, limit: 15, advice: "Past 15, YouTube ignores them all." },
];

test("a blank count and no platform send nothing, so the writer's own default applies", () => {
  assert.deepEqual(hashtagBody("", ""), {});
  assert.deepEqual(hashtagBody(null, undefined), {});
});

test("the count and the platform are sent apart, and zero is a count, not nothing", () => {
  assert.deepEqual(hashtagBody(3, ""), { hashtags: 3 });
  assert.deepEqual(hashtagBody("", "ig"), { hashtag_platform: "ig" });
  assert.deepEqual(hashtagBody(0, "yt"), { hashtags: 0, hashtag_platform: "yt" });
});

test("a platform is looked up in the server's list, and an unknown or missing one is none", () => {
  assert.equal(platformFor("ig", PLATFORMS).label, "Instagram");
  assert.equal(platformFor("tt", PLATFORMS), null);
  assert.equal(platformFor("", PLATFORMS), null);
  assert.equal(platformFor("ig", undefined), null);
});

test("a platform with a limit lowers the count box, and never raises the surface's own ceiling", () => {
  assert.equal(countMax(platformFor("ig", PLATFORMS), 30), 5);
  assert.equal(countMax(platformFor("yt", PLATFORMS), 30), 15);
  assert.equal(countMax(platformFor("x", PLATFORMS), 30), 30);   // no limit: the surface's own
  assert.equal(countMax(platformFor("yt", PLATFORMS), 10), 10); // a platform never lifts the ceiling
  assert.equal(countMax(null, 30), 30);
});

test("the hint says what a blank count means, in the platform's own number", () => {
  assert.equal(countHint("", null), "writer's choice");
  assert.equal(countHint("", platformFor("ig", PLATFORMS)), "3 for Instagram");
  assert.equal(countHint(4, platformFor("ig", PLATFORMS)), "most relevant first");
  assert.equal(countHint(0, platformFor("ig", PLATFORMS)), "none");
  assert.equal(countHint("", { label: "X" }), "writer's choice"); // a list without a default says nothing numeric
});

test("the server's note on a written piece is shown as sent, and nothing is invented", () => {
  assert.equal(hashtagNote({ note: "Instagram takes up to 5 here." }), "Instagram takes up to 5 here.");
  assert.equal(hashtagNote({ asked: 3, got: 3 }), "");
  assert.equal(hashtagNote(undefined), "");
});
