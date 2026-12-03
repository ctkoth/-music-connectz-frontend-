import test from "node:test";
import assert from "node:assert/strict";
import {
  answersBody, barHeights, coverage, dateRows, firstMissing, formLink, leftLine, questionsBody, readFormToken, setQuestion, share,
  toggleTarget,
} from "./sondayForms.js";

const Q = [
  { target: "title", label: "Title", kind: "text", required: true },
  { target: "due_date", label: "Due", kind: "date", required: false },
  { target: "field:3", label: "Budget", kind: "number", required: false },
  { target: "field:4", label: "I own it", kind: "checkbox", required: true },
];

test("a link holds the token and nothing else, and reads back", () => {
  const l = formLink("abcDEF123-_xyz789", "https://musicconnectz.net");
  assert.equal(l, "https://musicconnectz.net/sonday?form=abcDEF123-_xyz789");
  assert.equal(readFormToken("?form=abcDEF123-_xyz789"), "abcDEF123-_xyz789");
  assert.equal(readFormToken("?x=1&form=abcDEF123-_xyz789&y=2"), "abcDEF123-_xyz789");
});

test("something that could not be a token is not one", () => {
  for (const s of ["", "?form=", "?form=short", "?form=has space here", "?form=<script>alert(1)</script>", "?other=abcdefghij", "?form=" + "a".repeat(40)]) {
    assert.equal(readFormToken(s), "", s);
  }
});

test("what is still missing is named before Send, and a required box must be ticked", () => {
  assert.equal(firstMissing(Q, {}), "“Title” is needed.");
  assert.equal(firstMissing(Q, { title: "  " }), "“Title” is needed.");
  assert.equal(firstMissing(Q, { title: "x" }), "“I own it” needs to be ticked.");
  assert.equal(firstMissing(Q, { title: "x", "field:4": false }), "“I own it” needs to be ticked.");
  assert.equal(firstMissing(Q, { title: "x", "field:4": true }), "");
});

test("only answered questions are sent, numbers as numbers, blanks left out", () => {
  const body = answersBody(Q, { title: "  Mix  ", due_date: "", "field:3": "150.5", "field:4": true });
  assert.deepEqual(body, { title: "Mix", "field:3": 150.5, "field:4": true });
  assert.deepEqual(answersBody(Q, {}), {});
  assert.deepEqual(answersBody(Q, { "field:4": false }), { "field:4": false });
});

test("the title can never be taken off a form, and a ticked target is added with its own label", () => {
  const targets = [{ target: "title", label: "Title" }, { target: "description", label: "Details" }];
  const qs = [{ target: "title", label: "Title", required: true }];
  assert.deepEqual(toggleTarget(qs, targets, "title"), qs);
  const more = toggleTarget(qs, targets, "description");
  assert.deepEqual(more[1], { target: "description", label: "Details", required: false });
  assert.deepEqual(toggleTarget(more, targets, "description"), qs);
  assert.deepEqual(toggleTarget(qs, targets, "nope"), qs);
});

test("the title stays required however it is edited", () => {
  const qs = [{ target: "title", label: "Title", required: true }, { target: "description", label: "Details", required: false }];
  assert.equal(setQuestion(qs, "title", { required: false })[0].required, true);
  assert.equal(setQuestion(qs, "description", { required: true })[1].required, true);
  assert.deepEqual(questionsBody(qs)[0], { target: "title", label: "Title", required: true });
});

test("the daily line says what is left, and what is used up", () => {
  assert.equal(leftLine(3, 5), "3 of 5 left today");
  assert.equal(leftLine(0, 5), "You've used your 5 for today.");
});

test("a share of nothing is nothing to show, not 0%", () => {
  assert.equal(share(0, 0), null);
  assert.equal(share(1, 3), 33);
  assert.equal(share(0, 4), 0);
});

test("the date rows read in a scan order and add up to what the server partitioned", () => {
  const dates = { finished: 1, overdue: 2, due_week: 3, due_later: 4, no_date: 5 };
  const rows = dateRows(dates);
  assert.deepEqual(rows.map((r) => r.key), ["overdue", "due_week", "due_later", "no_date", "finished"]);
  assert.equal(rows.reduce((a, r) => a + r.n, 0), 15);
  assert.deepEqual(dateRows({}).map((r) => r.n), [0, 0, 0, 0, 0]);
});

test("bars are relative to the busiest day, and an empty series is flat", () => {
  const h = barHeights([{ day: "a", n: 2 }, { day: "b", n: 4 }, { day: "c", n: 0 }]);
  assert.deepEqual(h.map((d) => d.h), [0.5, 1, 0]);
  assert.deepEqual(barHeights([{ day: "a", n: 0 }]).map((d) => d.h), [0]);
  assert.deepEqual(barHeights([]), []);
});

test("coverage names the cards it covers", () => {
  assert.equal(coverage({ cards: 2, of: 3 }), "2 of 3 cards");
});
