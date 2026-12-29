import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { iconFor, splitMark } from "./appIcons.js";
import { TOOLZ_MENU, flattenApps } from "./toolzMenuData.js";

const registry = readFileSync(new URL("./IconImg.jsx", import.meta.url), "utf8") + readFileSync(new URL("./iconManifest.js", import.meta.url), "utf8");

test("every app in the menu has a picture the registry knows", () => {
  for (const group of Object.keys(TOOLZ_MENU)) {
    for (const a of flattenApps(TOOLZ_MENU[group])) assert.ok(registry.includes(`"${iconFor(a.key)}"`), `${a.key} (${group}) has no art: ${iconFor(a.key)}`);
  }
});

test("a page's emoji becomes its picture", () => {
  assert.deepEqual(splitMark("Progress 📈"), { text: "Progress", mark: "📈" });
  assert.deepEqual(splitMark("Boss Take 👑"), { text: "Boss Take", mark: "👑" });
  assert.deepEqual(splitMark("ViewZ"), { text: "ViewZ", mark: "" });
});
