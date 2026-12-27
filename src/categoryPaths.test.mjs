import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { CATEGORY_PAGE, CATEGORY_TAB, categoryAt, categoryPath } from "./categoryPaths.js";
import { CATEGORY_ICON_KEY, TOOLZ_MENU, flattenApps } from "./toolzMenuData.js";

const app = fs.readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
const menu = fs.readFileSync(new URL("./components/ToolZMenu.jsx", import.meta.url), "utf8");
const keys = Object.keys(TOOLZ_MENU);

test("every group has one address of its own, named after it, and none is nested under ToolZ", () => {
  assert.equal(new Set(keys.map(categoryPath)).size, keys.length);
  for (const k of keys) {
    assert.ok(!!CATEGORY_PAGE[k] !== !!CATEGORY_TAB[k], `${k} needs a tab or a page, not both`);
    assert.match(categoryPath(k), /^\/[a-z]+$/);
    if (CATEGORY_TAB[k]) assert.ok(app.includes(`{ key: "${CATEGORY_TAB[k]}"`), `${k} points at no tab`);
    else assert.equal(categoryAt(categoryPath(k)), k);
    assert.ok(!app.includes(`path="${categoryPath(k)}"`), `${k} is hidden behind a public page`);
    assert.ok(CATEGORY_ICON_KEY[k], `${k} has no picture`);
    assert.match(menu, new RegExp(`key: '${k}', label:`), `${k} is not on the menu`);
  }
  assert.equal(categoryPath("ToolZ"), "/tool");
  assert.equal(categoryPath("BattleZ"), "/battle");
  assert.equal(categoryAt("/"), null);
  // Corey: no StudioZ, DawZ is the DAW.
  assert.ok(!keys.includes("StudioZ"));
  assert.equal(categoryPath("DawZ"), "/daw");
});

test("ToolZ holds the blueprint's tools and not the main tabs", () => {
  const held = (k) => flattenApps(TOOLZ_MENU[k]).map((a) => a.key);
  for (const k of ["keyconnectz", "sentencez", "imagez", "videoz", "lilith"]) assert.ok(held("ToolZ").includes(k), k);
  for (const k of ["distributez", "royaltiez", "beatz", "directz", "logz", "metz", "dawz"]) assert.ok(!held("ToolZ").includes(k), k);
  for (const [cat, kids] of Object.entries({
    CollabZ: ["coverz", "remixez"], BattleZ: ["freestyle", "1v1", "cypher"],
    SocialiZeZ: ["vybez", "infernoz", "boardz", "personalitiez"], RoyaltieZ: ["logz"],
  })) for (const k of kids) assert.ok(held(cat).includes(k), `${k} belongs in ${cat}`);
});
