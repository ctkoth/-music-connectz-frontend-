import test from "node:test";
import assert from "node:assert/strict";
import { buildQuery, gridDays, gridRange, groupByDay, iso, toggleSource } from "./calendarz.js";
test("the grid is six Monday-first weeks covering the month", () => {
  const days = gridDays(2026, 11);                       // December 2026 starts on a Tuesday
  assert.equal(days.length, 42);
  assert.equal(days[0].key, "2026-11-30");
  assert.equal(days[0].date.getDay(), 1);
  assert.ok(days.filter((d) => d.inMonth).length === 31);
  const { start, end } = gridRange(2026, 11);
  assert.equal(iso(start), days[0].key);
  assert.equal(iso(end), days[41].key);
});
test("events group by their day", () => {
  const g = groupByDay([{ start: "2026-12-03T10:00:00" }, { start: "2026-12-03" }, { start: "2026-12-04" }]);
  assert.equal(g["2026-12-03"].length, 2);
  assert.equal(g["2026-12-04"].length, 1);
});
test("the query carries only what was set, and drops a leading @", () => {
  const { start, end } = gridRange(2026, 11);
  assert.equal(buildQuery({ start, end }), `from=2026-11-30&to=2027-01-10`);
  const q = new URLSearchParams(buildQuery({ start, end, sources: ["lilith", "collab"], q: " push ", member: "@bob", group: "friends" }));
  assert.equal(q.get("sources"), "lilith,collab");
  assert.equal(q.get("q"), "push");
  assert.equal(q.get("member"), "bob");
  assert.equal(q.get("group"), "friends");
});
test("toggling a source adds then removes it", () => {
  assert.deepEqual(toggleSource([], "lilith"), ["lilith"]);
  assert.deepEqual(toggleSource(["lilith", "collab"], "lilith"), ["collab"]);
});
