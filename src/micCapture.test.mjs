import test from "node:test";
import assert from "node:assert/strict";
import { deviceDelay, keepDelay, keptDelay } from "./micCapture.js";

test("a Bluetooth headset keeps its own delay, and the next microphone never inherits it", () => {
  const kept = {};
  globalThis.localStorage = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = String(v); }, removeItem: (k) => { delete kept[k]; } };
  const ctx = { outputLatency: 0.03, baseLatency: 0.01 };
  keepDelay("Bluetooth headset", 0.24);
  assert.equal(keptDelay("Corey's AirPods Pro"), 0.24);
  assert.equal(keptDelay("USB audio"), null);
  assert.deepEqual(deviceDelay(ctx, { label: "Bluetooth headset", latency: 0.02 }), { secs: 0.24, measured: true });
  assert.equal(deviceDelay(ctx, { label: "USB audio", latency: 0.02 }).measured, false);
  assert.ok(Math.abs(deviceDelay(ctx, { latency: 0.02 }).secs - 0.06) < 1e-9);
  keepDelay("", 0.05); assert.equal(keptDelay("USB audio"), 0.05); assert.equal(keptDelay("Bluetooth headset"), 0.24);
  keepDelay("Bluetooth headset", null); assert.equal(keptDelay("Bluetooth headset"), null);
  keepDelay("", 3); assert.equal(keptDelay(), null);          // nonsense is never kept
  delete globalThis.localStorage;
});
