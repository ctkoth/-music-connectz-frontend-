import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { categoryAt, categoryPath } from "./categoryPaths.js";
import { TOOLZ_MENU } from "./toolzMenuData.js";

const app = fs.readFileSync(new URL("./App.jsx", import.meta.url), "utf8");

test("every category has its own address, and the address opens that category", () => {
  const keys = Object.keys(TOOLZ_MENU);
  assert.equal(new Set(keys.map(categoryPath)).size, keys.length);
  for (const k of keys) {
    assert.match(categoryPath(k), /^\/tool\/[a-z]+$/);
    assert.equal(categoryAt(categoryPath(k)), k);
    assert.equal(categoryAt(`${categoryPath(k)}/`), k);
    assert.ok(!app.includes(`path="${categoryPath(k)}"`), `${k} would be hidden behind a public tool page`);
  }
  assert.equal(categoryPath("SkillZ"), "/tool/skill");
});

test("/tool is the menu, and a name that is no category is told apart from it", () => {
  assert.equal(categoryAt("/tool"), null);
  assert.equal(categoryAt("/sing"), null);
  assert.equal(categoryAt("/tool/nope"), undefined);
  assert.equal(categoryAt("/tool/skill/extra"), undefined);
});

test("the router serves the addresses", () => {
  assert.match(app, /t\.key === "toolz" \? "\/:category\?" : ""/);
});
