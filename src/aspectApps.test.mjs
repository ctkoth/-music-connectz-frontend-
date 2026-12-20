import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { aspectApps, ASPECT_TABS } from "./aspectApps.js";

test("only what was declared gets a suggestion, and the sensitive aspects never do", () => {
  assert.deepEqual(aspectApps({}), []);
  assert.deepEqual(aspectApps({ religion: "x", politics: "y", substances: ["a"], attracted_to: ["b"], health: "z" }), []);
  assert.deepEqual(aspectApps({ languages: ["en", "pt"], sign: "leo" }).map((a) => a.aspect), ["languages", "sign"]);
  assert.deepEqual(aspectApps({ languages: [], sign: "" }), []);
});
test("every suggested tab is a real tab", () => {
  const app = fs.readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
  for (const k of ASPECT_TABS) assert.ok(new RegExp(`key:\\s*["']${k}["']`).test(app), k);
});
