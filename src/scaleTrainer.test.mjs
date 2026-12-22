import test from "node:test";
import assert from "node:assert/strict";
import { buildRun, foldedCents, judgeNote, summarise, summaryLine, missWord, HOLD_MS, expanderRun, expanderResult, expanderLine, againstBest, midiOf, nameOfMidi, freqOfMidi, EXPAND_MAX } from "./scaleTrainer.js";

const feed = (hz, from, ms, step = 25) => Array.from({ length: Math.floor(ms / step) + 1 }, (_, i) => ({ t: from + i * step, hz }));
test("a major run goes up one octave and ends on the root again", () => {
  const r = buildRun("C", "major", 3);
  assert.deepEqual(r.map((n) => n.name), ["C", "D", "E", "F", "G", "A", "B", "C"]);
  assert.deepEqual(r.map((n) => n.octave), [3, 3, 3, 3, 3, 3, 3, 4]);
  assert.ok(Math.abs(r[0].freq - 130.81) < 0.01 && Math.abs(r[7].freq - 261.63) < 0.01);
});
test("a scale that crosses into the next octave names it", () => {
  const r = buildRun("A", "major", 3);                      // A B C# D E F# G# A
  assert.deepEqual(r.map((n) => n.octave), [3, 3, 4, 4, 4, 4, 4, 4]);
  assert.equal(buildRun("H", "major").length, 0);
  assert.equal(buildRun("C", "nope").length, 0);
});
test("an octave away is on the note, and a quarter-tone either side is the edge", () => {
  assert.equal(foldedCents(220, 440), 0);
  assert.equal(foldedCents(880, 440), 0);
  assert.equal(foldedCents(440 * 2 ** (30 / 1200), 440), 30);
  assert.equal(foldedCents(440 * 2 ** (-30 / 1200), 440), -30);
  assert.equal(foldedCents(0, 440), null);
});
test("a held note is a hit, with the median cents of the hold", () => {
  const j = judgeNote(feed(440 * 2 ** (10 / 1200), 0, 800), 440);
  assert.equal(j.hit, true);
  assert.equal(j.cents, 10);
});
test("too short, wandering, or silent is a miss that says why", () => {
  assert.equal(judgeNote(feed(440, 0, HOLD_MS - 200), 440).hit, false);
  const sharp = judgeNote(feed(440 * 2 ** (120 / 1200), 0, 1000), 440);
  assert.equal(sharp.hit, false);
  assert.equal(missWord(sharp), "120¢ sharp");
  assert.equal(missWord(judgeNote(feed(440 * 2 ** (-90 / 1200), 0, 1000), 440)), "90¢ flat");
  assert.equal(missWord(judgeNote([], 440)), "not heard");
  assert.equal(missWord(judgeNote(feed(440, 0, 300), 440)), "heard, but not held long enough");
});
test("a gap in the singing ends a hold, so two short bursts are not one hold", () => {
  const two = [...feed(440, 0, 300), ...feed(440, 700, 300)];
  assert.equal(judgeNote(two, 440).hit, false);
});
test("one stray reading inside a hold breaks it only if it is off the note", () => {
  const rs = feed(440, 0, 1000); rs[8] = { t: rs[8].t, hz: 440 * 2 ** (300 / 1200) };
  const j = judgeNote(rs, 440);
  assert.equal(j.hit, true);                                // the better half is still a long enough hold
});
test("the summary counts notes and averages only the ones held, and never rates anybody", () => {
  const s = summarise([{ hit: true, cents: 10 }, { hit: true, cents: -20 }, { hit: false, cents: null }]);
  assert.deepEqual(s, { hit: 2, total: 3, avgOff: 15, missed: [2] });
  assert.equal(summaryLine(s), "2 of 3 notes held, on average 15¢ from the note.");
  assert.equal(summaryLine(summarise([{ hit: false, cents: null }])), "0 of 1 notes held.");
  assert.equal(summaryLine(summarise([])), "");
});

test("midi names round-trip and A4 is 440", () => {
  assert.equal(midiOf("A", 4), 69); assert.equal(nameOfMidi(69), "A4"); assert.equal(nameOfMidi(60), "C4");
  assert.ok(Math.abs(freqOfMidi(69) - 440) < 1e-9); assert.equal(midiOf("H", 4), null);
});
test("the expander runs a semitone at a time, up or down, and never past an octave", () => {
  const up = expanderRun("G", 3, "up", 4);
  assert.deepEqual(up.map((n) => n.name), ["G3", "G#3", "A3", "A#3", "B3"]);
  assert.deepEqual(expanderRun("C", 4, "down", 3).map((n) => n.name), ["C4", "B3", "A#3", "A3"]);
  assert.equal(expanderRun("C", 3, "up", 99).length, EXPAND_MAX + 1);
  assert.deepEqual(expanderRun("C", 9, "up"), []);
});
test("in the range drill an octave away is a different note", () => {
  assert.equal(foldedCents(220, 440, false), -1200);
  assert.equal(judgeNote(feed(220, 0, 1000), 440, false).hit, false);
  assert.equal(judgeNote(feed(220, 0, 1000), 440, true).hit, true);
});
test("the result is how far the unbroken run of held notes got, and says so in words", () => {
  const notes = expanderRun("G", 3, "up", 6);
  const hit = { hit: true, cents: 5 }, miss = { hit: false, cents: null };
  const r = expanderResult(notes, [hit, hit, hit, miss], "up");
  assert.deepEqual([r.hits, r.reached, r.semitones], [3, "A3", 2]);
  assert.equal(expanderLine(r, "G3"), "You held 2 semitones above G3, as far as A3.");
  assert.equal(expanderLine(expanderResult(notes, [hit, miss], "up"), "G3"), "You held G3 but not the next note up. That is the edge for today.");
  assert.match(expanderLine(expanderResult(notes, [miss], "up"), "G3"), /nothing was measured/);
  assert.equal(expanderLine(expanderResult(expanderRun("C", 4, "down", 2), [hit, hit], "down"), "C4"), "You held 1 semitone below C4, as far as B3.");
});
test("against your best: further, level or short, in the right direction, and silent with no history", () => {
  const up = expanderResult(expanderRun("G", 3, "up", 6), [{ hit: true }, { hit: true }, { hit: true }], "up");       // reached A3 = 57
  assert.equal(againstBest(55, up), "New best: 2 semitones further than before.");
  assert.equal(againstBest(57, up), "Matches your best.");
  assert.match(againstBest(60, up), /3 semitones short of your best/);
  const down = expanderResult(expanderRun("C", 4, "down", 6), [{ hit: true }, { hit: true }], "down");                 // reached B3 = 59
  assert.equal(againstBest(61, down), "New best: 2 semitones further than before.");
  assert.equal(againstBest(null, up), null);
});
