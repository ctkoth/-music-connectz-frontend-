import test from "node:test";
import assert from "node:assert/strict";
import { addsTo, dayLabel, doneDay, joinLog, logPath, olderLogLabel } from "./lilithLogbook.js";

const t = (id, done_at) => ({ id, done_at });

test("days read as the member would say them", () => {
  const now = new Date(2027, 0, 1, 9);
  assert.equal(dayLabel("2027-01-01", now), "Today");
  assert.equal(dayLabel("2026-12-31", now), "Yesterday");
  assert.match(dayLabel("2026-12-25", now), /2026/);
  assert.doesNotMatch(dayLabel("2027-01-20", now), /2027/);
  assert.equal(dayLabel("", now), "");
  assert.equal(doneDay({ done_at: "junk" }), "");
  assert.equal(doneDay({}), "");
  assert.equal(doneDay({ done_at: new Date(2026, 11, 24, 23, 50).toISOString() }), "2026-12-24");
});

test("pages join newest first, once each, and an open task never slips in", () => {
  const a = [t(3, "2026-12-03"), t(2, "2026-12-02")], b = [t(2, "2026-12-02"), t(1, "2026-12-01"), t(9, null)];
  assert.deepEqual(joinLog(a, b).map((x) => x.id), [3, 2, 1]);
  assert.deepEqual(joinLog([t(4, "2026-12-04"), ...a], b).map((x) => x.id), [4, 3, 2, 1], "a new tick pushes none out");
  assert.deepEqual(joinLog(undefined, undefined), []);
});

test("addresses, the older button, and where a new task goes", () => {
  assert.equal(logPath(), "/api/economy/lilith/logbook/");
  assert.equal(logPath(50, " a&b "), "/api/economy/lilith/logbook/?offset=50&q=a%26b");
  assert.equal(olderLogLabel(50, 120), "Show older · free (50 of 120 shown)");
  assert.equal(olderLogLabel(120, 120), "");
  assert.equal(olderLogLabel(5, undefined), "", "an older server says no total, so nothing is offered");
  assert.deepEqual(["logbook", "trash", "today"].map(addsTo), ["inbox", "inbox", "today"]);
});
