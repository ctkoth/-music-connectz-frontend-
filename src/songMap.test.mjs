import test from "node:test";
import assert from "node:assert/strict";
import { beatGrid } from "./beatGrid.js";
import { barsOn, CLIP_SECONDS, clipAt, clipSpots, clock, factLine, isSilent, joinPieces, mapLines, nearestBar, openings, songMap, workingCopy } from "./songMap.js";

const RATE = 22050;
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const Am = [57, 60, 64], F = [53, 57, 60], C = [60, 64, 67], G = [55, 59, 62], Dm = [50, 53, 57], Em = [52, 55, 59];

/** A song from its parts: chords, drums and a sung line. Every turn of a part is played afresh, never copied. */
function song(bpm, parts, lead = 0.4, seed = 5) {
  const rnd = dice(seed), beat = 60 / bpm, bars = parts.reduce((s, p) => s + p.bars, 0), x = new Float32Array(Math.round((lead + bars * 4 * beat + 1) * RATE));
  const add = (t, secs, f) => { const a = Math.round((lead + t) * RATE), n = Math.round(secs * RATE); for (let i = 0; i < n && a + i < x.length; i++) x[a + i] += f(i / RATE) * Math.min(1, i / 200, (n - i) / 400); };
  let at = 0;
  for (const p of parts) {
    const v = p.level ?? 1;
    for (let b = 0; b < p.bars; b++) {
      const t0 = (at + b) * 4 * beat, chord = p.chords[b % p.chords.length];
      for (const n of chord) { const f = hz(n), w = rnd() * 6; add(t0, 4 * beat, (t) => 0.06 * v * (Math.sin(2 * Math.PI * f * t + w) + 0.5 * Math.sin(4 * Math.PI * f * t) + 0.3 * Math.sin(6 * Math.PI * f * t))); }
      if (p.drums) for (let k = 0; k < 8; k++) {
        const t = t0 + (k * beat) / 2, hit = v * (0.85 + rnd() * 0.3);
        if (k === 0 || k === 4) add(t, 0.2, (s) => 0.7 * hit * Math.sin(2 * Math.PI * 60 * s) * Math.exp(-s * 18));
        if (k === 2 || k === 6) add(t, 0.15, (s) => 0.35 * hit * (rnd() - 0.5) * Math.exp(-s * 25));
        add(t, 0.05, (s) => 0.2 * hit * (rnd() - 0.5) * Math.exp(-s * 80));
      }
      for (const [step, len, n] of (p.tune ? p.tune[b % p.tune.length] : [])) { const f = hz(n + (rnd() < (p.loose || 0) ? 2 : 0)); add(t0 + (step * beat) / 4, (len * beat) / 4, (t) => 0.16 * v * [1, 2, 3, 4, 5].reduce((s, h) => s + Math.sin(2 * Math.PI * f * h * t) / h, 0)); }
      if (p.talk) for (let k = 0; k < 16; k++) if (rnd() < 0.7) { const f = 105 + rnd() * 50; add(t0 + (k * beat) / 4, beat / 5, (t) => 0.13 * v * [1, 4, 5, 9].reduce((s, h) => s + Math.sin(2 * Math.PI * f * h * t), 0)); }
    }
    at += p.bars;
  }
  return x;
}
const line = (seed, bars, lo, dens) => { const rnd = dice(seed), scale = [60, 62, 64, 65, 67, 69, 71, 72, 74].slice(lo); let k = 2; return Array.from({ length: bars }, () => { const row = []; for (let s = 0; s < 16; s += dens) { k = Math.max(0, Math.min(scale.length - 1, k + Math.floor(rnd() * 5) - 2)); if (rnd() < 0.85) row.push([s, dens, scale[k]]); } return row; }); };
const verse = { bars: 8, chords: [Am, F, C, G], drums: true, tune: line(1, 8, 0, 2), loose: 0.2, level: 0.7 };
const hook = { bars: 8, chords: [F, G, Am, C], drums: true, tune: line(2, 8, 3, 4), loose: 0.05, level: 1 };
const POP = [{ bars: 4, chords: [Am, F], level: 0.4 }, verse, hook, verse, hook, { bars: 8, chords: [Dm, Em, F, G], tune: line(3, 8, 1, 8), level: 0.6 }, hook];
const at = (bpm, bar, lead = 0.4) => lead + bar * 4 * (60 / bpm);

let pop = null;
const popMap = () => (pop ??= songMap(song(118, POP), RATE));

test("a song's tempo is found to the hundredth and its beats to a few milliseconds, voice and all", () => {
  for (const [bpm, parts] of [[118, POP.slice(0, 4)], [91.5, [{ ...verse, talk: true, tune: null }, hook, { ...verse, talk: true, tune: null }]]]) {
    const g = beatGrid(song(bpm, parts), RATE), times = g.bpm / bpm, real = [0.5, 1, 2].reduce((a, c) => (Math.abs(times - c) < Math.abs(times - a) ? c : a)), step = 60 / g.bpm, off = (g.first - 0.4) / step;
    assert.ok(Math.abs(g.bpm / real - bpm) < 0.02, `${bpm}: ${g.bpm}`);
    assert.ok(Math.abs(off - Math.round(off)) * step < 0.015, `${bpm}: first ${g.first}`);
  }
  assert.equal(beatGrid(Float32Array.from({ length: RATE * 20 }, (_, i) => 0.3 * Math.sin((2 * Math.PI * 220 * i) / RATE)), RATE), null);
  assert.equal(beatGrid(new Float32Array(RATE * 20), RATE), null);
  assert.equal(beatGrid(new Float32Array(100), RATE), null);
});

test("the part that comes back is found every time it does, and where it first arrives", () => {
  const m = popMap();
  assert.ok(m.steady);
  assert.equal(m.main.turns.length, 3);
  [12, 28, 44].forEach((bar, i) => assert.ok(Math.abs(m.main.turns[i] - at(118, bar)) < 0.1, `${m.main.turns[i]} vs ${at(118, bar)}`));
  assert.ok(m.main.turns.includes(m.main.best));
  assert.ok(Math.abs(m.barSecs - 240 / 118) < 0.001);
});

test("the map cuts where the song changes and gives the same letter to the same part", () => {
  const m = popMap(), word = m.parts.map((p) => p.letter).join("");
  assert.equal(word, "ABCBCDC");
  assert.deepEqual(m.parts.filter((p) => p.main).map((p) => p.letter), ["C", "C", "C"]);
  assert.equal(m.parts[0].from, 0);
  assert.equal(m.parts.at(-1).to, m.secs);
  m.parts.slice(1).forEach((p, i) => assert.equal(p.from, m.parts[i].to));
  assert.equal(m.level.length, m.bars.length);
  assert.ok(m.full > at(118, 3) && m.full < at(118, 13), `${m.full}`);          // it is quiet for the intro and says so
});

test("over a loop that never changes, the hook is told from the verse by what is on top of it", () => {
  const over = { chords: [Am, F, Dm, Em], drums: true, level: 0.9 }, rap = { ...over, bars: 16, talk: true }, sung = { ...over, bars: 8, tune: line(8, 4, 2, 4), loose: 0.05 };
  const m = songMap(song(92, [{ ...over, bars: 4, level: 0.5 }, sung, rap, sung, rap, sung]), RATE);
  assert.equal(m.main.turns.length, 3);
  [4, 28, 52].forEach((bar, i) => assert.ok(Math.abs(m.main.turns[i] - at(92, bar)) < 0.2, `${m.main.turns}`));
});

test("a song where nothing returns is not given a hook, and nothing is made of silence or a snippet", () => {
  const pool = [[Am, Am, F, F], [C, G, C, G], [Dm, Em, F, G], [F, C, Dm, Am], [Em, Em, Am, G]];
  const m = songMap(song(100, pool.map((chords, i) => ({ bars: 8, chords, drums: i % 2 === 1, tune: line(40 + i, 8, i % 4, [2, 4, 8, 3, 6][i]), level: [0.5, 0.9, 0.6, 1, 0.7][i] }))), RATE);
  assert.equal(m.main, null);
  assert.match(mapLines(m)[0], /^Nothing eight bars long comes back/);
  assert.ok(!openings(m).some((o) => o.key === "first"));
  assert.equal(songMap(song(120, [verse]), RATE), null);                          // sixteen seconds has no parts
  assert.equal(songMap(new Float32Array(RATE * 60), RATE).main, null);
});

test("clips start on a bar and are whole bars long, so they go round without a hitch", () => {
  const m = popMap();
  for (const secs of CLIP_SECONDS) {
    const c = clipAt(m, 40.3, secs), n = (c.to - c.from) / m.barSecs;
    assert.ok(m.bars.includes(c.from));
    assert.ok(Math.abs(n - Math.round(n)) < 1e-6 && n === c.bars || Math.abs(n - c.bars) < 1e-6);
    assert.ok(c.to - c.from <= secs + 0.35 && c.to - c.from > secs - m.barSecs, `${secs}: ${c.to - c.from}`);
  }
  assert.equal(clipAt(m, m.secs - 5, 60).to, m.secs);                             // never past the end
  const spots = clipSpots(m, 61);
  assert.equal(spots[0].why, "the coach's pick");
  assert.ok(Math.abs(spots[0].at - 61) <= m.barSecs / 2 + 0.01);
  assert.ok(spots.some((s) => s.at === m.main.best) && spots.length <= 4);
  assert.equal(new Set(spots.map((s) => s.at)).size, spots.length);
  assert.ok(!clipSpots(m).some((s) => /coach/.test(s.why)));
  assert.equal(barsOn(m, m.bars[5], -2), m.bars[3]);
  assert.equal(barsOn(m, m.bars[1], -9), m.bars[0]);
  assert.equal(nearestBar(m, -50), m.bars[0]);
});

test("other openings say when the returning part would arrive, and only offer what the song has", () => {
  const m = popMap(), all = openings(m), first = all.find((o) => o.key === "first"), short = all.find((o) => o.key === "short");
  assert.deepEqual(all.map((o) => o.key), ["first", "straight", "short"]);
  assert.equal(first.arrives, 0);
  assert.deepEqual(first.pieces, [[m.main.best, m.main.best + 4 * m.barSecs], [0, m.secs]]);
  assert.equal(all.find((o) => o.key === "straight").pieces[1][0], m.parts[0].to);
  assert.ok(Math.abs(short.arrives - (m.main.times[0] - m.bars[m.parts[0].bars - 2])) < 0.05);              // two bars of the intro kept
  const early = { ...m, main: { ...m.main, times: [0.1, 40], best: 40 }, parts: m.parts.map((p, i) => (i ? p : { ...p, main: true })) };
  assert.deepEqual(openings(early), []);                                          // it already opens on it
});

test("pieces are joined on the beat to the sample, with no click and nothing lost", () => {
  const rate = 1000, x = Float32Array.from({ length: 10000 }, (_, i) => Math.sin(i / 7) * 0.5), [out] = joinPieces([x], rate, [[4, 6], [0, 10]]);
  assert.equal(out.length, 12000);
  assert.equal(out[1000], x[5000]);
  assert.equal(out[2000 + 500], x[500]);
  assert.ok(Math.abs(out[0]) < 1e-9 && Math.abs(out.at(-1)) < 1e-9);
  let jump = 0;
  for (let i = 1990; i < 2020; i++) jump = Math.max(jump, Math.abs(out[i] - out[i - 1]));
  assert.ok(jump < 0.2, `${jump}`);
  const [later] = joinPieces([x], rate, [[4, 6], [3, 5]]);
  assert.equal(later[2000], x[3000]);                                               // what a piece starts on is at full strength from its first sample
  const [whole] = joinPieces([x], rate, [[0, 10]]);
  assert.equal(whole[1], x[1]);                                                   // the top of a song is left exactly as it was
  const [faded] = joinPieces([x], rate, [[2, 8]], 1);
  assert.ok(Math.max(...faded.slice(-100).map(Math.abs)) < 0.06);
  assert.equal(joinPieces([x, x], rate, [[0, 1]]).length, 2);
});

test("what is said is only what was read", () => {
  const m = popMap(), lines = mapLines(m);
  assert.match(lines[0], /^One part comes back: you hear it 3 times, at 0:24, 0:57 and 1:29\.$/);
  assert.match(lines[1], /after 25 seconds\.$/);
  assert.match(mapLines({ ...m, main: { ...m.main, turns: [64, 120] } })[1], /never hears it/);
  assert.match(mapLines({ ...m, main: { ...m.main, turns: [64] } })[0], /repeats straight after itself, from 1:04/);
  assert.match(mapLines({ ...m, steady: false }).at(-1), /No steady beat was found/);
  assert.equal(factLine(m, { label: "A minor" }), `118 BPM · A minor (estimated) · ${clock(m.secs)} · returning part first at 0:24`);
  assert.equal(factLine({ ...m, bpm: null, main: null }, null), clock(m.secs));
  assert.equal(clock(61.9), "1:01");
});

test("the working copy is mono near 22 kHz whatever came in", () => {
  const w = workingCopy([new Float32Array(48000).fill(0.5), new Float32Array(48000).fill(0.1)], 48000);
  assert.equal(w.rate, 24000);
  assert.equal(w.mono.length, 24000);
  assert.ok(Math.abs(w.mono[10] - 0.3) < 1e-6);
  assert.equal(workingCopy([new Float32Array(100)], 22050).rate, 22050);
});

test("a file with nothing in it is not a song", () => {
  const hiss = Float32Array.from({ length: 5000 }, (_, i) => (i % 2 ? 0.0004 : -0.0004)), one = new Float32Array(5000);
  assert.equal(isSilent([one, hiss]), true);
  one[4000] = -0.02;
  assert.equal(isSilent([hiss, one]), false);
});
