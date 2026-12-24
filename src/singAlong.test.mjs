import test from "node:test";
import assert from "node:assert/strict";
import { detect } from "./daw/autotune.js";
import { LEAD_IN, MIC_DELAY, TUNES, againstLast, drawnMidi, hardest, heardTheGuide, judgeRun, leanLine, melodyOf, melodyProblem, missLabel, noteAt, runLength, runOf, sumLine, sumUp, targetHz, trackInPieces, tuneNotes, tuningOffset } from "./singAlong.js";

/** Readings of somebody singing `run`, `cents` off (a number, or one per note; null is silence). */
const sing = (run, cents = 0, { octave = 0 } = {}) => {
  const out = [];
  for (let t = 0; t < runLength(run) + 0.3; t += 0.04) {
    const n = run.find((x) => t - MIC_DELAY >= x.at && t - MIC_DELAY < x.at + x.len);
    const c = n ? (Array.isArray(cents) ? cents[run.indexOf(n)] : cents) : null;
    out.push({ t, hz: c === null ? 0 : targetHz(n.midi + octave * 12, c) });
  }
  return out;
};
const run = runOf(tuneNotes("twinkle"));

test("every built-in tune reads, starts at 0, never overlaps and sits in a singable octave and a half", () => {
  for (const { id } of TUNES) {
    const n = tuneNotes(id);
    assert.ok(n.length > 20, id);
    assert.equal(n[0].at, 0);
    n.forEach((x, i) => { if (i) assert.ok(x.at >= n[i - 1].at + n[i - 1].len - 1e-9, `${id} ${i}`); });
    const m = n.map((x) => x.midi);
    assert.ok(Math.max(...m) - Math.min(...m) <= 18, id);
  }
  assert.deepEqual(tuneNotes("constructor"), []);
});

test("sung right it is all on; an octave down is right too", () => {
  for (const octave of [0, -1, 1]) {
    const s = sumUp(judgeRun(run, sing(run, 10, { octave })));
    assert.deepEqual([s.on, s.total, s.avgOff], [run.length, run.length, 10]);
  }
});

test("a semitone flat is a miss, said as flat; silence is not heard; both lean lines", () => {
  const flat = judgeRun(run, sing(run, -100));
  assert.equal(sumUp(flat).on, 0);
  assert.equal(missLabel(flat[0]), "C4: 100¢ flat");
  assert.match(leanLine(sumUp(flat)), /mostly flat \(42 of 42\)/);
  const quiet = judgeRun(run, sing(run, null));
  assert.equal(missLabel(quiet[0]), "C4: not heard");
  assert.match(leanLine(sumUp(quiet)), /no singing/);
  assert.equal(leanLine(sumUp(judgeRun(run, sing(run, 0)))), "");
});

test("stopping early judges only the notes that finished", () => {
  const until = run[4].at + 0.1;
  const r = judgeRun(run, sing(run, 0).filter((x) => x.t < until), { until });
  assert.equal(sumUp(r).total, 4);
  assert.match(sumLine(sumUp(judgeRun(run, [], { until: 0.1 }))), /Nothing was measured/);
});

test("a run: a part of it, moved, slowed; a note too short is drawn and not judged", () => {
  const notes = [{ midi: 60, at: 1, len: 1 }, { midi: 62, at: 2, len: 0.1 }, { midi: 64, at: 3, len: 1 }];
  const r = runOf(notes, { from: 1, to: 2, shift: -2, speed: 0.5 });
  assert.deepEqual(r.map((n) => [n.i, n.midi, n.at, n.len]), [[1, 60, 0, 0.2], [2, 62, 2, 2]]);
  assert.deepEqual(runOf(notes).map((n) => n.judged), [true, false, true]);
  assert.deepEqual(runOf([]), []);
  assert.equal(noteAt(r, 1).i, 2);
  assert.equal(noteAt(r, 9), null);
});

test("the hardest part is where the misses are, with a note either side; nothing missed is null", () => {
  const cents = run.map((_, i) => ([10, 11, 13, 30].includes(i) ? 200 : 0));
  assert.deepEqual(hardest(judgeRun(run, sing(run, cents))), { from: 9, to: 14, misses: 3 });
  assert.equal(hardest(judgeRun(run, sing(run, 0))), null);
  // Out of a part, the indexes are the whole tune's.
  const part = runOf(tuneNotes("twinkle"), { from: 9, to: 14 });
  assert.deepEqual(hardest(judgeRun(part, sing(part, [0, 0, 200, 0, 0, 0]))), { from: 10, to: 12, misses: 1 });
});

test("drawn beside the note in whatever octave it was sung", () => {
  assert.ok(Math.abs(drawnMidi(targetHz(48, 20), 60) - 60.2) < 0.011);
  assert.equal(drawnMidi(0, 60), null);
});

test("against last time only for the same whole tune", () => {
  assert.equal(againstLast({ on: 3, total: 10 }, { on: 5, total: 10 }), "2 more than last time (3).");
  assert.equal(againstLast({ on: 3, total: 9 }, { on: 5, total: 10 }), "");
  assert.equal(againstLast(null, { on: 5, total: 10 }), "");
});

const tone = (midis, offset, rate = 22050) => {
  const x = new Float32Array(Math.round(rate * midis.length * 0.6));
  let ph = 0;
  for (let i = 0; i < x.length; i++) {
    const k = Math.floor(i / (rate * 0.6)), into = i / rate - k * 0.6;
    ph += (2 * Math.PI * targetHz(midis[k], offset)) / rate;
    x[i] = into < 0.5 ? 0.4 * Math.sin(ph) + 0.1 * Math.sin(2 * ph) : 0;
  }
  return [[x], rate];
};

test("a file sung 45 cents sharp of a piano is still its own tune, not one that flickers between notes", () => {
  const m = melodyOf(detect(...tone([57, 59, 61, 57], 45)));
  assert.ok(Math.abs(m.offset - 45) <= 3, String(m.offset));
  assert.deepEqual(m.notes.map((n) => n.midi), [57, 59, 61, 57]);
  assert.ok(Math.abs(m.notes[1].at - 0.6) < 0.06);
  assert.equal(melodyProblem(m), "");
  assert.equal(tuningOffset([{ f: 0 }]), 0);
});

test("a file with no tune in it is refused with what it needs", () => {
  assert.match(melodyProblem(melodyOf(detect([new Float32Array(22050)], 22050))), /No clear pitch/);
  assert.match(melodyProblem(melodyOf(detect(...tone([60, 62], 0)))), /three steady notes/);
});

test("the lead-in leaves room for the starting note", () => assert.ok(LEAD_IN >= 2));

test("read in pieces, the pitch track is the one a single read makes, at both common rates", async () => {
  for (const rate of [22050, 48000]) {
    const [ch] = tone([57, 60, 64, 62, 59], 12, rate);
    const whole = detect(ch, rate), shares = [];
    const parts = await trackInPieces(ch, rate, { seconds: 0.7, tick: (x) => { shares.push(x); } });
    assert.equal(parts.length, whole.length);
    parts.forEach((p, i) => { assert.ok(Math.abs(p.t - whole[i].t) < 1e-6); assert.ok(Math.abs(p.f - whole[i].f) < 0.5, `${i}: ${p.f} ${whole[i].f}`); });
    assert.equal(shares.at(-1), 1);
    assert.equal(await trackInPieces(ch, rate, { seconds: 0.7, tick: () => false }), null);
  }
});

test("a run too exact to be a person, with a guide playing, is said to be the guide", () => {
  const exact = sumUp(judgeRun(run, sing(run, 1))), human = sumUp(judgeRun(run, sing(run, 14)));
  assert.ok(heardTheGuide(exact, true));
  assert.ok(!heardTheGuide(exact, false));
  assert.ok(!heardTheGuide(human, true));
});
