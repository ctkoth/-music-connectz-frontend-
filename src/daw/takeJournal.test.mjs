import test from "node:test";
import assert from "node:assert/strict";
import { assembleJournal } from "./takeJournal.js";

const row = (part, n, arr) => ({ part, n, ch: [Float32Array.from(arr)] });

test("a journal is put back together in order, per input, with the device's delay taken off the front", () => {
  const meta = { rate: 10, offsets: { a: 0.2 } };               // 0.2 s at 10 Hz = 2 samples dropped
  const rows = [row("a", 1, [5, 6, 7]), row("a", 0, [1, 2, 3, 4])].sort((x, y) => x.n - y.n);
  const [out] = assembleJournal({ meta, rows });
  assert.equal(out.key, "a");
  assert.deepEqual(Array.from(out.ch[0]), [3, 4, 5, 6, 7]);
  assert.ok(Math.abs(out.seconds - 0.5) < 1e-9);
});

test("two inputs stay apart, and a delay longer than the take never leaves less than one sample (as a finished take)", () => {
  const meta = { rate: 10, offsets: { a: 0, b: 5 } };
  const rows = [row("a", 0, [1, 2]), row("b", 0, [9, 9])];
  const out = assembleJournal({ meta, rows });
  assert.deepEqual(out.map((o) => o.key), ["a", "b"]);
  assert.equal(out[1].ch[0].length, 1);
});
