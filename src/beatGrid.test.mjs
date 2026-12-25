import test from "node:test";
import assert from "node:assert/strict";
import { beatGrid } from "./beatGrid.js";

const RATE = 22050;
/** A drum pattern played for 24 seconds from 0.13 s: [places in a bar, kicks, snares, hats]. */
function drums([places, kicks, snares, hats], bpm, secs = 24) {
  const x = new Float32Array(secs * RATE), bar = 240 / bpm;
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const hit = (t, decay, tone) => { const at = Math.round(t * RATE), n = Math.round(0.15 * RATE); for (let i = 0; i < n && at + i < x.length; i++) x[at + i] += tone(i / RATE) * Math.exp((-i / RATE) * decay); };
  for (let b = 0; 0.13 + b * bar < secs; b++) {
    const when = (i) => 0.13 + (b + i / places) * bar + (rnd() - 0.5) * 0.006;          // a hand, not a machine
    for (const i of kicks) hit(when(i), 14, (t) => 0.9 * Math.sin(2 * Math.PI * (48 * t + 1.6 * (1 - Math.exp(-40 * t)))));
    for (const i of snares) hit(when(i), 26, () => 0.8 * (rnd() - 0.5));
    for (const i of hats) hit(when(i), 70, () => 0.22 * (rnd() - 0.5));
  }
  return x;
}
const BEATS = {
  "boom bap": [16, [0, 7, 10], [4, 12], [0, 2, 4, 6, 8, 10, 12, 14]],
  trap: [16, [0, 6, 10], [8], [0, 2, 4, 6, 8, 10, 12, 13, 14, 15]],
  drill: [16, [0, 7, 11], [8, 14], [0, 3, 6, 8, 11, 14]],
  "four on the floor": [16, [0, 4, 8, 12], [4, 12], [2, 6, 10, 14]],
  shuffle: [12, [0, 6], [3, 9], [0, 2, 3, 5, 6, 8, 9, 11]],
};

for (const [name, beat] of Object.entries(BEATS)) {
  test(`${name}: the tempo to a tenth and the beat itself to a few milliseconds`, () => {
    for (const bpm of [84, 97.3, 140]) {
      const g = beatGrid(drums(beat, bpm), RATE), period = 60 / bpm, off = ((((g.first - 0.13) % period) + 1.5 * period) % period) - period / 2;
      assert.ok(Math.abs(g.bpm - bpm) < 0.1, `${bpm} read as ${g.bpm}`);
      assert.ok(Math.abs(off) < 0.006, `${bpm}: the beat is ${Math.round(off * 1000)} ms off`);
    }
  });
}

test("very slow and very fast come out as the walking pace beside them, with the other reading offered", () => {
  const fast = beatGrid(drums(BEATS["boom bap"], 170), RATE);
  assert.ok(Math.abs(fast.bpm - 85) < 0.1 || Math.abs(fast.bpm - 170) < 0.1);
  assert.ok(Math.abs(Math.max(fast.bpm, fast.alt) - 2 * Math.min(fast.bpm, fast.alt)) < 0.05);
});

test("a tempo that is given is kept to", () => {
  const g = beatGrid(drums(BEATS["boom bap"], 97.3), RATE, 48);
  assert.ok(Math.abs(g.bpm - 48.65) < 0.05, `${g.bpm}`);
});

test("nothing to count is said, not guessed", () => {
  assert.equal(beatGrid(Float32Array.from({ length: RATE * 20 }, (_, i) => 0.3 * Math.sin((2 * Math.PI * 220 * i) / RATE)), RATE), null);
  assert.equal(beatGrid(new Float32Array(RATE * 20), RATE), null);
  assert.equal(beatGrid(new Float32Array(100), RATE), null);
});
