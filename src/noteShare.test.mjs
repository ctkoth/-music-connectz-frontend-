import test from "node:test";
import assert from "node:assert/strict";
import { shareUrl, countLine, changeLine, movedLine } from "./noteShare.js";
test("share wording", () => {
  assert.equal(shareUrl("https://x.net/", { path: "/n/abc" }), "https://x.net/n/abc");
  assert.equal(shareUrl("https://x.net", null), "");
  assert.equal(countLine({ used: 1, limit: 3, next: "Premium keeps 6 links" }), "1 of 3 notes shared as links · Premium keeps 6 links");
  assert.match(countLine({ used: 4, limit: null }), /as many as you like/);
});
test("score change is the coach's own numbers, never invented", () => {
  assert.match(changeLine({ score_exact: 6.2, potential: 8 }), /Now 6\.2\/10 → about 8\.0\/10/);
  assert.equal(changeLine({ score_exact: 8, potential: 8 }), "");
  assert.equal(changeLine({ score_exact: 6 }), "");
  assert.equal(movedLine(6.2, 7.1), "+0.9 since your last read (6.2 → 7.1)");
  assert.match(movedLine(7, 6.5), /^−0\.5/);
  assert.equal(movedLine(null, 7), "");
});
