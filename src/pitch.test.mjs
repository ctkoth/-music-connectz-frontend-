import test from "node:test";
import assert from "node:assert/strict";
import { autoCorrelate } from "./pitch.js";

const tone = (hz, sr, n = 8192, amp = 0.3) => {
  const b = new Float32Array(n);
  for (let i = 0; i < n; i++) b[i] = amp * Math.sin((2 * Math.PI * hz * i) / sr);
  return b;
};
const near = (got, want, cents = 8) => got > 0 && Math.abs(1200 * Math.log2(got / want)) <= cents;

test("it finds the pitch of an ordinary note at both common sample rates", () => {
  for (const sr of [44100, 48000]) {
    for (const hz of [110, 196, 329.63, 440, 659.26]) assert.ok(near(autoCorrelate(tone(hz, sr), sr), hz), `${hz} Hz at ${sr}`);
  }
});

test("a guitar's low E and a bass's strings are heard, which they were not", () => {
  for (const sr of [44100, 48000]) {
    assert.ok(near(autoCorrelate(tone(82.41, sr), sr, 55), 82.41), `E2 at ${sr}`);
    for (const hz of [30.87, 41.2, 55]) assert.ok(near(autoCorrelate(tone(hz, sr), sr, 24), hz), `${hz} Hz at ${sr}`);
  }
});

test("a note a few cents off reads as a few cents off", () => {
  const sharp = 110 * Math.pow(2, 17 / 1200);
  const got = autoCorrelate(tone(sharp, 44100), 44100, 55);
  assert.ok(Math.abs(1200 * Math.log2(got / 110) - 17) < 3);
});

test("silence and very quiet noise are no signal, not a confident wrong note", () => {
  assert.equal(autoCorrelate(new Float32Array(8192), 44100), -1);
  const noise = new Float32Array(8192).map(() => (Math.random() - 0.5) * 0.004);
  assert.equal(autoCorrelate(noise, 44100), -1);
});

test("a harmonic-rich note keeps its fundamental instead of jumping an octave", () => {
  const sr = 44100, hz = 98;
  const b = new Float32Array(8192);
  for (let i = 0; i < b.length; i++) {
    const t = (2 * Math.PI * hz * i) / sr;
    b[i] = 0.2 * Math.sin(t) + 0.25 * Math.sin(2 * t) + 0.15 * Math.sin(3 * t);
  }
  assert.ok(near(autoCorrelate(b, sr, 55), hz));
});
