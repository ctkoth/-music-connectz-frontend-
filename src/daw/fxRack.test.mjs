import test from "node:test";
import assert from "node:assert/strict";
import { PLUGINS, newInsert } from "./plugins.js";
import { SHELVES, bypassed, moveTo, slotAt, slotWords, toggleBypass } from "./fxRack.js";

test("every effect is on exactly one shelf", () => {
  assert.deepEqual(SHELVES.flatMap(([, l]) => l).sort(), Object.keys(PLUGINS).sort());
});
test("dragging moves one slot and keeps the rest in order", () => {
  const l = ["a", "b", "c", "d"].map((id) => ({ id })), ids = (x) => x.map((i) => i.id).join("");
  assert.equal(ids(moveTo(l, "a", 2)), "bcad"); assert.equal(ids(moveTo(l, "d", 0)), "dabc"); assert.equal(moveTo(l, "a", 0), l); assert.equal(moveTo(l, "x", 1), l); assert.equal(moveTo(l, "a", 9), l);
  const mids = [10, 30, 50, 70];
  assert.deepEqual([5, 29, 31, 69, 200].map((y) => slotAt(mids, y, 0)), [0, 0, 1, 2, 3]);
  assert.deepEqual([5, 11, 49, 90].map((y) => slotAt(mids, y, 3)), [0, 1, 2, 3]);
});
test("bypass gives back exactly the chain that was there, an effect that was off included", () => {
  const l = [{ id: "a", on: true }, { id: "b", on: false }, { id: "c", on: true }], off = toggleBypass("t", l);
  assert.ok(off.every((x) => x.on === false)); assert.ok(bypassed("t", off)); assert.deepEqual(toggleBypass("t", off), l); assert.equal(bypassed("t", l), false);
  assert.ok(toggleBypass("new", off).every((x) => x.on));       // nothing remembered: all on
});
test("every effect has something to say in its slot without throwing", () => {
  for (const k of Object.keys(PLUGINS)) assert.equal(typeof slotWords(newInsert(k), PLUGINS[k]), "string");
  assert.equal(slotWords(newInsert("comp"), PLUGINS.comp), "-18 dB · 4:1"); assert.equal(slotWords(newInsert("eq"), PLUGINS.eq), "flat");
});
