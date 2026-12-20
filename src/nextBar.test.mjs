import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NEXT_BAR_TABS, nextTabs } from "./nextBar.js";
import { ABOUT } from "./appAbout.js";

test("a closing row only appears for a listed app, never points at itself, and drops tabs that do not exist", () => {
  assert.deepEqual(nextTabs("postz", { next: ["x"] }), []);
  assert.deepEqual(nextTabs("metz", { next: ["metz", "tunerz", "ghost"] }, (k) => k !== "ghost"), ["tunerz"]);
  assert.deepEqual(nextTabs("metz", null), []);
});

test("every listed app is a real tab, and has somewhere to lead", () => {
  const app = readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
  const real = NEXT_BAR_TABS.filter((k) => new RegExp(`key:\\s*["']${k}["']`).test(app));
  for (const k of real) assert.ok((ABOUT[k]?.next || []).length, `${k} has no next`);
  assert.ok(real.length >= 10, "most of the list should be real tabs");
});
