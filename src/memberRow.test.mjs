import test from "node:test";
import assert from "node:assert/strict";
import { activity, followCost, followLabel } from "./memberRow.js";
test("labels follow the relationship", () => {
  assert.equal(followLabel({ label: "none" }), "Follow");
  assert.equal(followLabel({ label: "fan", follows_me: true }), "Follow back");
  assert.equal(followLabel({ label: "following", is_following: true }), "Following");
  assert.equal(followLabel({ label: "friends", is_following: true }), "🤝 Friends");
});
test("a follow is free back or while free ones are left, and costs only after", () => {
  const rel = { is_following: false, follows_me: false };
  assert.equal(followCost(rel, { left: 2, cost: 5 }), 0);
  assert.equal(followCost(rel, { left: 0, cost: 5 }), 5);
  assert.equal(followCost({ ...rel, follows_me: true }, { left: 0, cost: 5 }), 0);
  assert.equal(followCost(rel, null), 0);
});
test("activity is a bucket with a tone, or nothing", () => {
  assert.equal(activity(""), null);
  assert.match(activity("Active today").dot, /emerald/);
  assert.equal(activity("Active a while ago").text, "Active a while ago");
});
