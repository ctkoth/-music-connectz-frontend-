import { test } from "node:test";
import assert from "node:assert/strict";
import { cardOf, roster } from "./personaRoster.js";

const now = Date.UTC(2026, 11, 29);
const since = (y) => ({ periods: [{ start: `${y}-12-29` }] });

test("a new persona has no years and no stars, and says what it needs", () => {
  assert.deepEqual(cardOf({ skills: [] }, {}, now), { skills: 0, years: null, rating: null, top: null, todo: "Pick your skills" });
});

test("years are the longest-held skill's, stars the median of the rated ones only", () => {
  const c = cardOf({ skills: [{ name: "a", ...since(2016) }, { name: "b", ...since(2021) }, { name: "c", ...since(2025) }] }, { a: { rating: 6 }, b: { rating: 9 }, c: { rating: null } }, now);
  assert.deepEqual([c.skills, c.years, c.rating, c.top.name, c.todo], [3, 10, 7.5, "b", ""]);
});

test("an undated skill is a thing to do, not a zero", () => {
  const c = cardOf({ skills: [{ name: "a" }] }, {}, now);
  assert.deepEqual([c.years, c.rating, c.todo], [null, null, "Add when you started"]);
});

test("yours lead by years; the rest keep their order", () => {
  const all = [["x"], ["y"], ["z"], ["w"]];
  const r = roster(all, [{ key: "y", skills: [] }, { key: "z", skills: [{ name: "a", ...since(2020) }] }], {}, now);
  assert.deepEqual(r.yours.map((c) => c.row[0]), ["z", "y"]);
  assert.deepEqual(r.rest.map((c) => c.row[0]), ["x", "w"]);
});
