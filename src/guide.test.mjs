// Every app on the /guide page is a link, and every link has to open a real tab. A key that isn't one sends a
// visitor to a page that doesn't exist, which is the dead-button class of bug this repo has shipped before
// (see focus.test.mjs and imports.test.mjs).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GUIDE, GUIDE_ICON } from "./guideData.js";
import { pathFor } from "./tabPaths.js";

const app = readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
const start = app.indexOf("const ALL_TABS = [");
const tabs = new Set([...app.slice(start, app.indexOf("\n];", start)).matchAll(/key: "([a-z_]+)"/g)].map((m) => m[1]));

const rows = GUIDE.flatMap((g) => g.rows);

test("every guide row names an app and has at least one link", () => {
  for (const r of rows) {
    assert.ok(r.name, "a row has no name");
    assert.ok(r.tab || (r.tabs && r.tabs.length), `${r.name} has no link`);
  }
});

test("every guide link opens a real tab", () => {
  for (const r of rows) {
    if (r.tab) assert.ok(tabs.has(r.tab), `${r.name} links to ${r.tab}, which is not a tab`);
    for (const [label, key] of r.tabs || []) assert.ok(tabs.has(key), `${label} links to ${key}, which is not a tab`);
  }
});

// Each row's art key must be the one its tab uses in App.jsx, so the guide can't show a different icon from the app.
test("every guide row with a link has an icon key, and it matches the tab's own icon", () => {
  const iconOf = (key) => app.match(new RegExp(`key: "${key}", label: "[^"]*", icon: "([^"]+)"`))?.[1];
  for (const r of rows) {
    if (!r.tab) continue;
    assert.ok(GUIDE_ICON[r.tab], `${r.name} has no GUIDE_ICON entry for ${r.tab}`);
    assert.equal(GUIDE_ICON[r.tab], iconOf(r.tab), `${r.name} icon differs from its tab's icon in App.jsx`);
  }
  // Every sub-link (DawZ workflows, coaches, PreferenceZ and so on) carries its own icon, and it must match its tab too.
  for (const r of rows) {
    for (const [label, key] of r.tabs || []) {
      assert.ok(GUIDE_ICON[key], `${label} has no GUIDE_ICON entry for ${key}`);
      assert.equal(GUIDE_ICON[key], iconOf(key), `${label} icon differs from its tab's icon in App.jsx`);
    }
  }
});

test("guide links resolve to the tab's own address, and ToolZ is the home screen", () => {
  assert.equal(pathFor("toolz"), "/");
  for (const r of rows) {
    if (r.tab && r.tab !== "toolz") assert.match(pathFor(r.tab), /^\/[a-z0-9]+$/, `${r.name} has a bad address`);
  }
});
