import test from "node:test";
import assert from "node:assert/strict";
import { breakdown, findDuplicates, kindOf, pool, sessionPaths, unchanged } from "./cleanFilter.js";

const F = (path, size = 10, used = 0) => ({ path, size, used });
const paths = (l) => l.map((f) => f.path);

test("kinds come from the ending, whatever its case; no ending is everything else", () => {
  assert.equal(kindOf("a/Beat.WAV"), "audio");
  assert.equal(kindOf("a/movie.mp4.crdownload"), "leftover");
  assert.equal(kindOf("a/Thumbs.db"), "leftover");
  assert.equal(kindOf("song.als"), "session");
  assert.equal(kindOf("a.wav/README"), "other");
  assert.equal(kindOf(".wav"), "other");
  assert.equal(kindOf("x.constructor"), "other");
});

test("the breakdown adds up, biggest first, loose files under their own row", () => {
  const b = breakdown([F("v/a.mp4", 50), F("v/b.mp4", 20), F("m/c.wav", 60), F("d.pdf", 5)]);
  assert.equal(b.total, 135);
  assert.deepEqual(b.kinds.map((k) => [k.key, k.n, k.bytes]), [["video", 2, 70], ["audio", 1, 60], ["document", 1, 5]]);
  assert.deepEqual(b.folders.map((k) => [k.key, k.bytes]), [["v", 70], ["m", 60], ["", 5]]);
});

test("a session keeps its folder and everything below it, and nothing beside it", () => {
  const files = [F("Beats/One/One.als"), F("Beats/One/Samples/Recorded/take.wav"), F("Beats/One/notes.txt"), F("Beats/Two/loop.wav"), F("Beats/Onesie/x.wav")];
  assert.deepEqual([...sessionPaths(files)], ["Beats/One/One.als", "Beats/One/Samples/Recorded/take.wav", "Beats/One/notes.txt"]);
});

test("a Mac session folder is kept whole, session file or not", () => {
  const s = sessionPaths([F("Music/Hook.logicx/Media/Audio Files/v1.aif"), F("Music/v1.aif")]);
  assert.deepEqual([...s], ["Music/Hook.logicx/Media/Audio Files/v1.aif"]);
});

test("a session loose in the chosen folder keeps its neighbours and its sound folders, not the whole scan", () => {
  const s = sessionPaths([F("song.ptx"), F("mix.wav"), F("Audio Files/kick.wav"), F("Holiday/beach.mp4")]);
  assert.deepEqual([...s], ["song.ptx", "mix.wav", "Audio Files/kick.wav"]);
});

test("the pool: kind, age, kept folders and sessions each take files out", () => {
  const now = 1000 * 86400000, old = now - 400 * 86400000;
  const files = [F("a/x.mp4", 1, old), F("a/y.mp4", 1, now), F("b/z.mp4", 1, old), F("a/s.wav", 1, old), F("loose.mp4", 1, old)];
  assert.equal(pool(files, { now }).length, 5);
  assert.deepEqual(paths(pool(files, { kinds: ["video"], days: 365, keep: ["b"], now })), ["a/x.mp4", "loose.mp4"]);
  assert.deepEqual(paths(pool(files, { keep: [""], safe: new Set(["a/x.mp4"]), now })), ["a/y.mp4", "b/z.mp4", "a/s.wav"]);
});

const blobs = (map) => async (f) => { if (map[f.path] === undefined) throw new Error("gone"); return new Blob([map[f.path]]); };

test("duplicates: same bytes only, even when the difference is in the last piece", async () => {
  const map = { a: "aaaabbbbcccc", b: "aaaabbbbcccc", c: "aaaabbbbcccX", d: "short", e: "aaaabbbbcccX", empty1: "", empty2: "" };
  const files = Object.entries(map).map(([p, v]) => F(p, v.length));
  const g = await findDuplicates(files, blobs(map), { chunk: 4 });
  assert.deepEqual(g.map((x) => x.files).sort(), [["a", "b"], ["c", "e"]]);
});

test("duplicates: a file that can't be read or changed size is never a copy; stopping gives null", async () => {
  const files = [F("a", 3), F("b", 3), F("gone", 3)];
  assert.deepEqual(await findDuplicates(files, blobs({ a: "xyz", b: "xyz!" })), []);
  assert.equal(await findDuplicates(files, blobs({ a: "xyz", b: "xyz" }), { stopped: () => true }), null);
  const opened = [];
  await findDuplicates([F("a", 3), F("b", 4)], async (f) => { opened.push(f.path); return new Blob(["xyz"]); });
  assert.deepEqual(opened, []);                         // different sizes are never opened
});

test("a file that moved on since the review is not the file that was reviewed", () => {
  assert.ok(unchanged(F("a", 5, 9), { size: 5, lastModified: 9 }));
  assert.ok(!unchanged(F("a", 5, 9), { size: 5, lastModified: 10 }));
  assert.ok(!unchanged(F("a", 5, 9), null));
});
