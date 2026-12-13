import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { CHILD_ROUTES } from "./childRoutes.js";
const app = fs.readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
test("every child address opens a real tab and none shadows a tab's own address", () => {
  for (const r of CHILD_ROUTES) {
    assert.ok(app.includes(`key: "${r.tab}"`), `${r.tab} is not a tab`);
    const slug = r.path.slice(1);
    assert.ok(!app.includes(`key: "${slug}"`) && !app.includes(`key: "${slug}z"`), `${r.path} collides with a tab`);
  }
});
