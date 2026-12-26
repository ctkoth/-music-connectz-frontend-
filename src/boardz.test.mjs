import test from "node:test";
import assert from "node:assert/strict";
import { canPost, draftFrom, groupBoards, newThreadBody, nextVote, pollBody, pollLeft, replyCount, spotFrom, threadCount, withQuotes } from "./boardz.js";

test("boards split into community and services, and an unknown group is community", () => {
  const g = groupBoards([{ key: "a" }, { key: "b", group: "services" }, { key: "c", group: "community" }]);
  assert.deepEqual(g.community.map((b) => b.key), ["a", "c"]);
  assert.deepEqual(g.services.map((b) => b.key), ["b"]);
});

test("counts read as words", () => {
  assert.equal(threadCount(1), "1 thread");
  assert.equal(threadCount(0), "0 threads");
  assert.equal(replyCount(1), "1 reply");
  assert.equal(replyCount(3), "3 replies");
});

test("a thread needs a title and something under it, which needn't be words", () => {
  assert.equal(canPost("ab", { body: "hi" }), false);
  assert.equal(canPost("Need a drummer", { body: "  " }), false);
  assert.equal(canPost("Need a drummer", { body: "Soul, 90 bpm" }), true);
  assert.equal(canPost("Listen to this", { about: "post:4" }), true);
  assert.equal(canPost("Which one now", { poll: { options: ["a", ""] } }), false);
  assert.equal(canPost("Which one now", { poll: { options: ["a", "b"] } }), true);
});

test("a poll with the same answer twice isn't one", () => {
  assert.equal(pollBody({ options: ["Yes", "yes"] }), null);
  assert.deepEqual(pollBody({ options: [" Yes ", "No", ""], days: 3 }), { options: ["Yes", "No"], days: 3 });
  assert.deepEqual(newThreadBody(" Hey you ", { body: " x " }), { title: "Hey you", body: "x" });
});

test("a thing with its own page arrives as its card; a file arrives as a file", () => {
  assert.deepEqual(draftFrom({ title: "Night", text: "words", item: "post:3", link: "https://x/p/3", audio_url: "/a.mp3" }),
    { title: "Night", body: "words", files: [], about: "post:3", aboutTitle: "Night" });
  assert.deepEqual(draftFrom({ title: "Night", audio_url: "/a.mp3", link: "https://x" }),
    { title: "Night", body: "https://x", files: [{ type: "audio", url: "/a.mp3", title: "Night" }], about: "", aboutTitle: "" });
});

test("an answer shows what it answers, deleted or not", () => {
  const r = withQuotes([{ id: 1, user: "ann", body: "First" }, { id: 2, user: "", body: "", deleted: true }, { id: 3, reply_to: 1 }, { id: 4, reply_to: 2 }, { id: 5, reply_to: 99 }]);
  assert.equal(r[0].quote, null);
  assert.deepEqual(r[2].quote, { id: 1, user: "ann", text: "First" });
  assert.equal(r[3].quote.text, "This reply was deleted.");
  assert.equal(r[4].quote, null);
});

test("votes, addresses and time left", () => {
  assert.deepEqual([nextVote(0, 1), nextVote(1, 1), nextVote(1, -1)], [1, 0, -1]);
  assert.deepEqual(spotFrom("?t=12&r=34"), { thread: 12, reply: 34 });
  assert.equal(spotFrom("?t=abc"), null);
  const now = Date.parse("2026-12-26T12:00:00Z");
  assert.equal(pollLeft("2026-12-26T13:00:00Z", now), "Closes in 1 hour");
  assert.equal(pollLeft("2026-12-31T12:00:00Z", now), "Closes in 5 days");
  assert.equal(pollLeft("2026-12-01T12:00:00Z", now), "Closed");
});

test("a notice about an answer opens that reply", async () => {
  const { notifTarget } = await import("./notifTarget.js");
  assert.deepEqual(notifTarget({ item_id: "board:12:34" }), { label: "Open the reply", tab: "boardz", hand: { thread: 12, reply: 34 } });
  assert.equal(notifTarget({ item_id: "board:12:12" }).label, "Open the thread");
});
