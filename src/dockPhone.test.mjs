import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const dock = readFileSync(new URL("./PickConnectZ.jsx", import.meta.url), "utf8");

// The pinned-app strip was `hidden sm:flex` only, so on a phone (four fixed tabs) a pinned app showed on no page.
test("the phone dock shows the member's own apps above the four tabs, from the same list as the wide dock", () => {
  assert.match(dock, /data-tour="dock-apps"[^>]*sm:hidden/);
  assert.ok(dock.indexOf('data-tour="dock-apps"') < dock.indexOf('aria-label="Main"'), "the strip sits above the tabs");
  assert.equal((dock.match(/appsRow\(/g) || []).length, 2, "two callers (phone strip, wide dock) of the one appsRow definition");
  assert.match(dock, /appsRow\(true\)/);
  assert.match(dock, /appsRow\(false\)/);
});

test("the strip has a way to add an app, and the floating bars clear the taller phone dock", () => {
  assert.match(dock, /aria-label="PickConnectZ: pick apps for this dock"/);
  const np = readFileSync(new URL("./components/NowPlayingBar.jsx", import.meta.url), "utf8");
  assert.match(np, /bottom-\[132px\] sm:bottom-\[76px\]/);
  const app = readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
  assert.match(app, /pb-52 sm:pb-40/);
});

test("the dock reads its number from the server and shares its spots through dockSlots", () => {
  assert.match(dock, /"dock_apps" in l \? l\.dock_apps/);
  assert.match(dock, /dockSlots\(\{ total: limit/);
  assert.match(dock, /\.slice\(0, slots\.mostShown\)/);
  assert.match(dock, /\.slice\(0, slots\.lastShown\)/, "the last-used spots are the plan's number too");
  assert.doesNotMatch(dock, /AI_PICK_COUNT/, "no fixed five: the most-used spots are what the plan's number leaves");
  assert.match(dock, /canCustomize \? \(/, "only Premium and above get the stepper");
});
