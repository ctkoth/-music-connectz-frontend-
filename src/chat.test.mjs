import test from "node:test";
import assert from "node:assert/strict";
import { chatFrom, chatPath, chatRows, dayLabel, draftFrom, findChats, joinMessages, kindOfFile, listTime, sameChat, textBits } from "./chat.js";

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

test("groups and people are one list, newest first", () => {
  const rows = chatRows({ conversations: [{ user: "ann", last: "", at: "2026-12-01" }], chats: [{ id: 4, name: "Band", last: "", at: "2026-12-02" }] });
  assert.deepEqual(rows.map((r) => r.chat || r.user), [4, "ann"]);
  assert.equal(findChats(rows, "band").length, 1);
  assert.ok(sameChat({ chat: 4 }, rows[0]) && !sameChat({ user: "ann" }, rows[0]) && !sameChat(null, rows[0]));
  assert.equal(chatPath({ user: "a b" }), "/api/economy/messages/?with=a%20b");
  assert.equal(chatPath({ chat: 4 }), "/api/economy/messages/chats/4/");
});

test("an address opens a chat and nothing else does", () => {
  assert.deepEqual(chatFrom("?chat=12"), { chat: 12 });
  assert.deepEqual(chatFrom("?with=ann"), { user: "ann" });
  for (const s of ["", "?chat=x", "?with=a/b"]) assert.equal(chatFrom(s), null);
});

test("reading back and new messages keep every message once, in order", () => {
  const m = (id, body) => ({ id, body });
  assert.deepEqual(joinMessages([m(3, "old"), m(4, "x")], [m(1, "a"), m(4, "edited"), m(9, "new")]).map((x) => x.id + x.body), ["1a", "3old", "4edited", "9new"]);
});

test("what another app sent becomes a draft", () => {
  assert.equal(draftFrom({ people: ["ann"] }), null);
  assert.equal(draftFrom({ title: "Song", description: "listen" }).body, "Song\n\nlisten");
  const d = draftFrom({ title: "Song", about: "post:4" });
  assert.deepEqual([d.body, d.about, d.aboutTitle], ["", "post:4", "Song"]);
});

test("addresses can be pressed, without the full stop", () => {
  assert.deepEqual(textBits("see https://a.co/x?b=1#c. ok"), [{ text: "see " }, { url: "https://a.co/x?b=1#c" }, { text: ". ok" }]);
  assert.deepEqual(textBits("javascript:alert(1)"), [{ text: "javascript:alert(1)" }]);
  assert.equal(kindOfFile({ type: "image/svg+xml" }), "file");
});
