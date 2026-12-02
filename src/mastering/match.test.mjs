// Match to Inspiration: the EQ closes the percent of the gap it was asked to,
// and the result is MEASURED on the finished audio, not assumed.
import test from "node:test";
import assert from "node:assert/strict";
import { lowShelf, highShelf, peaking, biquadInPlace, xorshift } from "./dsp.js";
import { analyse } from "./meter.js";
import { master, matchGap, cleanSettings, balanceChart } from "./master.js";

const FS = 44100;

function pink(seconds, seed) {
  const rand = xorshift(seed);
  const n = Math.round(seconds * FS);
  const x = new Float32Array(n);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) {
    const w = rand() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856;
    b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
    x[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
  }
  return x;
}

// The member's mix: thin low end, dull top. The Inspiration: the same material, fuller and brighter.
const mine = [pink(8, 3), pink(8, 3)];
const inspo = [pink(8, 11), pink(8, 11)];
for (const ch of inspo) {
  biquadInPlace(ch, lowShelf(FS, 100, 9));
  biquadInPlace(ch, highShelf(FS, 8000, 6));
  biquadInPlace(ch, peaking(FS, 2500, -4, 1));
}
for (const ch of mine) biquadInPlace(ch, highShelf(FS, 8000, -3));
const refAnalysis = analyse(inspo, FS);
const ref = { bands: refAnalysis.bands, lufs: refAnalysis.lufs };

const run = (match) => master(mine.map((c) => c.slice()), FS, { match, target: "reference", vocal: 0 }, ref);

test("match is clamped and defaults to 100", () => {
  assert.equal(cleanSettings({}).match, 100);
  assert.equal(cleanSettings({ match: 250 }).match, 100);
  assert.equal(cleanSettings({ match: -5 }).match, 0);
  assert.equal(cleanSettings({ match: "abc" }).match, 100);
});

test("100% match closes the gap to the Inspiration, measured on the master", () => {
  const out = run(100);
  assert.ok(out.match.before.avgGapDb > 3, `starts off the target (${out.match.before.avgGapDb} dB)`);
  assert.ok(out.match.after.avgGapDb < out.match.before.avgGapDb / 2,
    `gap ${out.match.before.avgGapDb} -> ${out.match.after.avgGapDb} dB`);
  assert.ok(out.match.after.pct > out.match.before.pct);
});

test("50% closes about half as much as 100%, and 0% leaves the balance to the mix's own trend", () => {
  const full = run(100).match.after.avgGapDb;
  const half = run(50).match.after.avgGapDb;
  const none = run(0);
  assert.ok(half > full + 0.5, `half ${half} should sit clearly above full ${full}`);
  assert.equal(none.plan.matchPct, null);
  assert.ok(none.plan.eq.every((m) => !/Inspiration/.test(m.why || "")));
});

test("the chart carries the Inspiration line", () => {
  const out = run(100);
  const c = balanceChart(out.before, out.after, ref);
  assert.ok(c.some((p) => p.inspiration != null));
  assert.ok(!("inspiration" in balanceChart(out.before, out.after)[0]));
});

test("matchGap is zero against itself", () => {
  const g = matchGap(refAnalysis.bands, refAnalysis.bands);
  assert.equal(g.avgGapDb, 0);
  assert.equal(g.pct, 100);
});
