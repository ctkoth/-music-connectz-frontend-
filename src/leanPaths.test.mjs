import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LEAN_PATH } from "./leanPaths.js";

test("the trial door is served without App, and nothing else is", () => {
  for (const p of ["/try", "/try/", "/try/singz", "/try/rapz/", "/try/drumz"]) assert.ok(LEAN_PATH.test(p), p);
  for (const p of ["/try/bodiez", "/try/bodiez/", "/", "/register", "/try/singz/extra", "/tryout", "/sing", "/tool/metz"]) {
    assert.ok(!LEAN_PATH.test(p), p);
  }
});

test("no screen on the trial's path imports App.jsx statically", () => {
  // The whole saving is lost the moment one of these does: the trial would pull the signed-in shell back in.
  for (const f of ["apps/TrialTake.jsx", "apps/BossTake.jsx", "components/SendTo.jsx", "Root.jsx", "main.jsx"]) {
    const src = readFileSync(new URL(`./${f}`, import.meta.url), "utf8");
    assert.ok(!/^import [^;]*from "(\.\.?\/)+App\.jsx"/m.test(src), `${f} imports App.jsx`);
  }
});
