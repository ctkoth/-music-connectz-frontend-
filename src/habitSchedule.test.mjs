import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hourLabel, toggleDay, addTime, removeTime, describeSchedule, scheduleBody, timesLeft, MAX_TIMES,
} from "./habitSchedule.js";

test("hours read as the clock does", () => {
  assert.equal(hourLabel(0), "12am");
  assert.equal(hourLabel(7), "7am");
  assert.equal(hourLabel(12), "12pm");
  assert.equal(hourLabel(15), "3pm");
  assert.equal(hourLabel(23), "11pm");
  assert.equal(hourLabel(24), "");
  assert.equal(hourLabel("x"), "");
});

test("ticking every day is the same as no days", () => {
  let days = [];
  for (let d = 0; d < 7; d++) days = toggleDay(days, d);
  assert.deepEqual(days, []);
  assert.deepEqual(toggleDay([], 2), [2]);
  assert.deepEqual(toggleDay([4, 0], 2), [0, 2, 4]);
  assert.deepEqual(toggleDay([0, 2], 2), [0]);
});

test("times are added once, sorted, and capped", () => {
  assert.deepEqual(addTime([15, 7], 23), [7, 15, 23]);
  assert.deepEqual(addTime([7], 7), [7]);
  assert.deepEqual(addTime([7], 99), [7]);
  let t = [];
  for (let h = 0; h < 12; h++) t = addTime(t, h);
  assert.equal(t.length, MAX_TIMES);
  assert.equal(timesLeft(t), 0);
  assert.deepEqual(removeTime([7, 15, 23], 15), [7, 23]);
});

test("the description states the days and times it will use", () => {
  assert.equal(describeSchedule([], [7, 15, 23]), "Every day at 7am, 3pm and 11pm");
  assert.equal(describeSchedule([0, 2, 4], [7]), "Mon, Wed and Fri at 7am");
  assert.equal(describeSchedule([1], [9, 18]), "Tue at 9am and 6pm");
  assert.equal(describeSchedule([], []), "No reminder set");
});

test("the request body carries the lists as they are", () => {
  assert.deepEqual(scheduleBody([0, 2], [7, 15]), { weekdays: [0, 2], reminder_times: [7, 15] });
  assert.deepEqual(scheduleBody(undefined, undefined), { weekdays: [], reminder_times: [] });
});
