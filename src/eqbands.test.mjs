import test from "node:test";
import assert from "node:assert/strict";
import { bandCap, bandRoom, cleanBands, defaultBands, newBand, bandsAbove, MAX_BANDS } from "./eqbands.js";

test("the band count is the tier's, applied where a band is added", () => {
  assert.equal(bandCap({ eq_bands: 3 }), 3);
  assert.equal(bandCap({ eq_bands: null }), null);
  assert.equal(bandCap(null), undefined);
  assert.deepEqual(bandRoom(3, 3), { ok: false, left: 0 });
  assert.deepEqual(bandRoom(2, 6), { ok: true, left: 4 });
  assert.equal(bandRoom(8, null).ok, true, "unlimited");
  assert.equal(bandRoom(MAX_BANDS, null).ok, false, "to the engine's bound");
  assert.equal(bandRoom(5, undefined).ok, true, "unknown blocks nothing");
  // The plans above a member, read off the served /limits/ payload: Premium 6 and StatZ 12 for a Free member,
  // nothing above StatZ, and "unlimited" when StatZ's count is served as null.
  assert.equal(bandsAbove({ eq_bands: 3, tiers: { premium: { eq_bands: 6 }, statz: { eq_bands: 12 } } }), "Premium has 6, StatZ has 12");
  assert.equal(bandsAbove({ eq_bands: 12, tiers: { premium: { eq_bands: 6 }, statz: { eq_bands: 12 } } }), "");
  assert.equal(bandsAbove({ eq_bands: 3, tiers: { premium: { eq_bands: 6 }, statz: { eq_bands: null } } }), "Premium has 6, StatZ is unlimited");
});

test("an EQ over the count keeps every band (a lapse never cuts the list)", () => {
  const seven = Array.from({ length: 7 }, (_, i) => ({ type: "peaking", f: 100 * (i + 1), gain: 1 }));
  assert.equal(cleanBands(seven).length, 7);
  assert.equal(cleanBands(Array(50).fill({ type: "peaking", f: 1000 })).length, MAX_BANDS);
  assert.equal(cleanBands([{ type: "nope", f: 1 }, { type: "peaking" }]).length, 0);
});

test("a new band lands in the widest empty stretch", () => {
  const d = defaultBands();
  assert.equal(d.length, 3);
  const b = newBand(d);
  assert.equal(b.type, "peaking");
  assert.ok(b.f > 300 && b.f < 330, `100 Hz to 1 kHz is the widest gap (3.3 octaves), so ~316 Hz: got ${b.f}`);
});

import { BAND_TYPES, SLOPES, slopeQs, isCut, hasGain, hasWidth, bandWords, bandOn, FILTER_TYPES } from "./eqbands.js";

test("the band model has the cuts and the notch, and they are the only bands that ignore gain", () => {
  for (const t of ["highpass", "lowpass", "notch"]) assert.ok(BAND_TYPES[t], t);
  assert.deepEqual(SLOPES, [12, 24]);
  assert.equal(isCut("highpass") && isCut("lowpass") && !isCut("notch"), true);
  assert.equal(hasGain("peaking") && !hasGain("highpass") && !hasGain("notch"), true);
  assert.equal(hasWidth("notch") && hasWidth("peaking") && !hasWidth("highshelf"), true);
});

test("a cut keeps its slope (12 or 24), and a cut or notch has no gain whatever it was given", () => {
  const [hp12, hp24, bad, lp, notchB] = cleanBands([
    { type: "highpass", f: 80, gain: 9, slope: 12 },
    { type: "highpass", f: 80, gain: 9, slope: 24 },
    { type: "highpass", f: 80, slope: 7 },
    { type: "lowpass", f: 9000, gain: -4 },
    { type: "notch", f: 1000, gain: 6, q: 4 },
  ]);
  assert.equal(hp12.slope, 12); assert.equal(hp24.slope, 24); assert.equal(bad.slope, 12, "an odd slope falls back to 12");
  assert.equal(hp12.gain, 0); assert.equal(lp.gain, 0); assert.equal(notchB.gain, 0);
  assert.equal(notchB.q, 4);
  assert.equal("slope" in notchB, false);
  assert.equal("slope" in cleanBands([{ type: "peaking", f: 100, gain: 1 }])[0], false);
});

test("cuts and notches always change the sound; a bell or shelf needs a gain", () => {
  const b = (type, gain = 0) => cleanBands([{ type, f: 500, gain }])[0];
  assert.equal(FILTER_TYPES.includes("notch"), true);
  assert.equal(bandOn(b("highpass")), true);
  assert.equal(bandOn(b("notch")), true);
  assert.equal(bandOn(b("peaking", 0)), false);
  assert.equal(bandOn(b("peaking", 2)), true);
});

test("the Q of a 24 dB/oct cut is the two Butterworth sections; 12 is one section", () => {
  const [a, c] = slopeQs(24);
  assert.ok(Math.abs(a - 0.5412) < 1e-4 && Math.abs(c - 1.3066) < 1e-4);
  assert.deepEqual(slopeQs(12).map((x) => Math.round(x * 1e4) / 1e4), [0.7071]);
  // A resonance scales both sections, and the default stays exactly Butterworth.
  const [x, y] = slopeQs(24, Math.SQRT1_2 * 2);
  assert.ok(Math.abs(x - 2 * 0.5412) < 1e-4 && Math.abs(y - 2 * 1.3066) < 1e-4);
});

test("words name the cut, its slope and the notch", () => {
  assert.equal(bandWords({ type: "highpass", f: 80, gain: 0, q: 1, slope: 24 }), "high cut 24 dB/oct at 80 Hz");
  assert.equal(bandWords({ type: "lowpass", f: 9000, gain: 0, q: 1, slope: 12 }), "low cut 12 dB/oct at 9 kHz");
  assert.equal(bandWords({ type: "notch", f: 1000, gain: 0, q: 4 }), "notch at 1 kHz");
});
