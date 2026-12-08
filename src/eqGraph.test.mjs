import { test } from "node:test";
import assert from "node:assert/strict";
import { VIEW, PLOT, DISPLAY_DB, xOfFreq, freqOfX, yOfDb, dbOfY, nodeOf, curvePoints, movedBand, nudgedBand, bandAt, describeBand, EQ_PRESETS, presetBands, presetRoom, CURVE_FS } from "./eqGraph.js";
import { eqAt } from "./mastering/strip.js";
import { defaultBands, F, MAX_BANDS, cleanBands } from "./eqbands.js";

const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} ≈ ${b}`);

test("frequency is a log axis: 632 Hz sits in the middle, and the axis round-trips", () => {
  near(xOfFreq(Math.sqrt(F.min * F.max)), (PLOT.x0 + PLOT.x1) / 2, 0.5);
  for (const f of [20, 100, 1000, 8000, 20000]) near(freqOfX(xOfFreq(f)), f, f * 0.01);
  assert.equal(freqOfX(-50), F.min, "left of the plot clamps to the lowest frequency");
  assert.equal(freqOfX(9999), F.max, "right of the plot clamps to the highest");
});

test("gain is linear: 0 dB in the middle, the display range at the top and bottom, and back again", () => {
  near(yOfDb(0), (PLOT.y0 + PLOT.y1) / 2, 0.01);
  near(yOfDb(DISPLAY_DB), PLOT.y0, 0.01);
  near(yOfDb(-DISPLAY_DB), PLOT.y1, 0.01);
  for (const db of [-9, -3.5, 0, 6, 12]) near(dbOfY(yOfDb(db)), db, 0.01);
  assert.equal(dbOfY(PLOT.y0 - 50), DISPLAY_DB, "above the plot clamps to the top");
});

test("a bell's node sits at its gain; a cut or a notch sits on the 0 dB line", () => {
  near(nodeOf({ type: "peaking", f: 1000, gain: 6, q: 1 }).y, yOfDb(6), 1e-9);
  near(nodeOf({ type: "highpass", f: 80, gain: 0, q: 1, slope: 12 }).y, yOfDb(0), 1e-9);
  near(nodeOf({ type: "notch", f: 1000, gain: 0, q: 4 }).y, yOfDb(0), 1e-9);
});

test("the curve is the audio's own response: a bell reaches its gain at its centre", () => {
  const bell = [{ type: "peaking", f: 1000, gain: 6, q: 1 }];
  const pts = curvePoints(bell, 12, 400);
  const at1k = pts.reduce((best, p) => (Math.abs(p[0] - xOfFreq(1000)) < Math.abs(best[0] - xOfFreq(1000)) ? p : best));
  near(dbOfY(at1k[1]), eqAt({ bands: bell }, CURVE_FS, 1000), 0.5);
  near(dbOfY(at1k[1]), 6, 0.6);
});

test("every point of the curve lies inside the plot, and an empty EQ is a flat line", () => {
  const pts = curvePoints([{ type: "notch", f: 1000, gain: 0, q: 0.3 }, { type: "lowpass", f: 300, gain: 0, q: 1, slope: 24 }], 12);
  assert.ok(pts.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y) && x >= PLOT.x0 - 0.01 && x <= PLOT.x1 + 0.01 && y >= PLOT.y0 - 0.01 && y <= PLOT.y1 + 0.01));
  const flat = curvePoints([], 12);
  assert.ok(flat.every(([, y]) => Math.abs(y - yOfDb(0)) < 1e-9));
});

test("a 24 dB/oct cut is drawn steeper than a 12 dB/oct one, below its corner", () => {
  const at = (slope, hz) => { const p = curvePoints([{ type: "highpass", f: 100, gain: 0, q: 1, slope }], 12, 400); const x = xOfFreq(hz); return dbOfY(p.reduce((b, q) => (Math.abs(q[0] - x) < Math.abs(b[0] - x) ? q : b))[1]); };
  // At 80 Hz (0.8 of the corner) the 12 dB cut is about −5.4 dB and the 24 dB cut about −8.4 dB.
  assert.ok(at(24, 80) < at(12, 80) - 2, `24: ${at(24, 80)}, 12: ${at(12, 80)}`);
  // At 50 Hz the 24 dB cut is deep enough to reach the bottom of the picture; the 12 dB one is not.
  assert.ok(at(24, 50) <= -DISPLAY_DB + 0.5, `24 at 50 Hz: ${at(24, 50)}`);
});

test("a drag moves a bell in both directions, and a cut only sideways", () => {
  const bell = { type: "peaking", f: 1000, gain: 0, q: 1 };
  const moved = movedBand(bell, xOfFreq(200), yOfDb(-4), 12);
  assert.equal(moved.f, 200);
  assert.equal(moved.gain, -4);
  const cut = { type: "highpass", f: 80, gain: 0, q: 1, slope: 12 };
  const sideways = movedBand(cut, xOfFreq(400), yOfDb(9), 12);
  assert.equal(sideways.f, 400);
  assert.equal(sideways.gain, 0, "a cut has no gain to drag");
});

test("keys nudge a band a twelfth of an octave, a half-dB, and its width, and stop at the limits", () => {
  const b = { type: "peaking", f: 1000, gain: 0, q: 1 };
  near(nudgedBand(b, "ArrowRight").f, 1000 * Math.pow(2, 1 / 12), 1);
  near(nudgedBand(b, "ArrowLeft").f, 1000 / Math.pow(2, 1 / 12), 1);
  assert.equal(nudgedBand(b, "ArrowUp").gain, 0.5);
  assert.equal(nudgedBand(b, "ArrowUp", { shift: true }).gain, 1);
  assert.equal(nudgedBand(b, "widen").q, 1.1);
  assert.equal(nudgedBand({ ...b, q: 0.3 }, "narrow").q, 0.3, "never past the narrowest Q");
  assert.equal(nudgedBand({ ...b, f: F.max }, "ArrowRight").f, F.max, "never past the top of the range");
  assert.equal(nudgedBand({ ...b, gain: 12 }, "ArrowUp").gain, 12, "never past the gain range");
  const hp = { type: "highpass", f: 80, gain: 0, q: 1, slope: 12 };
  assert.equal(nudgedBand(hp, "ArrowUp").gain, 0, "a cut has no gain to nudge");
  assert.equal(nudgedBand(hp, "widen").q, 1, "and no width");
});

test("a click on empty graph adds a bell there, and only if the plan has room", () => {
  const added = bandAt(xOfFreq(500), yOfDb(3), 12, 2, 3);
  assert.equal(added.type, "peaking");
  assert.ok(Math.abs(added.f - 500) < 15);
  assert.ok(Math.abs(added.gain - 3) < 0.6);
  assert.equal(bandAt(xOfFreq(500), yOfDb(0), 12, 3, 3), null, "no room on a Free plan with 3 bands");
  assert.ok(bandAt(xOfFreq(500), yOfDb(0), 12, 9, null), "unlimited plans always have room");
});

test("a band is described in words a screen reader can say", () => {
  assert.equal(describeBand({ type: "peaking", f: 1000, gain: 3, q: 1 }), "bell, 1 kHz, +3.0 dB, width Q 1.0");
  assert.equal(describeBand({ type: "highpass", f: 80, gain: 0, q: 1, slope: 24 }), "high-pass (cut lows), 80 Hz, 24 dB per octave");
  assert.equal(describeBand({ type: "notch", f: 60, gain: 0, q: 8 }), "notch, 60 Hz, width Q 8.0");
});

test("every factory preset is a valid EQ that fits the lowest plan's band count", () => {
  const keys = EQ_PRESETS.map((p) => p.key);
  assert.equal(new Set(keys).size, keys.length, "keys are unique");
  for (const p of EQ_PRESETS) {
    assert.ok(p.label && p.what, `${p.key} is named and says what it does`);
    const bands = presetBands(p);
    assert.equal(bands.length, typeof p.bands === "function" ? p.bands().length : p.bands.length, `${p.key} keeps every band it names`);
    assert.ok(bands.length <= 3, `${p.key} fits Free's 3 bands`);
    assert.deepEqual(cleanBands(bands), bands, `${p.key} is already clean`);
  }
  assert.deepEqual(presetBands(EQ_PRESETS[0]), cleanBands(defaultBands()), "Flat is the three flat bands");
});

test("a preset may replace the bands within the plan, and a lapsed EQ keeps what it has", () => {
  assert.equal(presetRoom(3, 3, 3).ok, true);
  assert.equal(presetRoom(4, 3, 3).ok, false, "four bands on a three-band plan is refused");
  assert.equal(presetRoom(4, 5, 3).ok, true, "a lapsed EQ already holds five and keeps them");
  assert.equal(presetRoom(12, 1, null).ok, true, "unlimited");
  assert.equal(presetRoom(MAX_BANDS + 1, 1, null).ok, false, "never past the engine's bound");
});

test("the picture's sample rate matches the curve, so drawn and heard use one model", () => {
  assert.equal(CURVE_FS, 48000);
  assert.equal(VIEW.w, 400);
  assert.equal(VIEW.h, 160);
  assert.equal(DISPLAY_DB, 18);
});
