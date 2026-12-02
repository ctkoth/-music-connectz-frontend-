import test from "node:test";
import assert from "node:assert/strict";
import { FADE_STEPS, fadeShape } from "./fades.js";

test("a linear fade is the straight line, and is clamped to 0..1", () => {
  assert.equal(fadeShape(0.25), 0.25);
  assert.equal(fadeShape(-1), 0);
  assert.equal(fadeShape(2), 1);
});

test("the equal-power curve keeps the POWER of a crossfade constant: out² + in² = 1 all the way across", () => {
  for (let i = 0; i <= 20; i++) {
    const x = i / 20;
    const sum = fadeShape(x, "power") ** 2 + fadeShape(1 - x, "power") ** 2;
    assert.ok(Math.abs(sum - 1) < 1e-9, `at ${x}: ${sum}`);
  }
});

test("a linear crossfade of two unrelated sounds dips; the equal-power one does not", () => {
  const mid = (curve) => fadeShape(0.5, curve) ** 2 + fadeShape(0.5, curve) ** 2;
  assert.ok(mid("linear") < 0.6);                 // half amplitude each: 0.5 power, about -3 dB
  assert.ok(Math.abs(mid("power") - 1) < 1e-9);
});

test("the curve starts at silence and ends at full level", () => {
  assert.equal(fadeShape(0, "power"), 0);
  assert.equal(fadeShape(1, "power"), 1);
  assert.ok(FADE_STEPS >= 8);
});
