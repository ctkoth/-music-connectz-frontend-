import test from "node:test";
import assert from "node:assert/strict";
import { PLUGINS, PRO_DELAY_PRESETS, beatName, cleanInsert, newInsert, presetParams, prodelayTimes } from "./plugins.js";

const spec = PLUGINS.prodelay;

test("every Pro delay preset names only controls the effect has, inside their ranges, and survives cleaning unchanged", () => {
  const keys = new Set(PRO_DELAY_PRESETS.map((p) => p.key));
  assert.equal(keys.size, PRO_DELAY_PRESETS.length, "preset keys are unique");
  for (const pr of PRO_DELAY_PRESETS) {
    for (const [k, v] of Object.entries(pr.params)) {
      assert.ok(k in spec.params, `${pr.key} names ${k}, which the effect does not have`);
      assert.ok(v >= spec.params[k].min && v <= spec.params[k].max, `${pr.key}.${k} = ${v} is out of range`);
    }
    const full = presetParams("prodelay", pr.key);
    assert.deepEqual(cleanInsert({ type: "prodelay", params: full }).params, full, `${pr.label} survives cleaning unchanged`);
  }
});

test("a preset sets every control: what it does not name is the default, so one preset never leaks into the next", () => {
  const slap = presetParams("prodelay", "slap");
  assert.equal(slap.pingpong, 0);
  assert.equal(slap.drive, spec.params.drive.default);
  assert.equal(slap.offset, spec.params.offset.default);
  assert.equal(presetParams("prodelay", "no-such-preset"), null);
});

test("an insert saved before the new controls opens as the same ping-pong it always was", () => {
  const old = cleanInsert({ type: "prodelay", params: { time: 375, sync: 0.5, feedback: 40, lowcut: 200, highcut: 6000, mix: 25 } });
  assert.equal(old.params.pingpong, 100);
  assert.equal(old.params.offset, 0);
  assert.equal(old.params.drive, 0);
  assert.equal(old.params.wobble, 0);
  assert.equal(old.params.feedback, 40);
  assert.equal(newInsert("prodelay").params.pingpong, 100);
});

test("the sync value is named the way a producer reads it, and off is off", () => {
  assert.equal(beatName(0), "off");
  assert.equal(beatName(0.5), "1/8");
  assert.equal(beatName(0.75), "1/8 dotted");
  assert.equal(beatName(1 / 3), "1/8 triplet");
  assert.equal(beatName(1), "1/4");
  assert.equal(beatName(1.5), "1/4 dotted");
  assert.equal(beatName(1 / 12), "0.08 beats");
});

test("the two lines' times: left from sync or time, right from left by the offset, all inside the engine's 4 seconds", () => {
  assert.deepEqual(prodelayTimes({ sync: 0.5, time: 375, offset: 0 }, 120), { left: 0.25, right: 0.25 });
  assert.ok(Math.abs(prodelayTimes({ sync: 0.5, time: 375, offset: 50 }, 120).right - 0.375) < 1e-9);
  assert.ok(Math.abs(prodelayTimes({ sync: 0, time: 375, offset: -50 }, 120).left - 0.375) < 1e-9);
  assert.ok(Math.abs(prodelayTimes({ sync: 0, time: 375, offset: -50 }, 120).right - 0.1875) < 1e-9);
  assert.equal(prodelayTimes({ sync: 4, time: 375, offset: 50 }, 30).right, 4);
});
