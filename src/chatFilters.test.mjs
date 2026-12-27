import test from "node:test";
import assert from "node:assert/strict";
import { filterChats } from "./chat.js";
const chats = [
  { user: "a", unread: 2, last_mine: false },
  { user: "b", unread: 0, last_mine: true },
  { user: "c", unread: 0, last_mine: false },
  { user: "d", unread: 0 },
];
test("unread is chats with unread, sent is chats whose last message is mine, all is everything", () => {
  assert.deepEqual(filterChats(chats, "unread").map((c) => c.user), ["a"]);
  assert.deepEqual(filterChats(chats, "outbox").map((c) => c.user), ["b"]);
  assert.ok(filterChats(chats, "inbox").every((c) => c.last_mine === false));
  assert.equal(filterChats(chats, "all").length, 4);
  assert.equal(filterChats(chats, undefined).length, 4);
});
