import { test } from "node:test";
import assert from "node:assert/strict";
import { chatKey, doubleTap, enterDefault, firstNew, keepDraft, newSince, passOn, pending, reacted, sendsNow, typingLine, typingSay, waitFor } from "./chatLive.js";
import { joinMessages } from "./chat.js";

test("quick while talking, slower when quiet, and never from a hidden page", () => {
  assert.equal(waitFor({ hidden: true, quietFor: 0, open: true }), null);
  const w = [0, 61e3, 301e3].map((quietFor) => waitFor({ quietFor, open: true }));
  assert.ok(w[0] <= 1500 && w[0] < w[1] && w[1] < w[2]);
  assert.ok(waitFor({ quietFor: 0, open: false }) > w[0]);
  assert.ok(waitFor({ quietFor: 0, open: true, failed: 3 }) > 5000);
  assert.ok(waitFor({ quietFor: 1e9, open: true, failed: 99 }) <= 60000);
});
test("typing is said now and then, and its end once", () => {
  assert.equal(typingSay({ now: 10000, lastKey: 9900, lastSaid: 0, text: "h" }), true);
  assert.equal(typingSay({ now: 11000, lastKey: 10900, lastSaid: 10000, text: "he" }), undefined);
  assert.equal(typingSay({ now: 20000, lastKey: 10900, lastSaid: 10000, text: "he" }), false);
  assert.equal(typingSay({ now: 20000, lastKey: 19900, lastSaid: 19000, text: "" }), false);
  assert.equal(typingSay({ now: 20000, lastKey: 0, lastSaid: 0, text: "" }), undefined);
  assert.equal(typingLine(["ann"], true), "@ann is typing…");
  assert.equal(typingLine([], false), "");
});
test("a message on its way is last, and the real ones keep their order", () => {
  const p = pending("hey", { files: [{ title: "hook.wav" }], about: "post:1", aboutTitle: "Night drive" });
  assert.deepEqual(p.going, ["Night drive", "hook.wav"]);
  assert.deepEqual(joinMessages([p, { id: 3 }], [{ id: 4 }]).map((m) => m.id), [3, 4, p.id]);
  assert.notEqual(pending("a").id, pending("a").id);
});
test("a reaction is added, moved and taken off", () => {
  const a = reacted({ counts: { fire: 1 }, mine: "" }, "fire");
  assert.deepEqual(a, { counts: { fire: 2 }, mine: "fire" });
  assert.deepEqual(reacted(a, "love"), { counts: { fire: 1, love: 1 }, mine: "love" });
  assert.deepEqual(reacted({ counts: { love: 1 }, mine: "love" }, "love"), { counts: {}, mine: "" });
});
test("a double tap is quick and on the same message", () => {
  assert.equal(doubleTap({ id: 1, at: 1000 }, 1, 1200), true);
  assert.equal(doubleTap({ id: 1, at: 1000 }, 2, 1200), false);
  assert.equal(doubleTap({ id: 1, at: 1000 }, 1, 1500), false);
  assert.equal(doubleTap(null, 1, 1), false);
});
test("Enter sends on a computer and not on a phone, until somebody chooses", () => {
  assert.deepEqual([enterDefault(null, false), enterDefault(null, true), enterDefault("0", false), enterDefault("1", true)], [true, false, false, true]);
  const k = (more) => ({ key: "Enter", nativeEvent: {}, ...more });
  assert.equal(sendsNow(k(), false), false);
  assert.equal(sendsNow(k(), true), true);
  assert.equal(sendsNow(k({ shiftKey: true }), true), false);
  assert.ok(sendsNow(k({ ctrlKey: true }), false) && sendsNow(k({ metaKey: true }), false));
  assert.equal(sendsNow(k({ nativeEvent: { isComposing: true } }), true), false);
  assert.equal(sendsNow({ key: "a" }, true), false);
});
test("a draft is kept per chat, and an empty one is forgotten", () => {
  assert.deepEqual([chatKey({ chat: 3 }), chatKey({ user: "ann" }), chatKey(null)], ["c3", "uann", ""]);
  const a = keepDraft({ uann: "hi" }, "c3", "later");
  assert.deepEqual(a, { c3: "later", uann: "hi" });
  assert.deepEqual(keepDraft(a, "c3", "  "), { uann: "hi" });
  assert.equal(Object.keys(Array.from({ length: 50 }).reduce((d, _, i) => keepDraft(d, `u${i}`, "x"), {})).length, 30);
});
test("where the new ones start, and how many came since", () => {
  const m = [{ id: 1 }, { id: 2, mine: true }, { id: 3 }, { id: 4 }];
  assert.deepEqual([firstNew(m, 2), firstNew(m, 0), firstNew(m, 99), firstNew([], 2)], [3, 0, 1, 0]);
  assert.equal(firstNew([{ id: 1, read: true }, { id: 2, read: false }, { id: 3, read: false }], 0), 2);
  assert.equal(newSince(m, 1), 2);
});
test("passing a message on takes the card and the words", () => {
  assert.deepEqual(passOn({ body: "look", about: { item: "post:1", title: "Night" } }), { title: "Night", about: "post:1", description: "look" });
  assert.deepEqual(passOn({ body: "look", about: { gone: true } }), { description: "look" });
});
