import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  MIN_SYLLABLES, TICK_HZ, againstLast, beatLeaked, breathLine, busyLine, chanceLine, cutLine, flowLine, gapsIn, judgeFlow, longestStretch, mixTake, pocketLine,
  syllablesIn, tickDelay, voiceLoudness,
} from "./rapFlow.js";
import { RAP_BEATS, WORDS, atRate, beatBars, fitBeat, freestyleWords, lyricLines, openingBpm, patternsFor } from "./rapBeats.js";
import { keysOf, lookup, parseDict } from "./rhymes.js";

const RATE = 22050;
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const bell = (rnd) => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());

/** A voice saying one syllable at each time: a buzz with vowel resonances, sometimes with a hiss of "s" in front of it. */
function voice(times, secs, { hiss = false, gain = () => 0.5 } = {}) {
  const x = new Float32Array(Math.round(secs * RATE)), rnd = dice(3);
  for (let i = 0; i < x.length; i++) x[i] = (rnd() - 0.5) * 0.002;
  times.forEach((t, k) => {
    const len = 0.11, g = gain(k);
    for (let i = 0; i < len * RATE; i++) {
      const s = i / RATE, env = Math.min(1, s / 0.012) * Math.min(1, (len - s) / 0.03), at = Math.round((t + s) * RATE);
      let v = 0;
      for (const [h, a] of [[1, 0.5], [4, 1], [5, 0.9], [9, 0.6], [10, 0.5]]) v += a * Math.sin(2 * Math.PI * 120 * h * s);
      if (at >= 0 && at < x.length) x[at] += 0.25 * g * env * v;
    }
    if (hiss) { let last = 0; for (let i = 0; i < 0.07 * RATE; i++) { const at = Math.round((t - 0.08) * RATE) + i, n = rnd() - 0.5; if (at >= 0 && at < x.length) x[at] += 0.3 * g * (n - last); last = n; } }
  });
  return x;
}
/** The times of a flow: `steps(bar)` gives beats inside a bar. */
const flow = (bpm, bars, steps, { late = 0, jitter = 0, seed = 7 } = {}) => {
  const rnd = dice(seed), b = 60 / bpm;
  return Array.from({ length: bars }, (_, i) => steps(i).map((p) => (i * 4 + p) * b + late + bell(rnd) * jitter)).flat();
};
const six = (...n) => n.map((x) => x / 4);
const verse = (i) => (i % 2 ? six(0, 1, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14) : six(0, 2, 3, 4, 5, 6, 8, 9, 10, 12, 13, 14));

test("syllables are found where they fall, and an s in front of one does not move it", () => {
  const at = [0.4, 0.62, 0.85, 1.3, 1.42, 1.9, 2.6];
  for (const hiss of [false, true]) {
    const got = syllablesIn(voice(at, 3.2, { hiss }), RATE);
    assert.equal(got.length, at.length, `hiss ${hiss}`);
    got.forEach((s, i) => assert.ok(Math.abs(s.t - at[i]) < 0.015, `${s.t} vs ${at[i]}`));
  }
  // A quiet word in a loud verse still counts; a room's hum, silence and a steady tone do not.
  assert.equal(syllablesIn(voice(at, 3.2, { gain: (k) => (k % 2 ? 0.12 : 0.6) }), RATE).length, at.length);
  assert.deepEqual(syllablesIn(new Float32Array(RATE * 2), RATE), []);
  assert.ok(syllablesIn(Float32Array.from({ length: RATE * 2 }, (_, i) => 0.4 * Math.sin((2 * Math.PI * 440 * i) / RATE)), RATE).length <= 1);
});

test("a flow in the pocket reads in the pocket, and how far behind the beat it sits is found", () => {
  const r = judgeFlow(flow(90, 8, verse, { late: 0.028, jitter: 0.012 }), { bpm: 90, bars: 8 });
  assert.equal(r.n, 96);
  assert.equal(r.cut, 4);
  assert.ok(r.steady && r.inPocket >= 90, `${r.inPocket}`);
  assert.ok(Math.abs(r.pocketMs - 28) <= 5, `${r.pocketMs}`);
  assert.equal(r.byChance, 38);                       // a third of them would land there with no aim at all, and the screen says so
  assert.equal(r.bars.length, 8);
  assert.ok(r.bars.every((b) => b.n === 12));
  const early = judgeFlow(flow(90, 8, verse, { late: -0.02 }), { bpm: 90, bars: 8 });
  assert.ok(Math.abs(early.pocketMs + 20) <= 2);
  assert.equal(early.bars[0].syllables.length, 12);   // a hair before "one" is still that bar's
});

test("no praise for talking over the beat: aimless speech is never called a steady pocket", () => {
  const rnd = dice(11);
  let claimed = 0;
  for (let k = 0; k < 200; k++) {
    const t = [];
    for (let at = 0.1; at < 21; at += 0.12 + rnd() * 0.2) t.push(at);
    if (judgeFlow(t, { bpm: 90, bars: 8 }).steady) claimed++;
  }
  assert.ok(claimed <= 1, `${claimed} of 200`);
  assert.match(flowLine({ steady: false, n: 80 }), /no steady pocket yet/);
  assert.equal(pocketLine({ steady: false }, true), "");
});

test("triplets, double time and a swung flow are read as what they are, and a bar may change", () => {
  const trip = (n) => Array.from({ length: n }, (_, k) => k / 3);
  assert.equal(judgeFlow(flow(140, 8, () => trip(12), { jitter: 0.008 }), { bpm: 140, bars: 8 }).cut, 3);
  const both = judgeFlow(flow(140, 8, (i) => (i < 4 ? six(0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14) : trip(11)), { jitter: 0.008 }), { bpm: 140, bars: 8 });
  assert.deepEqual(both.bars.map((b) => b.cut), [4, 4, 4, 4, 3, 3, 3, 3]);
  assert.ok(both.inPocket / both.n > 0.9);
  assert.equal(judgeFlow(flow(80, 8, () => Array.from({ length: 24 }, (_, k) => k / 8), { jitter: 0.006 }), { bpm: 80, bars: 8 }).cut, 8);
  const swung = judgeFlow(flow(90, 8, () => six(0, 1.3, 2, 3.3, 4, 6, 7.3, 8, 10, 11.3, 12, 14), { jitter: 0.008 }), { bpm: 90, bars: 8 });
  assert.equal(swung.cut, 4);
  assert.ok(Math.abs(swung.swingMs - 50) <= 8, `${swung.swingMs}`);
  assert.ok(swung.inPocket / swung.n > 0.9);
  assert.match(pocketLine(swung, true), /swing the in-between sixteenths about \d+ ms late/);
});

test("the busiest and the loosest bar are named, and too little said says nothing", () => {
  const rnd = dice(5), steps = (i) => (i === 2 ? Array.from({ length: 16 }, (_, k) => k / 4) : six(0, 2, 4, 6, 8, 10, 12, 14));
  const t = flow(90, 8, steps).map((x) => (x > 5 * (240 / 90) && x < 6 * (240 / 90) ? x + (rnd() - 0.5) * 0.16 : x));
  const r = judgeFlow(t, { bpm: 90, bars: 8 });
  assert.deepEqual(r.busiest, { bar: 2, n: 16, perSecond: 6 });
  assert.equal(busyLine(r), "Busiest bar: 3, 16 syllables, 6 a second.");
  assert.equal(r.loosest, 5);
  assert.equal(judgeFlow([0.1, 0.5, 1], { bpm: 90, bars: 4 }), null);
  assert.equal(judgeFlow(Array.from({ length: MIN_SYLLABLES }, (_, i) => 100 + i), { bpm: 90, bars: 4 }), null);   // all of it after the run
});

test("sentences say what was measured, and only what was", () => {
  const r = judgeFlow(flow(90, 8, verse, { late: 0.03, jitter: 0.01 }), { bpm: 90, bars: 8 });
  assert.match(flowLine(r), /^\d+ of 96 syllables in your pocket, on average \d+ ms from the middle of it\.$/);
  assert.match(chanceLine(r), /about 38 of 96/);
  assert.match(pocketLine(r, false), /ms behind the beat\. That goes by the delay this device reports/);
  assert.doesNotMatch(pocketLine(r, true), /reports/);
  assert.match(pocketLine({ steady: true, pocketMs: 23, swingMs: 0 }, true), /about 25 ms behind the beat/);
  assert.match(pocketLine({ steady: true, pocketMs: -18, swingMs: 0 }, true), /about 20 ms ahead of the beat/);
  assert.match(pocketLine({ steady: true, pocketMs: 11, swingMs: 0 }, true), /right on the beat/);
  assert.equal(cutLine(r), "");
  assert.equal(cutLine({ cut: 3 }), "You rapped in triplets.");
  assert.equal(againstLast(null, r), "");
  assert.match(againstLast({ n: 100, inPocket: 50 }, { steady: true, n: 100, inPocket: 60 }), /Up from 50% to 60%/);
  assert.match(againstLast({ n: 100, inPocket: 70 }, { steady: true, n: 100, inPocket: 60 }), /70% last time, 60% now/);
  assert.equal(againstLast({ n: 100, inPocket: 70 }, { steady: false, n: 100, inPocket: 60 }), "");
});

test("the longest stretch without a breath", () => {
  const b = 60 / 90, times = flow(90, 8, (i) => (i === 3 ? six(0, 2, 4, 6) : six(0, 2, 4, 6, 8, 10, 12, 14))).flatMap((t) => [t, t + b / 4]);
  const x = voice(times, 8 * 4 * b + 0.5), gaps = gapsIn(voiceLoudness(x, RATE)), s = longestStretch(gaps, 0, 32 * b);
  assert.ok(s.from > 3.4 * 4 * b && s.from < 4.1 * 4 * b, `${s.from}`);                 // it starts after the half-empty bar
  assert.ok(s.secs > 9.5 && s.secs < 11.5, `${s.secs}`);
  assert.match(breathLine(s, 90), /^Longest stretch with no gap to breathe: \d+\.\d s, bars 5 to 8\.$/);
  assert.equal(breathLine(null, 90), "");
  assert.equal(longestStretch([{ from: 0, to: 9 }], 0, 9), null);
});

function ticked(ticks, delay, secs, level = 0.3, noise = 0.004) {
  const x = new Float32Array(Math.round(secs * RATE)), rnd = dice(9);
  for (let i = 0; i < x.length; i++) x[i] = (rnd() - 0.5) * noise;
  for (const t of ticks) for (let i = 0; i < 0.012 * RATE; i++) { const at = Math.round((t + delay) * RATE) + i; if (at < x.length) x[at] += level * Math.sin((2 * Math.PI * TICK_HZ * i) / RATE) * (1 - i / (0.012 * RATE)); }
  return x;
}
test("the device's delay is measured from ticks it plays itself, and refused when they were not heard", () => {
  const ticks = [0.1, 0.65, 1.25, 1.8, 2.45, 3, 3.65, 4.2];
  for (const delay of [0.012, 0.087, 0.31]) {
    const got = tickDelay(ticked(ticks, delay, 5), RATE, ticks);
    assert.ok(got && Math.abs(got.delay - delay) < 0.004, `${delay}: ${got?.delay}`);
    assert.equal(got.heard, 8);
  }
  assert.equal(tickDelay(ticked([], 0, 5), RATE, ticks), null);
  assert.equal(tickDelay(voice([0.3, 0.9, 1.1, 2.2, 2.9, 3.4, 4.4], 5), RATE, ticks), null);     // somebody talking is not the ticks
});

test("a beat coming back through the microphone is caught in the count-in, and headphones that barely leak are not", () => {
  const count = [0, 0.6667, 1.3333, 2], said = flow(90, 4, verse).map((t) => t + 2.6667);
  const take = (level) => { const a = voice(said, 14), b = ticked(count, 0.05, 14, level, 0); return a.map((v, i) => v + b[i]); };
  for (const [level, leaked] of [[0.4, true], [0.004, false], [0, false]]) { const x = take(level); assert.equal(beatLeaked(x, RATE, count, voiceLoudness(x, RATE)), leaked, `level ${level}`); }
});

/** A drum loop: kick on one and three, snare on two and four, hats on the eighths. */
function drums(bpm, secs, start) {
  const x = new Float32Array(Math.round(secs * RATE)), rnd = dice(21), b = 60 / bpm;
  for (let k = 0; start + (k * b) / 2 < secs; k++) {
    const at = Math.round((start + (k * b) / 2) * RATE), beat = k / 2, kind = k % 2 ? "hat" : beat % 2 ? "snare" : "kick";
    for (let i = 0; i < 0.12 * RATE && at + i < x.length; i++) { const s = i / RATE, e = Math.exp(-s * (kind === "hat" ? 90 : 30)); x[at + i] += e * (kind === "kick" ? 0.8 * Math.sin(2 * Math.PI * 70 * s) : (rnd() - 0.5) * (kind === "snare" ? 0.9 : 0.25)); }
  }
  return x;
}
test("a member's own beat is lined up to the hundredth of a BPM, so the last bar is as true as the first", () => {
  for (const [bpm, start] of [[93.37, 0.31], [140, 0], [78.5, 1.12]]) {
    const got = fitBeat(drums(bpm, 60, start), RATE);
    assert.ok(got, `${bpm}`);
    const times = got.bpm / bpm;                       // half or double time is a fair reading of a beat, and the member can switch
    const real = [0.5, 1, 2].reduce((a, c) => (Math.abs(times - c) < Math.abs(times - a) ? c : a));
    assert.ok(Math.abs(got.bpm / real - bpm) < 0.03, `${bpm}: ${got.bpm}`);
    const period = 60 / bpm / real, off = (got.first - start) / period;
    assert.ok(Math.abs(off - Math.round(off)) * period < 0.006, `${bpm}: starts ${got.first}`);
  }
  assert.equal(fitBeat(new Float32Array(RATE * 20), RATE), null);
  assert.equal(fitBeat(Float32Array.from({ length: RATE * 20 }, (_, i) => 0.3 * Math.sin((2 * Math.PI * 220 * i) / RATE)), RATE), null);
});

test("bars are cut from a beat in whole bars, and a short one goes round", () => {
  const rate = 1000, x = Float32Array.from({ length: 5000 }, (_, i) => i), at = { bpm: 120, first: 0.5 };                 // a bar is 2 s: two whole ones in there
  const four = beatBars({ channels: [x], rate }, { ...at, bars: 4 });
  assert.equal(four.left.length, 8000);
  assert.deepEqual([four.left[0], four.left[2000], four.left[4000], four.left[7999]], [500, 2500, 500, 4499]);
  assert.equal(four.loops, 2);
  assert.equal(four.right, four.left);
  assert.equal(beatBars({ channels: [x], rate }, { ...at, shift: 1, bars: 1 }).left[0], 1000);
  assert.equal(beatBars({ channels: [x], rate }, { ...at, first: 4, bars: 1 }), null);
  assert.equal(atRate(Float32Array.from([0, 1, 2, 3]), 2, 4).length, 8);
  assert.equal(atRate(Float32Array.from([0, 1, 2, 3]), 2, 4)[3], 1.5);
});

test("every built-in beat is two real bars at a tempo in range, and opens in the member's comfortable range", () => {
  for (const b of RAP_BEATS) {
    assert.ok(b.bpm >= 60 && b.bpm <= 170);
    for (const bar of b.bars) for (const c of bar.channels) { assert.equal(c.steps.length, 16, `${b.key} ${c.voice}`); assert.ok(c.steps.some(Boolean)); }
  }
  assert.equal(patternsFor(RAP_BEATS[0], 5)[4], RAP_BEATS[0].bars[0]);
  const boom = RAP_BEATS[0], trap = RAP_BEATS[1];
  assert.equal(openingBpm(boom, null, null), 90);
  assert.equal(openingBpm(boom, 100, 120), 100);
  assert.equal(openingBpm(boom, 60, 80), 80);
  assert.equal(openingBpm(trap, 65, 85), 140);          // 140 half-time is what somebody at 70 raps over
  assert.equal(openingBpm(boom, 0, 0), 90);             // a profile nobody filled in changes nothing
});

test("lyrics are one line a bar, and headings are not lines", () => {
  assert.deepEqual(lyricLines("[Verse 1]\nMoney in the city\n\n  And I never lose  \nChorus:\n(Hook x2)\nHook line that is a real lyric"), ["Money in the city", "And I never lose", "Hook line that is a real lyric"]);
  assert.deepEqual(lyricLines(null), []);
});

test("freestyle words truly rhyme, never repeat before all are used, and land on the bars asked for", () => {
  const dict = parseDict(readFileSync(new URL("../public/rhymes/words.txt", import.meta.url), "utf8"));
  for (const family of WORDS) {
    const keys = family.map((w) => { const p = lookup(dict, w).phones; assert.ok(p, `${w} is not in the dictionary`); return keysOf(p).perfect; });
    assert.equal(new Set(keys).size, 1, family.join(" "));
  }
  assert.equal(new Set(WORDS.flat()).size, WORDS.flat().length);
  const w = freestyleWords(16, 2, dice(2));
  assert.deepEqual(w.map((x) => x.bar), [0, 2, 4, 6, 8, 10, 12, 14]);
  assert.equal(new Set(w.map((x) => x.word)).size, 8);
  assert.ok(w.every((x) => x.rhymes.length >= 3 && !x.rhymes.includes(x.word)));
});

test("the take is the voice over the beat, never clipped, and a quiet voice is brought up", () => {
  const n = 4000, tone = (a, hz) => Float32Array.from({ length: n }, (_, i) => a * Math.sin((2 * Math.PI * hz * i) / RATE));
  const m = mixTake(tone(0.03, 300), { left: tone(0.5, 90), right: tone(0.5, 90) });
  const top = m.left.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
  assert.ok(top > 0.85 && top <= 0.9);
  assert.equal(m.left.length, n);
  assert.ok(mixTake(new Float32Array(10), { left: new Float32Array(20), right: new Float32Array(20) }).left.every((v) => v === 0));
});
