import test from "node:test";
import assert from "node:assert/strict";
import {
  CUE_TEXT_MAX, LAST_LINE, MAX_CUES, addCueAt, captionAt, cleanCaptions, cueProblem, cuesFromTaps, cuesOf, cuesPastEnd, importLine, placeCues, readCaptionFile,
  readTime, removeCue, setCaptions, shiftCaptions, showTime, tap, tapLines, toSrt, toVtt, updateCue, wrapText,
} from "./captions.js";
import { newProject } from "./project.js";

const bare = (cues) => cues.map(({ start, end, text }) => ({ start, end, text }));
const withCues = (...rows) => setCaptions(newProject(), { cues: rows.map(([start, end, text]) => ({ start, end, text })) });

test("an SRT file reads: BOM, Windows lines, tags, two-line captions", () => {
  const r = readCaptionFile("\uFEFF1\r\n00:00:01,000 --> 00:00:02,500\r\n<i>Hello</i> {\\an8}there\r\nsecond line\r\n\r\n2\r\n01:00:00,000 --> 01:00:01,000\r\nLate\r\n");
  assert.deepEqual(bare(r.cues), [{ start: 1, end: 2.5, text: "Hello there\nsecond line" }, { start: 3600, end: 3601, text: "Late" }]);
  assert.deepEqual([r.bad, r.cut, r.dropped], [0, 0, 0]);
});

test("a VTT file reads: header, notes, styles, short times, settings, voices, entities", () => {
  const r = readCaptionFile("WEBVTT - title\n\nSTYLE\n::cue { color: red }\n\nNOTE a comment\n\nintro\n00:01.000 --> 00:02.000 align:start line:0\n<v Sam>Rock &amp; roll <00:01.500>&lt;3\n");
  assert.deepEqual(bare(r.cues), [{ start: 1, end: 2, text: "Rock & roll <3" }]);
});

test("blocks with no blank line between them stay two captions, and a number that is the words is kept", () => {
  const r = readCaptionFile("1\n00:00:01,000 --> 00:00:02,000\none\n2\n00:00:02,000 --> 00:00:03,000\n1999\n");
  assert.deepEqual(r.cues.map((q) => q.text), ["one", "1999"]);
});

test("what could not be read is counted and said", () => {
  const long = "x".repeat(CUE_TEXT_MAX + 5);
  const r = readCaptionFile(`1\nsoon --> later\nlost\n\n2\n00:00:05,000 --> 00:00:04,000\nbackwards\n\n3\n00:00:06,000 --> 00:00:07,000\n${long}\n\n4\n00:00:08,000 --> 00:00:09,000\n\n`);
  assert.deepEqual([r.cues.length, r.bad, r.cut], [1, 2, 1]);
  assert.match(importLine(r), /1 caption in\. 2 blocks left out/);
  assert.equal(readCaptionFile("just some words").cues.length, 0);
});

test("past the bound the rest is counted, earliest kept", () => {
  const text = Array.from({ length: MAX_CUES + 3 }, (_, i) => `${i}\n${showTime(i)} --> ${showTime(i + 0.5)}\nline ${i}\n`).join("\n");
  const r = readCaptionFile(text);
  assert.equal(r.cues.length, MAX_CUES);
  assert.equal(r.dropped, 3);
});

test("out and back in is the same captions, both formats", () => {
  const cues = cuesOf(withCues([0.04, 1.999, "a < b & c > d"], [3599.5, 3601.25, "two\nlines"]));
  assert.deepEqual(bare(readCaptionFile(toVtt(cues)).cues), bare(cues));
  const safe = cuesOf(withCues([0.04, 1.999, "a & b"], [3599.5, 3601.25, "two\nlines"]));
  assert.deepEqual(bare(readCaptionFile(toSrt(safe)).cues), bare(safe));
  assert.match(toSrt(safe), /^1\r\n00:00:00,040 --> 00:00:01,999\r\n/);
  assert.match(toVtt(cues), /^WEBVTT\n\n00:00:00\.040 --> /);
});

test("the caption on screen: end is exclusive, a later start wins, off shows nothing", () => {
  const p = withCues([1, 5, "long"], [2, 3, "over it"]);
  assert.equal(captionAt(p, 0.5), null);
  assert.equal(captionAt(p, 1).text, "long");
  assert.equal(captionAt(p, 2.5).text, "over it");
  assert.equal(captionAt(p, 3).text, "long");
  assert.equal(captionAt(p, 5), null);
  assert.equal(captionAt(setCaptions(p, { on: false }), 2), null);
  assert.equal(captionAt(newProject(), 1), null);
});

test("a project with no captions carries no key, and junk looks become the default", () => {
  assert.ok(!("captions" in newProject()));
  const p = withCues([0, 1, "a"]);
  assert.ok(!("captions" in removeCue(p, cuesOf(p)[0].id)));
  const c = cleanCaptions({ size: "constructor", at: "x", look: 1, color: "red;", cues: [{ start: 0, end: 1, text: "a" }] });
  assert.deepEqual([c.size, c.at, c.look, c.color, c.on], ["medium", "bottom", "shadow", "#ffffff", true]);
});

test("adding stops at the next caption; a bad edit changes nothing and says why", () => {
  const p = withCues([3, 4, "next"]);
  const r = addCueAt(p, 2);
  const mine = cuesOf(r.project).find((q) => q.id === r.id);
  assert.deepEqual([mine.start, mine.end], [2, 3]);
  assert.equal(updateCue(r.project, r.id, { end: 1 }), r.project);
  assert.match(cueProblem({ start: 2, end: 1, text: "x" }), /end after/);
  assert.match(cueProblem({ start: NaN, end: 1, text: "x" }), /1:02\.5/);
  assert.match(cueProblem({ start: 0, end: 1, text: "  " }), /words/);
  assert.equal(cuesOf(updateCue(r.project, r.id, { start: 9, end: 10 })).at(-1).id, r.id);   // back in time order
});

test("moving them all keeps the spacing and stops at the start", () => {
  const p = withCues([1, 2, "a"], [4, 5, "b"]);
  assert.deepEqual(cuesOf(shiftCaptions(p, 1.5)).map((q) => [q.start, q.end]), [[2.5, 3.5], [5.5, 6.5]]);
  assert.deepEqual(cuesOf(shiftCaptions(p, -9)).map((q) => [q.start, q.end]), [[0, 1], [3, 4]]);
  assert.equal(shiftCaptions(p, NaN), p);
  assert.equal(cuesPastEnd(p, 4), 1);
});

test("times as people write them", () => {
  assert.equal(readTime("1:02.5"), 62.5);
  assert.equal(readTime("7"), 7);
  assert.equal(readTime("00:01:02,500"), 62.5);
  for (const bad of ["", "abc", "1:2:3:4", "-3", "1:"]) assert.ok(Number.isNaN(readTime(bad)), bad);
  assert.equal(showTime(62.5), "1:02.50");
  assert.equal(showTime(59.999), "1:00.00");
});

test("tap along: a line lasts until the next tap, a clear leaves a gap, headers are not lines", () => {
  const lines = tapLines("[Verse 1]\nfirst\n\n second \nthird");
  assert.deepEqual(lines, ["first", "second", "third"]);
  let t = tap([], 1);
  t = tap(t, 1);                 // a double press is one tap
  t = tap(t, 3, true);
  t = tap(t, 3.5, true);         // nothing on screen to clear
  t = tap(t, 5);
  assert.deepEqual(bare(cuesFromTaps(lines, t)), [{ start: 1, end: 3, text: "first" }, { start: 5, end: 5 + LAST_LINE, text: "second" }]);
  assert.deepEqual(tap([], 2, true), []);
});

test("tapped lines replace only the stretch they cover", () => {
  const p = placeCues(withCues([0, 1, "before"], [2, 3, "gone"], [20, 21, "after"]), [{ id: "n", start: 1, end: 4, text: "new" }]);
  assert.deepEqual(cuesOf(p).map((q) => q.text), ["before", "new", "after"]);
});

test("wrapping: words first, then characters when there are no spaces", () => {
  const m = (s) => [...s].length;
  assert.deepEqual(wrapText("one two three", m, 7), ["one two", "three"]);
  assert.deepEqual(wrapText("愛してるよ", m, 2), ["愛し", "てる", "よ"]);
  assert.deepEqual(wrapText("a\nb", m, 9), ["a", "b"]);
});
