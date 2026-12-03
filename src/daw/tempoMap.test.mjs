import { test } from "node:test";
import assert from "node:assert/strict";
import {
  barsBeatsOf, beatAt, beatsBetween, cleanTempos, meterAt, removeTempoChange, setTempoChange, snapToGrid, tempoAt, tempoMarks,
  tempoSegments, timeAtBar, timeAtBeat,
} from "./tempoMap.js";
import { barsBeats, countInPlan, punchPlan, rulerTicks, snapTime, setSession, newSession, conformRegion } from "./session.js";
import { parseSpot } from "./transients.js";

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);
const base = (tempos = []) => ({ ...newSession(), bpm: 120, meter: 4, tempos });

test("with no changes it is the one tempo the session always had", () => {
  const s = base();
  near(timeAtBar(s, 3), 4);                          // two 4/4 bars at 120 = 4 s
  assert.equal(barsBeats(s, 4.25), "3|1|480");
  near(snapTime({ ...s, grid: "1/4" }, 0.74), 0.5);
  assert.equal(tempoSegments(s).length, 1);
});

test("a step change moves every bar after it, and nothing before it", () => {
  const s = base([{ bar: 3, bpm: 60, meter: 4 }]);
  near(timeAtBar(s, 3), 4);                           // bars 1-2 still at 120
  near(timeAtBar(s, 4), 8);                           // bar 3 at 60: four 1-second beats
  near(tempoAt(s, 5), 60);
  assert.equal(barsBeats(s, 5), "3|2|000");
  near(timeAtBeat(s, beatAt(s, 6.3)), 6.3);
});

test("a meter change starts its own bars: 4/4 then 3/4", () => {
  const s = base([{ bar: 2, bpm: 120, meter: 3 }]);
  near(timeAtBar(s, 2), 2);
  near(timeAtBar(s, 3), 3.5);                         // three half-second beats
  assert.equal(meterAt(s, 2.6), 3);
  assert.equal(barsBeats(s, 3.0), "2|3|000");
  const downs = beatsBetween(s, 0, 4).filter((b) => b.down).map((b) => b.t);
  assert.deepEqual(downs, [0, 2, 3.5]);
});

test("a glide speeds up smoothly and lands exactly on its bar", () => {
  // 60 → 120 over bar 1 (4 beats): t = (60/k)·ln(2), k = 15 BPM per beat → 4·ln 2 = 2.7726 s
  const s = { ...base([{ bar: 2, bpm: 120, meter: 4, ramp: true }]), bpm: 60 };
  near(timeAtBar(s, 2), 4 * Math.log(2), 1e-9);
  near(tempoAt(s, timeAtBar(s, 2) - 1e-6), 120, 1e-3);
  near(tempoAt(s, 0), 60);
  // every beat is shorter than the one before it, and the beat index round-trips through time
  const ts = [0, 1, 2, 3, 4].map((b) => timeAtBeat(s, b));
  for (let i = 2; i < ts.length; i++) assert.ok(ts[i] - ts[i - 1] < ts[i - 1] - ts[i - 2]);
  for (const b of [0.5, 1.7, 3.9, 6.2]) near(beatAt(s, timeAtBeat(s, b)), b, 1e-9);
});

test("snap follows the map, and a fresh bar restarts the grid", () => {
  const s = { ...base([{ bar: 2, bpm: 60, meter: 3 }]), grid: "1" };     // whole-note grid (4 beats) in a 3/4 bar
  near(snapToGrid(s, 2.1, 4), 2);                     // bar 2 starts at 2 s
  near(snapToGrid(s, 4.6, 4), 5);                     // bar 3 starts at 5 s: three 1-s beats, not a 4-beat line at 6
  near(snapTime({ ...s, grid: "1/4" }, 3.4), 3);      // beat lines at 60 BPM are a second apart
});

test("the changes are cleaned: bar 1 and junk dropped, one per bar, sorted", () => {
  assert.deepEqual(cleanTempos([{ bar: 5, bpm: 90 }, { bar: 1, bpm: 200 }, { bar: "x" }, { bar: 3, bpm: 999, meter: 40 }, { bar: 5, bpm: 100, ramp: 1 }]),
    [{ bar: 3, bpm: 300, meter: 12 }, { bar: 5, bpm: 100, meter: 4, ramp: true }]);
  const s = setSession(newSession(), { tempos: [{ bar: 9, bpm: 140 }] });
  assert.equal(s.tempos[0].bar, 9);
  const t = setTempoChange(base(), 5, { bpm: 90 });
  assert.equal(t.tempos[0].meter, 4);                 // a new change inherits the meter it starts in
  assert.deepEqual(removeTempoChange(t, 5).tempos, []);
});

test("the count-in, the punch pre-roll, the ruler and Spot read the bar they are in", () => {
  const s = base([{ bar: 3, bpm: 60, meter: 3 }]);
  const ci = countInPlan(s, 1, 5);                    // a take starting in bar 3
  assert.equal(ci.beats.length, 3); near(ci.seconds, 3);
  const pp = punchPlan({ ...s, loop: { start: 8, end: 10, on: true } }, true);
  near(pp.from, 5);                                   // one 3-second bar before the punch
  const r = rulerTicks(s, 50, 50 * 10);
  assert.deepEqual(r.bars.slice(0, 4).map((b) => b.t), [0, 2, 4, 7]);
  near(parseSpot("4|2", { toTime: (bar, beat) => timeAtBar(s, bar, beat), meterOf: () => 3 }), 8);
  assert.equal(parseSpot("4|4", { toTime: (bar, beat) => timeAtBar(s, bar, beat), meterOf: () => 3 }), null);
  assert.equal(tempoMarks(s)[0].label, "♩60 3/4");
});

test("Conform pulls hits to the map's grid, not to the bar-1 tempo", () => {
  const s0 = { ...base([{ bar: 2, bpm: 60, meter: 4 }]), grid: "1/4", editMode: "slip" };
  const sources = { a: { name: "a", duration: 10 } };
  const r = { id: "r1", src: "a", at: 0, in: 0, out: 10, gain: 0, fadeIn: 0, fadeOut: 0 };
  const s = { ...s0, sources, tracks: [{ ...s0.tracks[0], playlists: [{ id: "p", name: "Take 1", regions: [r] }], active: 0 }] };
  // beat lines after bar 2 (t = 2) are a second apart: a hit at 3.9 goes to 4, not to the 120-BPM line at 4.0 — and 4.6 to 5, where 120 BPM would say 4.5
  const out = conformRegion(s, "r1", [3.9, 4.6], { strength: 1 });
  assert.ok(out.made);
  const ats = out.session.tracks[0].playlists[0].regions.map((x) => x.at + (x.fadeIn || 0)).sort((a, b) => a - b);
  near(ats[1], 4, 1e-3); near(ats[2], 5, 1e-3);
});
