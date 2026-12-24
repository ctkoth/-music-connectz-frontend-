import test from "node:test";
import assert from "node:assert/strict";
import { importBody, summaryLines, importButton, doneLine } from "./calendarImport.js";

test("a preview body cannot add, and only dry:false does", () => {
  assert.equal(importBody("x", { dry: true }).dry, true);
  assert.equal(importBody("x", { dry: false }).dry, false);
  assert.equal(importBody("x", {}).dry, true);
  assert.equal(importBody(null, { dry: false }).text, "");
});

test("the first line says how many will be added out of how many were read", () => {
  const l = summaryLines({ read: 12, will_add: 9 });
  assert.equal(l[0].tone, "ok");
  assert.match(l[0].text, /9 events will be added, out of 12 events/);
  assert.match(summaryLines({ read: 1, will_add: 1 })[0].text, /1 event will be added, out of 1 event /);
});

test("zero counts say nothing", () => {
  assert.equal(summaryLines({ read: 3, will_add: 3, already_here: 0, no_room: 0, trimmed: 0 }).length, 1);
  assert.deepEqual(summaryLines(null), []);
});

test("what the calendar cannot hold is said as a warning with the reason", () => {
  const l = summaryLines({ read: 5, will_add: 5, repeats_dropped: 2, repeats_dropped_why: [{ why: "a repeat every few days, weeks, months or years", count: 2 }], trimmed: 1 });
  const rep = l.find((x) => /repeats/.test(x.text));
  assert.equal(rep.tone, "warn");
  assert.match(rep.text, /single event on their first day: a repeat every few/);
  assert.match(l.find((x) => /past midnight/.test(x.text)).text, /1 event lasts more than a day or runs past midnight/);
});

test("room, own file and already-here are each worded, and reminders are said not to come", () => {
  const l = summaryLines({ read: 9, will_add: 2, no_room: 3, room: 2, limit: 500, already_here: 1, own_export: 2, alarms_not_carried: 4 });
  const all = l.map((x) => x.text).join(" | ");
  assert.match(all, /3 events do not fit.*500.*room for 2/);
  assert.match(all, /1 event is already on your calendar/);
  assert.match(all, /2 events came from this calendar's own file/);
  assert.match(all, /4 events have reminders; reminders are not brought in/);
});

test("the button is disabled with nothing new, and names the number otherwise", () => {
  assert.deepEqual(importButton({ will_add: 0 }), { label: "Nothing new to import", disabled: true });
  assert.deepEqual(importButton({ will_add: 1 }), { label: "Import 1 event · free", disabled: false });
  assert.match(importButton({ will_add: 7 }).label, /Import 7 events/);
  assert.equal(importButton(null).disabled, true);
});

test("the done line says the events are private, or that nothing was added", () => {
  assert.match(doneLine({ added: 3 }), /Imported 3 events.*private to you/);
  assert.equal(doneLine({ added: 0 }), "Nothing new was added.");
});

test("a repeat moved between zones says what that costs", () => {
  const l = summaryLines({ read: 2, will_add: 2, zoned_repeats: 2 });
  const z = l.find((x) => /time zone/.test(x.text));
  assert.equal(z.tone, "warn");
  assert.match(z.text, /2 repeating events were moved to your time zone.*an hour off/);
  assert.equal(summaryLines({ read: 1, will_add: 1, zoned_repeats: 0 }).length, 1);
});
