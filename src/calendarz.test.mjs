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
import { weekOf, shiftDay, rangeFor, eventBody, eventProblem, formFrom } from "./calendarz.js";
test("a week is Monday to Sunday around any day in it, and junk is empty", () => {
  const w = weekOf("2026-12-23");                          // a Wednesday
  assert.deepEqual(w.map((d) => d.key), ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"]);
  assert.equal(weekOf("2026-12-27")[0].key, "2026-12-21"); // a Sunday belongs to the week before it
  assert.deepEqual(weekOf("nope"), []);
});
test("stepping a week crosses a month and a year", () => {
  assert.equal(shiftDay("2026-12-30", 7), "2027-01-06");
  assert.equal(shiftDay("2026-12-30", -7), "2026-12-23");
});
test("the window follows the view", () => {
  const w = rangeFor("week", { y: 2026, m: 11 }, "2026-12-23");
  assert.equal(iso(w.start), "2026-12-21");
  assert.equal(iso(w.end), "2026-12-27");
  assert.equal(iso(rangeFor("month", { y: 2026, m: 11 }, "").start), "2026-11-30");
});
test("an own event's form is checked in words and sent trimmed, blank times as empty", () => {
  assert.equal(eventProblem({ title: " ", day: "2026-12-23" }), "Give it a title.");
  assert.equal(eventProblem({ title: "x", day: "" }), "Pick a day.");
  assert.equal(eventProblem({ title: "x", day: "2026-12-23", end: "10:00" }), "An end time needs a start time.");
  assert.equal(eventProblem({ title: "x", day: "2026-12-23", start: "10:00", end: "09:00" }), "The end has to be after the start.");
  assert.equal(eventProblem({ title: "x", day: "2026-12-23", start: "09:00", end: "10:00" }), "");
  assert.deepEqual(eventBody({ title: " Gig ", day: "2026-12-23", start: "", end: "", note: " n " }), { title: "Gig", day: "2026-12-23", start_time: "", end_time: "", note: "n", location: "", repeat: "", repeat_until: "", remind: "" });
});
test("an event from the calendar fills the form back in", () => {
  const f = formFrom({ event_id: 4, id: "mine:4", title: "Load-in", start: "2026-12-23T09:00:00-05:00", end: "2026-12-23T10:30:00-05:00", all_day: false, note: "n" });
  assert.deepEqual(f, { id: 4, title: "Load-in", day: "2026-12-23", repeat: "", until: "", occurrence: "", start: "09:00", end: "10:30", note: "n", location: "", remind: "" });
  assert.equal(formFrom({ event_id: 5, title: "All day", start: "2026-12-24", all_day: true }).start, "");
});

import { repeatLine, skipBody, isOccurrenceForm } from "./calendarz.js";
const REPEATS = [{ key: "daily", label: "Every day" }, { key: "weekly", label: "Every week" }];

test("an occurrence opens its series on the series' own first day, never the pressed one", () => {
  const f = formFrom({ id: "mine:5:2026-12-15", event_id: 5, title: "Band", start: "2026-12-15T19:00:00", end: null, all_day: false,
    repeat: "weekly", occurrence: "2026-12-15", series_day: "2026-12-01", repeat_until: "2026-12-30" });
  assert.deepEqual([f.day, f.repeat, f.until, f.occurrence, f.id], ["2026-12-01", "weekly", "2026-12-30", "2026-12-15", 5]);
  assert.equal(isOccurrenceForm(f), true);
});
test("a plain event has no repeat, no occurrence and is not an occurrence form", () => {
  const f = formFrom({ id: "mine:6", event_id: 6, title: "x", start: "2026-12-10", all_day: true });
  assert.deepEqual([f.repeat, f.until, f.occurrence], ["", "", ""]);
  assert.equal(isOccurrenceForm(f), false);
  assert.equal(isOccurrenceForm(null), false);
});
test("the body carries the repeat and drops an end day when nothing repeats", () => {
  assert.deepEqual(Object.entries(eventBody({ title: " a ", day: "2026-12-01", repeat: "weekly", until: "2026-12-30" })).filter(([k]) => k.startsWith("repeat")),
    [["repeat", "weekly"], ["repeat_until", "2026-12-30"]]);
  const b = eventBody({ title: "a", day: "2026-12-01", repeat: "", until: "2026-12-30" });
  assert.deepEqual([b.repeat, b.repeat_until], ["", ""]);
});
test("a repeat that ends before it starts is caught before the press", () => {
  assert.match(eventProblem({ title: "a", day: "2026-12-10", repeat: "daily", until: "2026-12-01" }), /cannot end before/);
  assert.equal(eventProblem({ title: "a", day: "2026-12-10", repeat: "daily", until: "2026-12-10" }), "");
  assert.equal(eventProblem({ title: "a", day: "2026-12-10", repeat: "", until: "2026-12-01" }), "");
});
test("the repeat line uses the server's own words and never invents one", () => {
  assert.equal(repeatLine("weekly", "", REPEATS), "Every week");
  assert.equal(repeatLine("weekly", "2026-12-30", REPEATS), "Every week, to 2026-12-30");
  assert.equal(repeatLine("", "", REPEATS), "");
  assert.equal(repeatLine("daily", "", undefined), "Repeats");
});
test("skipping says which way it goes, both ways", () => {
  assert.deepEqual(skipBody("2026-12-08", true), { day: "2026-12-08", skip: true });
  assert.deepEqual(skipBody("2026-12-08", false), { day: "2026-12-08", skip: false });
});

// ---- wave 3: reminders on your own events ----
import { remindProblem, remindChoices, remindHint, remindLine } from "./calendarz.js";

test("a reminder is sent as the key, blank when none", () => {
  const base = { title: "Gig", day: "2026-12-30", start: "19:00", end: "", note: "" };
  assert.equal(eventBody({ ...base, remind: "hour" }).remind, "hour");
  assert.equal(eventBody(base).remind, "");
});

test("the form's own checks match the server's: an hour before needs a start, the morning of cannot be after it began", () => {
  assert.match(remindProblem("hour", ""), /all-day event has no start time/);
  assert.match(remindProblem("hours3", ""), /all-day/);
  assert.equal(remindProblem("day", ""), "");
  assert.equal(remindProblem("morning", ""), "");
  assert.match(remindProblem("morning", "08:00"), /at or before 9:00/);
  assert.match(remindProblem("morning", "09:00"), /at or before 9:00/);
  assert.equal(remindProblem("morning", "09:01"), "");
  assert.equal(remindProblem("", ""), "");
  assert.match(eventProblem({ title: "x", day: "2026-12-30", start: "", remind: "hour" }), /all-day/);
});

test("the choices say which fit this start time, and none are invented", () => {
  const reminds = [{ key: "morning", label: "Morning" }, { key: "hour", label: "1 hour before" }];
  assert.deepEqual(remindChoices(reminds, "").map((r) => [r.key, r.ok]), [["morning", true], ["hour", false]]);
  assert.deepEqual(remindChoices(reminds, "08:00").map((r) => [r.key, r.ok]), [["morning", false], ["hour", true]]);
  assert.deepEqual(remindChoices(undefined, "08:00"), []);
  assert.equal(remindChoices(reminds, "")[1].short, "needs a start time");
  assert.equal(remindChoices(reminds, "08:00")[0].short, "needs a start after 9:00");
  assert.equal(remindChoices(reminds, "19:00")[0].short, "");
});

test("the count is the server's and never worded as a loss", () => {
  assert.equal(remindHint({ reminding: 2, remind_limit: 3 }), "2 of 3 events with a reminder");
  assert.match(remindHint({ reminding: 3, remind_limit: 3 }), /every one keeps firing/);
  assert.equal(remindHint({ reminding: 4, remind_limit: null }), "4 with a reminder");
  assert.equal(remindHint({}), "");
});

test("a row names its reminder from the server's labels, and a form reopens with it", () => {
  assert.equal(remindLine("hour", [{ key: "hour", label: "1 hour before" }]), "1 hour before");
  assert.equal(remindLine("", []), "");
  assert.equal(remindLine("zzz", []), "Reminder");
  assert.equal(formFrom({ event_id: 3, id: "mine:3", title: "Gig", start: "2026-12-30T19:00:00", remind: "day" }).remind, "day");
  assert.equal(formFrom({ event_id: 3, id: "mine:3", title: "Gig", start: "2026-12-30T19:00:00" }).remind, "");
});

import { placeLine } from "./calendarz.js";
test("a place is one tidy line in the body and on the row, and its absence says nothing", () => {
  assert.equal(eventBody({ title: "Gig", day: "2027-01-05", location: "  Club   Nine \n" }).location, "Club Nine");
  assert.equal(eventBody({ title: "Gig", day: "2027-01-05" }).location, "");
  assert.equal(formFrom({ id: 1, title: "Gig", start: "2027-01-05", all_day: true, location: "Loft" }).location, "Loft");
  assert.equal(formFrom({ id: 1, title: "Gig", start: "2027-01-05", all_day: true }).location, "");
  assert.equal(placeLine({ location: "Club Nine" }), "📍 Club Nine");
  assert.equal(placeLine({ location: "" }), "");
  assert.equal(placeLine(null), "");
});
