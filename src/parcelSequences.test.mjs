import test from "node:test";
import assert from "node:assert/strict";
import {
  EMPTY_SEQUENCE, addStep, dayLabel, formFrom, missing, removeStep, sentPerStep, sequenceBody, setStep, statsLine, toggleChannel,
} from "./parcelSequences.js";

const ok = () => ({ name: "Welcome", channels: ["message"], steps: [{ day: 0, subject: "Hi", body: "x" }, { day: 3, subject: "Back", body: "" }] });

test("days read as words", () => {
  assert.equal(dayLabel(0), "right away");
  assert.equal(dayLabel(1), "1 day after they follow");
  assert.equal(dayLabel(3), "3 days after they follow");
});

test("a new step goes after the last and never past the range or the count", () => {
  assert.equal(addStep([{ day: 0 }], 3, 60)[1].day, 3);
  assert.equal(addStep([{ day: 59 }], 3, 60)[1].day, 60);
  const full = [{ day: 0 }, { day: 1 }, { day: 2 }];
  assert.equal(addStep(full, 3, 60), full);
});

test("the last step cannot be removed, and editing one leaves the others", () => {
  assert.equal(removeStep([{ day: 0 }], 0).length, 1);
  assert.equal(removeStep([{ day: 0 }, { day: 3 }], 0)[0].day, 3);
  const s = setStep(ok().steps, 1, { day: 5 });
  assert.deepEqual(s.map((x) => x.day), [0, 5]);
});

test("what is missing is named before Save", () => {
  assert.equal(missing(ok()), "");
  assert.equal(missing({ ...ok(), name: " " }), "Give the sequence a name.");
  assert.equal(missing({ ...ok(), channels: [] }), "Pick DM, email or both.");
  assert.equal(missing({ ...ok(), steps: [{ day: 0, subject: "", body: "" }] }), "Step 1 needs a subject.");
  assert.equal(missing({ ...ok(), steps: [{ day: 3, subject: "a" }, { day: 3, subject: "b" }] }), "Step 2 has to come later than step 1.");
  assert.equal(missing({ ...ok(), steps: [{ day: 61, subject: "a" }] }), "Step 1: days must be 0 to 60.");
  assert.equal(missing(EMPTY_SEQUENCE), "Give the sequence a name.");
});

test("what is sent is trimmed and numeric, and a saved one round-trips into the form", () => {
  const b = sequenceBody({ name: "  W ", channels: ["message", "email"], steps: [{ day: "3", subject: " Hi ", body: " x " }] });
  assert.deepEqual(b, { name: "W", channels: ["message", "email"], steps: [{ day: 3, subject: "Hi", body: "x" }] });
  const f = formFrom({ name: "W", channels: ["message"], steps: [{ day: 0, subject: "a", body: "b" }], id: 9 });
  assert.deepEqual(Object.keys(f), ["name", "channels", "steps"]);
});

test("channels toggle", () => {
  assert.deepEqual(toggleChannel(["message"], "email"), ["message", "email"]);
  assert.deepEqual(toggleChannel(["message", "email"], "message"), ["email"]);
});

test("the counts line only says what the server counted", () => {
  assert.match(statsLine({ enrolled: 0 }), /Nobody has followed you since it went on/);
  assert.equal(statsLine({ enrolled: 5, active: 2, done: 2, stopped_total: 1 }), "5 people on it · 2 still waiting · 2 finished · 1 stopped");
  assert.equal(statsLine({ enrolled: 1, active: 0, done: 0, stopped_total: 0 }), "1 person on it");
});

test("a step nobody got reads 0", () => {
  const r = sentPerStep([{ subject: "a" }, { subject: "b" }], { sent: { 0: 4 } });
  assert.deepEqual(r.map((x) => x.sent), [4, 0]);
});
