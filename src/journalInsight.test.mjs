import test from "node:test";
import assert from "node:assert/strict";
import { monthTitle, monthShort, monthGrid, dayAction, barPercents, entriesWord, tagBody, canPreview, longestLine } from "./journalInsight.js";

const cal = { month: "2026-03", today: "2026-03-10", first_weekday: 6, days_in_month: 31,
  days: [{ day: "2026-03-05", count: 2, starred: true }, { day: "2026-03-20", count: 1, starred: false }] };

test("a month title is fixed English, and junk is empty", () => {
  assert.equal(monthTitle("2026-03"), "March 2026");
  assert.equal(monthTitle("2026-12"), "December 2026");
  assert.equal(monthTitle("2026-13"), "");
  assert.equal(monthTitle(null), "");
  assert.equal(monthShort("2026-03"), "Mar");
});

test("the grid starts on the server's weekday and pads to whole weeks", () => {
  const rows = monthGrid(cal);
  assert.ok(rows.every((r) => r.length === 7));
  assert.equal(rows[0].filter((c) => c === null).length, 6);   // March 2026 starts on a Sunday
  assert.equal(rows[0][6].day, "2026-03-01");
  assert.equal(rows.flat().filter(Boolean).length, 31);
});

test("a day carries its count, star, today and future", () => {
  const cells = monthGrid(cal).flat().filter(Boolean);
  const d5 = cells.find((c) => c.n === 5), d6 = cells.find((c) => c.n === 6);
  assert.deepEqual([d5.count, d5.starred], [2, true]);
  assert.deepEqual([d6.count, d6.starred], [0, false]);
  assert.equal(cells.find((c) => c.n === 10).today, true);
  assert.equal(cells.find((c) => c.n === 11).future, true);
  assert.equal(cells.find((c) => c.n === 10).future, false);
});

test("an empty or junk calendar draws nothing", () => {
  assert.deepEqual(monthGrid(null), []);
  assert.deepEqual(monthGrid({}), []);
});

test("pressing a day opens it, offers to write it, or does nothing for the future", () => {
  const cells = monthGrid(cal).flat().filter(Boolean);
  assert.equal(dayAction(cells.find((c) => c.n === 5)), "open");
  assert.equal(dayAction(cells.find((c) => c.n === 6)), "write");
  assert.equal(dayAction(cells.find((c) => c.n === 20)), "none");   // after today in this fixture
  assert.equal(dayAction(null), "none");
});

test("bars scale to the busiest month and a zero month stays zero", () => {
  assert.deepEqual(barPercents([{ entries: 0 }, { entries: 5 }, { entries: 10 }]), [0, 50, 100]);
  assert.deepEqual(barPercents([{ entries: 0 }, { entries: 0 }]), [0, 0]);
  assert.deepEqual(barPercents(null), []);
});

test("entry wording", () => {
  assert.equal(entriesWord(1), "1 entry");
  assert.equal(entriesWord(0), "0 entries");
});

test("a tag request always says dry explicitly", () => {
  assert.deepEqual(tagBody({ action: "rename", tag: "a", to: "b", dry: true }), { action: "rename", tag: "a", dry: true, to: "b" });
  assert.deepEqual(tagBody({ action: "delete", tag: "a", dry: false }), { action: "delete", tag: "a", dry: false });
  assert.equal("to" in tagBody({ action: "delete", tag: "a", to: "zzz", dry: true }), false);
});

test("a rename needs a different name before it can preview", () => {
  assert.equal(canPreview({ action: "rename", tag: "a", to: "" }), false);
  assert.equal(canPreview({ action: "rename", tag: "a", to: "#A" }), false);
  assert.equal(canPreview({ action: "rename", tag: "a", to: "b" }), true);
  assert.equal(canPreview({ action: "delete", tag: "a" }), true);
  assert.equal(canPreview({ action: "delete", tag: "" }), false);
});

test("the longest run says what it counts and is silent when there is none", () => {
  assert.equal(longestLine({ longest_streak: 0 }), "");
  assert.equal(longestLine(null), "");
  assert.match(longestLine({ longest_streak: 1, longest_streak_ends: "2026-03-05" }), /1 day in a row, ending 2026-03-05/);
});

test("no word count anywhere on this screen's logic", async () => {
  const fs = await import("node:fs");
  for (const f of ["src/journalInsight.js", "src/components/JournalInsight.jsx"]) {
    const src = fs.readFileSync(new URL("../" + f, import.meta.url), "utf8").replace(/\/\/.*|\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(src, /\.split\(\/\\s|words_written|wordCount|\.body\.length/);
  }
});

import { listParams } from "./journalShelves.js";
test("a place and a person narrow the list, and an @ is dropped", () => {
  const p = listParams({ place: " Bristol ", person: "@sam" });
  assert.equal(p.get("place"), "Bristol");
  assert.equal(p.get("person"), "sam");
  assert.equal(listParams({}).has("place"), false);
  assert.equal(listParams({ place: "  " }).has("place"), false);
});
