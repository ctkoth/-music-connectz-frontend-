import { test } from "node:test";
import assert from "node:assert/strict";
import { nativeReductionDb, reductionFraction, reductionLabel, binsToPoints, meterText } from "./meters.js";

test("a compressor's negative reduction reads as a positive amount turned down", () => {
  assert.equal(nativeReductionDb(-6), 6);
  assert.equal(nativeReductionDb(0), 0);
  assert.equal(nativeReductionDb(2), 0);          // never negative reduction
});

test("the browser's baseline on silence (about 0.2 dB) is not reported as reduction", () => {
  assert.equal(nativeReductionDb(-0.2), 0);
  assert.equal(nativeReductionDb(-0.3), 0.3);     // just past the floor is shown
});

test("a browser that does not report reduction is null, not a silent 0", () => {
  assert.equal(nativeReductionDb(undefined), null);
  assert.equal(nativeReductionDb(NaN), null);
  assert.equal(nativeReductionDb(null), 0);        // Number(null) is 0: nothing reduced, which is true to report
});

test("the bar fills to its full scale and no further", () => {
  assert.equal(reductionFraction(0), 0);
  assert.equal(reductionFraction(12, 24), 0.5);
  assert.equal(reductionFraction(40, 24), 1);
  assert.equal(reductionFraction(null), 0);
});

test("the label always carries the number, and says when there is no reading", () => {
  assert.equal(reductionLabel(3.25), "Gain reduction 3.3 dB");
  assert.equal(reductionLabel(0, { verb: "Turned down" }), "Turned down 0.0 dB");
  assert.equal(reductionLabel(null), "Not reporting yet");
});

test("spectrum points sit on a log axis: a bin's x is its position in octaves", () => {
  const sampleRate = 48000, fftSize = 2048, binHz = sampleRate / fftSize;
  const bins = new Float32Array(fftSize / 2 + 1).fill(-30);
  const width = 300;
  const pts = binsToPoints(bins, { sampleRate, fftSize, width, height: 100 });
  const xOf = (hz) => (Math.log(hz / 20) / Math.log(1000)) * width;
  // Bin 100 is 2343.75 Hz: its x must be where that frequency sits on a 20 Hz to 20 kHz log axis.
  const hz = 100 * binHz;
  const p = pts.find(([x]) => Math.abs(x - xOf(hz)) < 0.2);
  assert.ok(p, "the bin is drawn where its frequency sits");
  // Doubling the frequency moves the same distance wherever you start: 1 kHz to 2 kHz equals 4 kHz to 8 kHz.
  assert.ok(Math.abs((xOf(2000) - xOf(1000)) - (xOf(8000) - xOf(4000))) < 1e-9);
  assert.ok(pts.length > 100);
  assert.ok(pts.every(([x]) => x >= 0 && x <= width), "nothing is drawn outside the axis");
});

test("levels outside the range are clamped to the bottom or the top, and a missing bin is the floor", () => {
  const bins = new Float32Array(1025);
  bins[100] = 50;     // above the top: clamps to the top of the graph
  bins[200] = -200;   // below the bottom: clamps to the floor
  bins[300] = NaN;    // no reading: the floor
  const pts = binsToPoints(bins, { sampleRate: 48000, fftSize: 2048, width: 300, height: 100 });
  const ys = pts.map((p) => p[1]);
  assert.ok(Math.min(...ys) >= 0 && Math.max(...ys) <= 100);
  assert.ok(ys.includes(0), "a loud bin reaches the top");
  assert.ok(ys.includes(100), "a missing or very quiet bin sits on the floor");
});

test("nothing to draw without the inputs", () => {
  assert.deepEqual(binsToPoints(null, { sampleRate: 48000, fftSize: 2048, width: 300, height: 100 }), []);
  assert.deepEqual(binsToPoints(new Float32Array(10), { sampleRate: 48000, fftSize: 2048, width: 0, height: 100 }), []);
});

test("the meter has words for every state, including before the first look (which once threw)", () => {
  assert.equal(meterText(undefined, { type: "comp", verb: "Gain reduction" }), "Not reporting yet", "undefined = not looked yet");
  assert.equal(meterText(null, { type: "comp" }), "Press Play to see this move.", "null = nothing is playing");
  assert.equal(meterText({ reduction: 3.25 }, { type: "comp", verb: "Gain reduction" }), "Gain reduction 3.3 dB");
  assert.equal(meterText({ reduction: null }, { type: "comp", verb: "Gain reduction" }), "Not reporting yet");
  assert.equal(meterText({ reduction: null }, { type: "duck" }), "Pick a sidechain track to see it duck.");
  assert.equal(meterText(undefined, { type: "duck" }), "Not reporting yet", "no reading yet is not 'pick a sidechain'");
});
