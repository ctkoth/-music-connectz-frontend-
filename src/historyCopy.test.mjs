import test from "node:test";
import assert from "node:assert/strict";
import { historyDetail } from "./historyCopy.js";

test("consistency says what the number counts: days with a coached take, out of the last fourteen", () => {
  assert.equal(historyDetail("consistency", { score: 4, days: 6, of: 14 }),
    "You had a coached take on 6 of the last 14 days. A take on every one of them is a 10.");
});

test("with too few takes, consistency says what is missing, as the server said it", () => {
  assert.equal(historyDetail("consistency", { score: null, days: 0, of: 14, why: "0 of 3 takes so far." }), "0 of 3 takes so far.");
});

test("voice health says which level it is, then the server's reason", () => {
  assert.equal(historyDetail("voice_health", { score: 10, level: "clear", why: "Nothing in the last few days reads as strain." }),
    "Clear: Nothing in the last few days reads as strain.");
  assert.equal(historyDetail("voice_health", { score: 3, level: "strain", why: "Heavy days." }), "Strain: Heavy days.");
});

test("voice health with no reading says only what the server said", () => {
  assert.equal(historyDetail("voice_health", { score: null, level: "unmeasured", why: "Not enough takes yet." }), "Not enough takes yet.");
});

test("goal match names the range in words and counts the takes that read as it", () => {
  const labels = { baritone: "Baritone" };
  assert.equal(historyDetail("goal_match", { score: 6, goal: "baritone", matched: 3, of: 5 }, labels),
    "3 of 5 takes read as Baritone, the range you are working toward.");
});

test("goal match with no goal set shows the server's reason and no invented count", () => {
  assert.equal(historyDetail("goal_match", { score: null, goal: "", why: "No goal range set yet." }), "No goal range set yet.");
});

test("a finding with nothing to say gives nothing rather than a guess", () => {
  assert.equal(historyDetail("unknown", {}), "");
  assert.equal(historyDetail("consistency", undefined), "");
});
