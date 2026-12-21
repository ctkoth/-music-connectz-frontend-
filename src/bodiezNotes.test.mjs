import test from "node:test";
import assert from "node:assert/strict";
import { monthTitle, monthGrid, dayLabel, noteBody, noteCount } from "./bodiezNotes.js";

test("the month is laid out Monday first with the 1st under its weekday", () => {
  const rows = monthGrid({ month: "2026-12", first_weekday: 1, days_in_month: 31, days: [{ day: "2026-12-03", sessions: 2, sets: 9 }] });
  assert.equal(rows.every((r) => r.length === 7), true);
  assert.equal(rows[0][0], null);
  assert.equal(rows[0][1].n, 1);
  const three = rows.flat().find((c) => c && c.n === 3);
  assert.deepEqual([three.sessions, three.sets], [2, 9]);
  assert.equal(rows.flat().find((c) => c && c.n === 4).sessions, 0, "a quiet day is a zero, not a missing day");
});
test("words: a title, a day, a note", () => {
  assert.equal(monthTitle("2026-12"), "December 2026");
  assert.equal(monthTitle("junk"), "");
  assert.match(dayLabel({ day: "d", sessions: 1, sets: 1 }), /1 session, 1 set$/);
  assert.match(dayLabel({ day: "d", sessions: 0, sets: 0 }), /nothing logged/);
  assert.deepEqual(noteBody(null), { text: "" });
  assert.equal(noteCount("abc", 500), "3 / 500");
  assert.deepEqual(monthGrid(null), []);
});
