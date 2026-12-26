import test from "node:test";
import assert from "node:assert/strict";
import { cleanLyrics, lineAt, nextSung, readLines, tapIn, withText } from "./lyricsReader.js";

const T = "[Verse 1]\nI walk the bridge\nall night\n\nChorus:\nall night";

test("section names and gaps are shown but never timed", () => {
  assert.deepEqual(readLines(T).map((l) => l.sung), [false, true, true, false, false, true]);
  assert.deepEqual([-1, 1, 2, 5].map((i) => nextSung(readLines(T), i)), [1, 2, 5, -1]);
});

test("taps give each line its moment, and tapping again from the middle drops what came after", () => {
  let t = tapIn([], 1, 2); t = tapIn(t, 2, 4.5); t = tapIn(t, 5, 9);
  assert.deepEqual(t, [null, 2, 4.5, null, null, 9]);
  assert.deepEqual([0, 2, 4.4, 4.5, 8, 30].map((s) => lineAt(t, s)), [-1, 1, 1, 2, 2, 5]);
  assert.deepEqual(tapIn(t, 2, 5), [null, 2, 5]);
  assert.equal(lineAt([], 5), -1); assert.equal(lineAt(undefined, 5), -1);
});

test("an edited note keeps the times of the lines that are still there, in order", () => {
  const kept = { wid: "n1", name: "Bridge", text: T, times: [null, 2, 4.5, null, null, 9] };
  assert.deepEqual(withText(kept, "[Verse 1]\nI walk the bridge\na new line\nall night\nall night").times, [null, 2, null, 4.5, 9]);
  assert.equal(withText(kept, "something else").times, undefined);
});

test("what comes back from storage is made safe", () => {
  assert.equal(cleanLyrics(null), null); assert.equal(cleanLyrics({ text: "  " }), null); assert.equal(cleanLyrics({ text: 5 }), null);
  assert.deepEqual(cleanLyrics({ text: "a\nb", times: [1.239, "x", 4], junk: 1 }), { wid: "", name: "", text: "a\nb", times: [1.24, null] });
});
