import test from "node:test";
import assert from "node:assert/strict";
import { byDue, checkText, dueBody, dueText, lineHint, matches, afterBody, hourBody, inProject, projectBody, projectCounts, projectHint, hourLabel, nextText, remindBody, remindHint, remindLabel, remindText, repeatBody, repeatHint, repeatLabel, searchAll, untilBody, untilText, whenBody, whenText } from "./lilithTasks.js";

const today = new Date(Date.UTC(2026, 11, 13));

test("a due date reads relative to today and late is the server's word", () => {
  assert.equal(dueText({}, today), null);
  assert.deepEqual(dueText({ due_day: "2026-12-13" }, today), { late: false, text: "Due today" });
  assert.equal(dueText({ due_day: "2026-12-14" }, today).text, "Due tomorrow");
  assert.equal(dueText({ due_day: "2026-12-17" }, today).text, "Due in 4 days");
  assert.equal(dueText({ due_day: "2027-02-01" }, today).text, "Due 2027-02-01");
  assert.deepEqual(dueText({ due_day: "2026-12-10", overdue: true }, today), { late: true, text: "Due 3 days ago" });
  // not marked late by the server means not late here, even for an old date (a finished task)
  assert.equal(dueText({ due_day: "2026-12-10", overdue: false }, today).late, false);
});

test("a checklist is a count, absent when empty", () => {
  assert.equal(checkText({ check_total: 0 }), null);
  assert.equal(checkText({ check_done: 2, check_total: 5 }), "2/5");
});

test("search wants every word and reads lines too", () => {
  const t = { title: "Mix album", note: "", checklist: [{ text: "Fix the snare" }] };
  assert.ok(matches(t, "mix snare"));
  assert.ok(!matches(t, "mix guitar"));
  assert.ok(matches(t, "   "));
});

test("search runs over every list but the trash and says where each hit is", () => {
  const b = { today: [{ id: 1, title: "alpha" }], trash: [{ id: 2, title: "alpha old" }], inbox: [{ id: 3, title: "Alpha" }] };
  const r = searchAll(b, ["today", "inbox", "trash"], "alpha");
  assert.deepEqual(r.map((t) => [t.id, t._in]), [[1, "today"], [3, "inbox"]]);
});

test("Upcoming is soonest first, undated last, ties stay put", () => {
  const rows = [{ id: 1 }, { id: 2, due_day: "2026-12-20" }, { id: 3, due_day: "2026-12-14" }, { id: 4, due_day: "2026-12-14" }];
  assert.deepEqual(byDue(rows).map((t) => t.id), [3, 4, 2, 1]);
});

test("the due body clears on blank and the hint says where the member stands", () => {
  assert.deepEqual(dueBody("  "), { due: "" });
  assert.deepEqual(dueBody("2026-12-31"), { due: "2026-12-31" });
  assert.equal(lineHint({ checklist: [1, 2] }, 12), "2 of 12 lines");
  assert.match(lineHint({ checklist: new Array(12).fill(1) }, 12), /stays/);
  assert.equal(lineHint({}, 0), "");
});

test("a task comes up on its When date, else its due day, and undated ones go last", () => {
  const rows = [{ id: 1, due_day: "2026-12-30" }, { id: 2, start: "2026-12-20", due_day: "2026-12-31" }, { id: 3 }, { id: 4, start: "2026-12-25" }];
  assert.deepEqual(byDue(rows).map((t) => t.id), [2, 4, 1, 3]);
});

test("whenText words a waiting date and a date that has come, from the server's flag", () => {
  const today = new Date(Date.UTC(2026, 11, 14));
  assert.equal(whenText({}), null);
  assert.equal(whenText({ start: "2026-12-15", waiting: true }, today).text, "Starts tomorrow");
  assert.equal(whenText({ start: "2026-12-18", waiting: true }, today).text, "Starts in 4 days");
  assert.equal(whenText({ start: "2027-02-01", waiting: true }, today).text, "Starts 2027-02-01");
  assert.deepEqual(whenText({ start: "2026-12-14", waiting: false }, today), { waiting: false, text: "Starts today" });
  assert.equal(whenText({ start: "2026-12-10", waiting: false }, today).text, "Started 2026-12-10");
});

test("when and repeat bodies send only what changed, blank clears", () => {
  assert.deepEqual(whenBody(" 2026-12-20 "), { start: "2026-12-20" });
  assert.deepEqual(whenBody(""), { start: "" });
  assert.deepEqual(repeatBody("weekly"), { repeat: "weekly" });
  assert.deepEqual(repeatBody(""), { repeat: "" });
});

test("the repeat label and count come from the server's own list and numbers", () => {
  const repeats = [{ key: "weekly", label: "Every week" }];
  assert.equal(repeatLabel({ repeat: "weekly" }, repeats), "Every week");
  assert.equal(repeatLabel({ repeat: "" }, repeats), null);
  assert.equal(repeatHint({ repeating: 1, repeat_limit: 3 }), "1 of 3 repeating tasks");
  assert.match(repeatHint({ repeating: 3, repeat_limit: 3 }), /every one keeps going/);
  assert.equal(repeatHint({ repeating: 0, repeat_limit: null }), "");
  assert.equal(nextText({ start: "2026-12-21" }), "Next one is in Upcoming for 2026-12-21.");
  assert.equal(nextText(null), "");
});

test("a reminder body sends the mode, and the hour only when there is a mode", () => {
  assert.deepEqual(remindBody("due", 9), { remind: "due", remind_hour: 9 });
  assert.deepEqual(remindBody("", 9), { remind: "" });
  assert.deepEqual(hourBody("7"), { remind_hour: 7 });
});

test("hours read as clock times and junk reads as nothing", () => {
  assert.equal(hourLabel(0), "12:00 am");
  assert.equal(hourLabel(9), "9:00 am");
  assert.equal(hourLabel(12), "12:00 pm");
  assert.equal(hourLabel(23), "11:00 pm");
  assert.equal(hourLabel(24), "");
  assert.equal(hourLabel("x"), "");
});

test("a reminder says when it goes, or why it is resting", () => {
  const reminds = [{ key: "before", label: "The day before it is due" }];
  assert.equal(remindText({}), null);
  assert.deepEqual(remindText({ remind: "due", remind_day: "2026-12-20", remind_hour: 9 }), { resting: false, text: "Reminds 2026-12-20, 9:00 am" });
  assert.match(remindText({ remind: "due", remind_day: null }).text, /needs a due date/);
  assert.match(remindText({ remind: "start", remind_day: null }).text, /needs a When date/);
  assert.equal(remindLabel({ remind: "before" }, reminds), "The day before it is due");
  assert.equal(remindLabel({ remind: "" }, reminds), null);
  assert.equal(remindHint({ reminding: 1, remind_limit: 3 }), "1 of 3 tasks with a reminder");
  assert.match(remindHint({ reminding: 3, remind_limit: 3 }), /every one keeps firing/);
  assert.equal(remindHint({ reminding: 0, remind_limit: null }), "");
});

test("a repeat's refinements send only their own field, and blank clears the end", () => {
  assert.deepEqual(afterBody(true), { repeat_after: true });
  assert.deepEqual(afterBody(0), { repeat_after: false });
  assert.deepEqual(untilBody(" 2027-01-31 "), { repeat_until: "2027-01-31" });
  assert.deepEqual(untilBody(""), { repeat_until: "" });
});

test("the end date reads plainly and warns when this tick is the last", () => {
  assert.equal(untilText({}), null);
  assert.equal(untilText({ repeat: "", repeat_until: "2027-01-31" }), null);
  assert.equal(untilText({ repeat: "weekly", repeat_until: "2027-01-31" }), "Repeats until 2027-01-31.");
  assert.match(untilText({ repeat: "weekly", repeat_until: "2027-01-31", repeat_last: true }), /last one/);
});

test("projects: a body, two counts and never a percentage, a hint from the server's numbers, a filter", () => {
  assert.deepEqual(projectBody("5"), { project: 5 });
  assert.deepEqual(projectBody(""), { project: null });
  assert.equal(projectCounts({ tasks_done: 3, tasks_total: 7 }), "3 of 7 done");
  assert.equal(projectCounts({ tasks_total: 0 }), "no tasks yet");
  assert.equal(projectHint({ open: 1, limit: 3 }), "1 of 3 open projects");
  assert.match(projectHint({ open: 3, limit: 3 }), /every one stays/);
  assert.equal(projectHint({ open: 0, limit: null }), "");
  const rows = [{ id: 1, project: 5 }, { id: 2, project: null }, { id: 3, project: 6 }];
  assert.equal(inProject(rows, "").length, 3);
  assert.deepEqual(inProject(rows, "5").map((t) => t.id), [1]);
  assert.deepEqual(inProject(rows, "none").map((t) => t.id), [2]);
});

import { timesBody as _tb, untilText as _ut } from "./lilithTasks.js";
test("a count is sent as typed and worded with its end", () => {
  assert.deepEqual(_tb(" 10 "), { repeat_times: "10" });
  assert.deepEqual(_tb(""), { repeat_times: "" });
  assert.equal(_ut({ repeat: "daily", repeat_times: 3 }), "Repeats 3 times in all, this one included.");
  assert.match(_ut({ repeat: "daily", repeat_times: 1, repeat_last: true }), /^Ticking it is the last one: this is the last time/);
  assert.equal(_ut({ repeat: "daily" }), null);
});

import { headingBody as _hb, headingHint as _hh, whereText as _wt } from "./lilithTasks.js";
test("headings: body, count line and where a task sits", () => {
  assert.deepEqual(_hb("4"), { heading: 4 });
  assert.deepEqual(_hb(""), { heading: null });
  assert.equal(_hh({ headings: [{}, {}], headings_max: 12 }), "2 of 12 headings in this project");
  assert.match(_hh({ headings: new Array(12).fill({}), headings_max: 12 }), /every one stays/);
  assert.equal(_hh({}), "");
  assert.equal(_wt({ project_name: "Album", heading_name: "Mixing" }), "Album › Mixing");
  assert.equal(_wt({ project_name: "Album" }), "Album");
  assert.equal(_wt({ heading_name: "Orphan" }), "");
});

import { areaBody as _ab, areaHint as _ah, projectLabel as _pl } from "./lilithTasks.js";
test("areas: body, hint and chip label", () => {
  assert.deepEqual(_ab("4"), { area: 4 });
  assert.deepEqual(_ab(""), { area: null });
  assert.equal(_ah({ areas: [{}], areas_limit: 3 }), "1 of 3 areas on your plan");
  assert.match(_ah({ areas: [{}, {}, {}], areas_limit: 3 }), /every one stays/);
  assert.equal(_ah({}), "");
  assert.equal(_pl({ name: "Album", area: 2 }, [{ id: 2, name: "Work" }]), "Work › Album");
  assert.equal(_pl({ name: "Album", area: null }, [{ id: 2, name: "Work" }]), "Album");
});

import { moveBody as _mb } from "./lilithTasks.js";
test("moveBody: up or down, never anything else", () => {
  assert.deepEqual(_mb("down"), { move: "down" });
  assert.deepEqual(_mb("up"), { move: "up" });
  assert.deepEqual(_mb("sideways"), { move: "up" });
});

import { byPosition as _bp, taskMoveBody as _tm } from "./lilithTasks.js";
test("byPosition is stable and honours the member's order", () => {
  const out = _bp([{ id: 1, position: 0 }, { id: 2, position: 0 }, { id: 3, position: 1 }, { id: 4, position: 0 }]);
  assert.deepEqual(out.map((t) => t.id), [1, 2, 4, 3]);
  assert.deepEqual(_tm("down"), { move: "down" });
  assert.deepEqual(_tm("junk"), { move: "up" });
});

import { areaChipText as _ac, inProject as _ip } from "./lilithTasks.js";
test("an area filter and chip read the server's effective area", () => {
  const rows = [{ id: 1, area: 5, area_name: "Work", area_direct: true }, { id: 2, area: 5, area_name: "Work", area_direct: false }, { id: 3, area: null }];
  assert.deepEqual(_ip(rows, "area:5").map((t) => t.id), [1, 2]);
  assert.equal(_ac(rows[0]), "🗂 Work");
  assert.equal(_ac(rows[1]), "");   // through a project: the project chip already says it
  assert.equal(_ac(rows[2]), "");
});

import { eveningLast, firstEvening, eveningBody, eveningText } from "./lilithTasks.js";

test("evening tasks sit after the rest of today and each group keeps its order", () => {
  const rows = [{ id: 1, evening: true }, { id: 2 }, { id: 3, evening: true }, { id: 4 }];
  assert.deepEqual(eveningLast(rows).map((t) => t.id), [2, 4, 1, 3]);
  assert.equal(firstEvening(eveningLast(rows)), 2);
  assert.equal(firstEvening([{ id: 1 }]), -1);
  assert.equal(firstEvening([{ id: 1, evening: true, done_at: "x" }]), -1, "a finished task starts no group");
});

test("the evening request and its words", () => {
  assert.deepEqual(eveningBody(true), { evening: true });
  assert.deepEqual(eveningBody(0), { evening: false });
  assert.match(eveningText({ bucket: "anytime" }), /Move it to Today/);
  assert.match(eveningText({ bucket: "today", evening: true }), /This evening/);
});

import { snoozeBody, snoozeText } from "./lilithTasks.js";
test("snooze: the body names the length, and off is its own word", () => {
  assert.deepEqual(snoozeBody("hour"), { for: "hour" });
  assert.deepEqual(snoozeBody("off"), { for: "off" });
  assert.deepEqual(snoozeBody(undefined), { for: "" });
});
test("snooze: nothing is offered until the reminder has gone off, then the choices, then the time it ends", () => {
  assert.equal(snoozeText(null), null);
  assert.equal(snoozeText({ remind: "" , can_snooze: true }), null);
  assert.equal(snoozeText({ remind: "due", can_snooze: false }), null);
  assert.deepEqual(snoozeText({ remind: "due", can_snooze: true }), { snoozed: false, text: "This reminder has gone off. Put it off:" });
  const now = new Date("2026-12-20T10:00:00");
  const same = snoozeText({ remind: "due", can_snooze: true, snoozed_until: "2026-12-20T15:30:00" }, now);
  assert.equal(same.snoozed, true);
  assert.match(same.text, /^Snoozed until .*3:30/);
  const later = snoozeText({ remind: "due", snoozed_until: "2026-12-21T09:00:00" }, now);
  assert.match(later.text, /^Snoozed until \w{3}/);
  assert.equal(snoozeText({ remind: "due", snoozed_until: "junk" }, now), null);
});
