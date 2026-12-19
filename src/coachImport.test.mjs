import assert from "node:assert/strict";
import test from "node:test";
import { handoffOf, importRows } from "./coachImport.js";

const door = (o) => ({ app: "singz", action: "coach", available: true, carry: { post_id: 7, title: "T" }, coach_kind: "audio", ...o });
const posts = [
  { id: 1, title: "Blocked one", destinations: [door({ available: false, needs: ["a take under 10MB"] })] },
  { id: 2, title: "SoundCloud one", destinations: [door({ action: "open", own_copy: true })] },
  { id: 3, title: "Good Drill", genre: "drill", destinations: [door({})] },
  { id: 4, title: "Other coach only", destinations: [door({ app: "rapz" })] },
];

test("ready rows come first, then soundcloud, then blocked; other coaches' posts are absent", () => {
  const rows = importRows(posts, "singz");
  assert.deepEqual(rows.map((r) => r.post.id), [3, 2, 1]);
  assert.deepEqual(rows.map((r) => r.state), ["ready", "soundcloud", "blocked"]);
});

test("a blocked row carries the server's reason, and soundcloud says why it is not a file", () => {
  const rows = importRows(posts, "singz");
  assert.equal(rows[2].why, "a take under 10MB");
  assert.match(rows[1].why, /player, not a file/);
});

test("search matches title or genre", () => {
  assert.deepEqual(importRows(posts, "singz", "drill").map((r) => r.post.id), [3]);
});

test("the handoff is what PostZ hands over, carrying the post id", () => {
  const h = handoffOf(door({ take_bytes: 5, max_bytes: 9 }));
  assert.equal(h.kind, "post");
  assert.equal(h.post_id, 7);
  assert.equal(h.take_bytes, 5);
  assert.equal(h.radar, false);
});

test("no posts or junk gives no rows", () => {
  assert.deepEqual(importRows(null, "singz"), []);
  assert.deepEqual(importRows([{ id: 1 }], "singz"), []);
});
