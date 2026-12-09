import test from "node:test";
import assert from "node:assert/strict";
import { dayLabel, listTime, findChats } from "./chat.js";

const now = new Date(2026, 11, 9, 15, 0).getTime();

test("days read the way a chat list says them", () => {
  assert.equal(dayLabel(new Date(2026, 11, 9, 1), now), "Today");
  assert.equal(dayLabel(new Date(2026, 11, 8, 23), now), "Yesterday");
  assert.equal(dayLabel(new Date(2026, 11, 5), now), "Saturday");
  assert.equal(dayLabel(new Date(2025, 0, 2), now), "Jan 2, 2025");
  assert.equal(listTime(new Date(2026, 11, 9, 14, 5), now), "2:05 PM");
});

test("search looks at the name and the last message", () => {
  const chats = [{ user: "ann", last: "the beat" }, { user: "bo", last: "hi" }];
  assert.deepEqual(findChats(chats, "@AN").map((c) => c.user), ["ann"]);
  assert.deepEqual(findChats(chats, "beat").map((c) => c.user), ["ann"]);
  assert.equal(findChats(chats, " ").length, 2);
});
