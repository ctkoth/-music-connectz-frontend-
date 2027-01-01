import test from "node:test";
import assert from "node:assert/strict";
import { byDay, centsOf, eachCents, extraHours, lengthText, lessonQuery, nameOf, nextPart, sorted, startAt, stateLine, untilText, waitingOnMe, watchText, weekBody, weekProblem, weekRows, whenText } from "./lessons.js";

const usd = (c) => `$${(c / 100).toFixed(2)}`;

test("lengths read the way people say them", () => {
  assert.deepEqual([30, 60, 90].map(lengthText), ["30 min", "1 h", "1 h 30 min"]);
  assert.deepEqual([0, 42, 61, 3900].map(watchText), ["", "42 s", "1 min", "1 h 5 min"]);
});
test("open times fall on the reader's own days", () => {
  const t = ["2027-01-10T03:30:00+00:00", "2027-01-10T15:00:00+00:00"];
  assert.deepEqual(byDay(t, "America/New_York").map((d) => [d.key, d.times.map((x) => x.label)]), [["2027-01-09", ["10:30 PM"]], ["2027-01-10", ["10:00 AM"]]]);
  assert.equal(byDay(t, "UTC").length, 1);
  assert.equal(whenText(t[1], "UTC"), "Sun, Jan 10, 3:00 PM");
});
test("how long until it starts", () => {
  const at = (m) => new Date(m * 60000).toISOString();
  assert.equal(untilText(at(30), at(90), 0), "in 30 min");
  assert.equal(untilText(at(120), at(180), 0), "in 2 hours");
  assert.equal(untilText(at(60 * 72), at(60 * 73), 0), "in 3 days");
  assert.equal(untilText(at(0), at(60), 5 * 60000), "on now");
  assert.equal(untilText(at(0), at(60), 61 * 60000), "ended");
});
test("a week goes to the form and back, and a second stretch of a day isn't lost", () => {
  const kept = [{ d: 1, from: "09:00", to: "11:00" }, { d: 1, from: "18:00", to: "20:00" }, { d: 5, from: "10:00", to: "12:00" }];
  const rows = weekRows(kept), extra = extraHours(kept);
  assert.equal(weekBody(rows, extra).length, 3);
  rows[1].on = false;
  assert.deepEqual(weekBody(rows, extra), [kept[2]]);
  assert.equal(weekProblem(rows, 60), "");
  assert.match(weekProblem(rows, 121), /Saturday is too short/);
});
test("each side is told what is true for them", () => {
  const b = { status: "accepted", money: "held", held_cents: 4000, you_get_cents: 3600, with: "ann", over: false, problem: "" };
  assert.match(stateLine({ ...b, teacher: true }, usd), /\$36\.00 is held for you/);
  assert.match(stateLine({ ...b, teacher: false, you_get_cents: null }, usd), /Your \$40\.00 is held/);
  assert.match(stateLine({ ...b, status: "cancelled", money: "refunded", teacher: false, you_get_cents: null }, usd), /back in your wallet/);
  assert.match(stateLine({ ...b, status: "cancelled", money: "paid", teacher: false, you_get_cents: null }, usd), /teacher was paid/);
});
test("what waits on you comes first", () => {
  const r = (id, status, can = [], day = 1, over = false) => ({ id, status, can, over, starts_at: `2027-01-0${day}T00:00:00Z` });
  const rows = [r(1, "completed"), r(2, "requested", ["cancel"]), r(3, "accepted", [], 5), r(4, "requested", ["accept"]), r(5, "accepted", [], 2)];
  assert.deepEqual(sorted(rows).map((b) => b.id), [4, 5, 3, 2, 1]);
  assert.equal(waitingOnMe(rows), 1);
});
test("a lesson opens where they stopped, and goes on to the next part they may open", () => {
  const p = [{ id: 1, url: "a", done: true }, { id: 2, url: null }, { id: 3, url: "c" }];
  assert.equal(startAt(p, null).id, 3);
  assert.equal(startAt(p, 1).id, 1);
  assert.equal(nextPart(p, 1).id, 3);
  assert.equal(nextPart(p, 3), null);
  assert.equal(startAt([{ id: 2, url: null }]), null);
});
test("prices, names and the address", () => {
  assert.deepEqual(["12.5", "$40", "", "x", "1.234"].map(centsOf), [1250, 4000, null, null, null]);
  assert.equal(eachCents("40", "per_hour", 90), 6000);
  assert.equal(eachCents("40", "per_lesson", 90), 4000);
  assert.equal(nameOf("01_Barre-chords.mp4"), "01 Barre chords");
  assert.equal(lessonQuery({ q: " riffs ", skill: "", remote: true, sort: "" }), "?q=riffs&remote=1");
});
