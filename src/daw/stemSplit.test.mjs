import test from "node:test";
import assert from "node:assert/strict";
import { splitStems, STEMS, MAX_SECONDS } from "./stemSplit.js";

const rate = 8000;
const sec = 3;
const tone = (hz, amp = 0.3) => Float32Array.from({ length: rate * sec }, (_, i) => amp * Math.sin((2 * Math.PI * hz * i) / rate));
const rms = (a, from = rate, to = 2 * rate) => { let t = 0; for (let i = from; i < to; i++) t += a[i] * a[i]; return Math.sqrt(t / (to - from)); };

test("the four stems add back to the original", async () => {
  const L = tone(80), R = tone(80);
  const x = Float32Array.from(L, (v, i) => v + 0.2 * Math.sin((2 * Math.PI * 1000 * i) / rate));
  const { stems } = await splitStems([x, x], rate);
  let worst = 0;
  for (let i = rate / 2; i < 2.5 * rate; i++) { const sum = STEMS.reduce((t, s) => t + stems[s.key][0][i], 0); worst = Math.max(worst, Math.abs(sum - x[i])); }
  assert.ok(worst < 0.01, `worst difference ${worst}`);
});
test("a low tone goes to the bass stem", async () => {
  const x = tone(70);
  const { stems } = await splitStems([x, x], rate);
  assert.ok(rms(stems.bass[0]) > 4 * rms(stems.other[0]) && rms(stems.bass[0]) > 4 * rms(stems.drums[0]));
});
test("a sustained centred tone goes to the centre stem; one on one side goes to other", async () => {
  const mid = tone(900), { stems } = await splitStems([mid, mid], rate);
  assert.ok(rms(stems.centre[0]) > 3 * rms(stems.other[0]));
  const side = await splitStems([tone(900), new Float32Array(rate * sec)], rate);
  assert.ok(rms(side.stems.other[0]) > 3 * rms(side.stems.centre[0]));
});
test("a click train goes to the drums stem", async () => {
  const x = new Float32Array(rate * sec); for (let i = 0; i < x.length; i += rate / 4) { x[i] = 0.9; x[i + 1] = -0.5; }
  const { stems } = await splitStems([x, x], rate);
  const e = (a) => a.reduce((t, v) => t + v * v, 0);
  assert.ok(e(stems.drums[0]) > e(stems.centre[0]) && e(stems.drums[0]) > e(stems.other[0]));
});
test("nothing to split, or too long, says so", async () => {
  await assert.rejects(() => splitStems([], rate), /no sound/);
  await assert.rejects(() => splitStems([new Float32Array(rate * (MAX_SECONDS + 5))], rate), /longer than/);
});
