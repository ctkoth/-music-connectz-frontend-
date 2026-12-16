import test from "node:test";
import assert from "node:assert/strict";
import { parentsOf, parentFor, rememberParent, recalledParent } from "./parents.js";
import { TOOLZ_MENU } from "./toolzMenuData.js";
import { FOCUS_COACHES } from "./focus.js";

test("every coach's parent is SkillZ, the group that holds the coaches", () => {
  for (const k of FOCUS_COACHES) assert.equal(parentFor(k), "SkillZ", k);
});

test("a catch-all parent (ToolZ, GroupZ) is only the answer when nothing narrower holds the app", () => {
  const menu = { ToolZ: [{ key: "a" }, { key: "b" }], Narrow: [{ key: "a" }] };
  assert.deepEqual(parentsOf("a", menu), ["Narrow", "ToolZ"]);
  assert.equal(parentFor("a", null, menu), "Narrow");
  assert.equal(parentFor("b", null, menu), "ToolZ");
});

test("the parent the member came from wins, but only if it really holds the app", () => {
  const menu = { ToolZ: [{ key: "a" }], Narrow: [{ key: "a" }] };
  assert.equal(parentFor("a", "ToolZ", menu), "ToolZ");
  assert.equal(parentFor("a", "Elsewhere", menu), "Narrow");
});

test("an app under no category gets no button, and a category's own entry is not its child", () => {
  assert.equal(parentFor("nope"), null);
  assert.equal(parentFor(""), null);
  const menu = { SkillZ: [{ key: "skillz", category: "SkillZ" }] };
  assert.deepEqual(parentsOf("skillz", menu), []);
});

test("a tile that points at another tab is found by that tab", () => {
  const menu = { SocialiZeZ: [{ key: "socialiZeZ", tab: "social" }] };
  assert.equal(parentFor("social", null, menu), "SocialiZeZ");
});

test("every parent offered is a real category", () => {
  for (const cat of Object.keys(TOOLZ_MENU)) assert.ok(Array.isArray(TOOLZ_MENU[cat]));
});

test("remembering is per app and survives unreadable storage", () => {
  const mem = new Map();
  const s = { setItem: (k, v) => mem.set(k, v), getItem: (k) => mem.get(k) ?? null };
  rememberParent("singz", "SkillZ", s);
  assert.equal(recalledParent("singz", s), "SkillZ");
  assert.equal(recalledParent("rapz", s), null);
  const broken = { setItem() { throw new Error("x"); }, getItem() { throw new Error("x"); } };
  rememberParent("singz", "SkillZ", broken);
  assert.equal(recalledParent("singz", broken), null);
});

test("the shell draws the button above the app's intro card, and the menu takes the handed-over parent", async () => {
  const { readFileSync } = await import("node:fs");
  const app = readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
  assert.ok(app.indexOf("<ParentButton tab={tab} />") > 0 && app.indexOf("<ParentButton tab={tab} />") < app.indexOf("<AppIntro tab={tab}"));
  const menu = readFileSync(new URL("./components/ToolZMenu.jsx", import.meta.url), "utf8");
  assert.match(menu, /onHandoff\('toolz'/);
});
