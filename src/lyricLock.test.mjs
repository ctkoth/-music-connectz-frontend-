import test from "node:test";
import assert from "node:assert/strict";
import { lyricLines, stillThere, toggle, lockedBody, lockLine } from "./lyricLock.js";

const SONG = "Line one\n\n  Line  two \nLine one\nLine three";

test("lines are the non-empty ones, repeats are one lock", () => {
  assert.deepEqual(lyricLines(SONG).map((l) => l.line), ["Line one", "Line  two", "Line three"]);
});

test("a lock follows its words, not its position, and dies when the line is edited away", () => {
  const k = lyricLines(SONG)[1].key;
  assert.deepEqual(stillThere([k], "Line three\nline TWO"), [k]);
  assert.deepEqual(stillThere([k], "Line three"), []);
});

test("toggling and the request body", () => {
  const [a, b] = lyricLines(SONG);
  let locked = toggle([], a.key); locked = toggle(locked, b.key); locked = toggle(locked, a.key);
  assert.deepEqual(locked, [b.key]);
  assert.deepEqual(lockedBody(locked, SONG), ["Line  two"]);
  assert.deepEqual(lockedBody(undefined, SONG), []);
});

test("the sentence says what a lock does, and what a refusal costs", () => {
  assert.match(lockLine(0), /Nothing locked/);
  assert.match(lockLine(2, 60), /2 lines locked.*nothing is charged/);
});
