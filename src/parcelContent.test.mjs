import test from "node:test";
import assert from "node:assert/strict";
import { audienceChips, groupsFull, heldLine, insertAt, readerLine, refusedLine } from "./parcelContent.js";

test("a token goes where the cursor is, and replaces a selection", () => {
  assert.deepEqual(insertAt("Hello ", 6, 6, "{username}"), { text: "Hello {username}", caret: 16 });
  assert.deepEqual(insertAt("Hi XXXX there", 3, 7, "{username}"), { text: "Hi {username} there", caret: 13 });
});

test("a missing or wild selection appends and never throws or loses text", () => {
  assert.equal(insertAt("abc", undefined, undefined, "{sender}").text, "abc{sender}");
  assert.equal(insertAt("abc", 99, 120, "{x}").text, "abc{x}");
  assert.equal(insertAt("abc", -5, -1, "{x}").text, "{x}abc");
  assert.equal(insertAt(null, 0, 0, "{x}").text, "{x}");
  assert.equal(insertAt("abc", 2, 1, "{x}").text, "ab{x}c");
});

test("held and reachable are both said, and a shrunken group says by how much", () => {
  assert.equal(heldLine({ held: 0, reachable: 0 }), "Nobody in it yet");
  assert.equal(heldLine({ held: 3, reachable: 3 }), "3 in it · 3 reach you now");
  assert.equal(heldLine({ held: 1, reachable: 1 }), "1 in it · 1 reaches you now");
  assert.match(heldLine({ held: 7, reachable: 5 }), /2 stopped following or are blocked/);
  assert.equal(heldLine(null), "");
});

test("a refusal names who and why, and nothing when all went in", () => {
  assert.equal(refusedLine([]), "");
  assert.equal(refusedLine(undefined), "");
  assert.match(refusedLine(["a", "b"]), /@a, @b/);
  assert.match(refusedLine(["1", "2", "3", "4", "5", "6", "7"]), /and 2 more/);
});

test("groups follow the segments and are only the ones the server sent", () => {
  const chips = audienceChips([["followers", ["Followers", "Everyone."]]], [{ key: "group:4", name: "Core", held: 2, reachable: 2 }]);
  assert.deepEqual(chips.map((c) => [c.key, c.group]), [["followers", false], ["group:4", true]]);
  assert.match(chips[1].hint, /Core/);
  assert.deepEqual(audienceChips([], undefined), []);
});

test("the preview says who it was filled in for", () => {
  assert.match(readerLine({ username: "amy", example: false }), /@amy/);
  assert.match(readerLine({ username: "sam", example: true }), /example/);
  assert.equal(readerLine(null), "");
});

test("the plan's count: null is unlimited", () => {
  assert.equal(groupsFull([{}, {}, {}], 3), true);
  assert.equal(groupsFull([{}], 3), false);
  assert.equal(groupsFull([{}, {}, {}, {}], null), false);
});
