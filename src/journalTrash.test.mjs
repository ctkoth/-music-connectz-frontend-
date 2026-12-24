import test from "node:test";
import assert from "node:assert/strict";
import { daysLeft, goneLine, deleteConfirm, foreverConfirm, rowLabel } from "./journalTrash.js";

const NOW = Date.parse("2026-12-24T12:00:00Z");
const at = (days) => new Date(NOW + days * 86400000).toISOString();

test("days left rounds up and never goes below zero", () => {
  assert.equal(daysLeft(at(12), NOW), 12);
  assert.equal(daysLeft(at(0.2), NOW), 1);
  assert.equal(daysLeft(at(-3), NOW), 0);
});

test("a missing or junk date says nothing", () => {
  assert.equal(daysLeft("", NOW), null);
  assert.equal(daysLeft("soon", NOW), null);
  assert.equal(goneLine(undefined, NOW), "");
});

test("the line reads today, tomorrow and N days", () => {
  assert.equal(goneLine(at(-1), NOW), "Gone for good today");
  assert.equal(goneLine(at(1), NOW), "Gone for good tomorrow");
  assert.equal(goneLine(at(12), NOW), "Gone for good in 12 days");
});

test("the delete confirm is a Trash, and names a post that stays up", () => {
  const c = deleteConfirm("2026-12-01", 30, true);
  assert.match(c, /Trash/);
  assert.match(c, /30 days/);
  assert.match(c, /post you published/);
  assert.doesNotMatch(deleteConfirm("2026-12-01"), /post/);
  assert.doesNotMatch(c, /can't be undone/);
});

test("the forever confirm says it cannot be undone", () => {
  assert.match(foreverConfirm(1), /can't be undone/);
  assert.match(foreverConfirm(3), /3 entries/);
});

test("a row label falls back from title to words to day", () => {
  assert.equal(rowLabel({ title: " Hi ", snippet: "x", day: "d" }), "Hi");
  assert.equal(rowLabel({ title: "", snippet: "some words here", day: "d" }), "some words here");
  assert.equal(rowLabel({ title: "", snippet: "", day: "2026-12-01" }), "2026-12-01");
});
