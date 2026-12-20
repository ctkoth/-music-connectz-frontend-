import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { appsFor, ALL_TABS } from "./beginnerApps.js";

test("a persona gets its own apps, with a reason each; nobody declared gets the defaults", () => {
  const a = appsFor(["Independent Artist"]);
  assert.equal(a[0].tab, "singz");
  assert.ok(a.every((x) => x.why));
  assert.equal(appsFor([]).length, 4);
  assert.deepEqual(appsFor(["Designer", "Designer"]).map((x) => x.tab).filter((t, i, l) => l.indexOf(t) === i).length, 3);
});
test("several personas merge without repeats and stop at the limit", () => {
  const a = appsFor(["Independent Artist", "Producer"], 5);
  assert.equal(new Set(a.map((x) => x.tab)).size, a.length);
  assert.ok(a.length <= 5);
});
test("every suggested tab is a real tab", () => {
  const app = fs.readFileSync(new URL("./App.jsx", import.meta.url), "utf8") + fs.readFileSync(new URL("./toolzMenuData.js", import.meta.url), "utf8");
  for (const t of new Set(ALL_TABS)) assert.ok(app.includes(`"${t}"`) || app.includes(`${t}:`), t);
});
