import test from "node:test";
import assert from "node:assert/strict";
import { notMineUrl, notMineBody, confirmText, leftOutLine } from "./notMine.js";

test("the request names the take and a plain boolean", () => {
  assert.equal(notMineUrl("singz", 7), "/api/singz/take/7/mine/");
  assert.deepEqual(notMineBody(false), { mine: false });
  assert.deepEqual(notMineBody(true), { mine: true });
  assert.deepEqual(notMineBody(undefined), { mine: false });
});

test("the confirm carries the server's own sentence, with a safe fallback", () => {
  const door = { label: "Not me — leave it out of my scores", note: "Nothing is deleted." };
  assert.match(confirmText(door), /Not me — leave it out of my scores\?/);
  assert.match(confirmText(door), /Nothing is deleted\./);
  assert.match(confirmText(null), /put it back/);
});

test("a left-out row says the score, or that there was none, and never a made-up 0", () => {
  assert.match(leftOutLine({ at: "2026-12-04T00:00:00Z", overall: 7, exact: 7.34, genre: "R&B" }), /7\.3\/10 · R&B/);
  assert.match(leftOutLine({ at: "2026-12-04T00:00:00Z", overall: null }), /not scored/);
  assert.equal(leftOutLine(null), "");
});

import { askable, askAnswerLine } from "./notMine.js";

test("a question needs an id and its sentence, so a half-answer from an older server renders nothing", () => {
  assert.equal(askable({ id: 3, question: "Is this you?" }), true);
  assert.equal(askable({ id: 3 }), false);
  assert.equal(askable(null), false);
  assert.equal(askable(undefined), false);
});

test("each answer says what it did", () => {
  assert.match(askAnswerLine(true), /won't ask again/);
  assert.match(askAnswerLine(false), /Nothing was deleted/);
});
