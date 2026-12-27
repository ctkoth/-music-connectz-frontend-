// Every address typed into a screen must be one the router serves. An unknown path does not 404: it redirects home, so a
// wrong link looks like a button that does nothing.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { slugFor } from "./tabPaths.js";
import { CHILD_ROUTES } from "./childRoutes.js";

const src = new URL("./", import.meta.url);
const app = fs.readFileSync(new URL("App.jsx", src), "utf8");
const served = new Set([
  "",
  ...[...app.matchAll(/\{ key: "([a-z0-9]+)"/g)].map((m) => slugFor(m[1])),
  ...[...app.matchAll(/path="\/([a-z0-9-]+)/g)].map((m) => m[1]),
  ...CHILD_ROUTES.map((r) => r.path.slice(1)),
  "login", "register", "forgot", "reset-password", "oauth",
  "licenses", "blueprint", // static files in public/
  "api", // the server, not a screen
]);

const files = fs.readdirSync(src, { recursive: true })
  .filter((f) => /\.jsx?$/.test(f) && !/^(mcz2)\//.test(f));

test("every hard-coded in-app link goes to a real route", () => {
  const link = /(?:\b(?:to|href)=\{?|\bnavigate\()\s*["'`]\/([a-z0-9-]*)([^"'`\s]*)/gi;
  const bad = [];
  for (const f of files) {
    for (const m of fs.readFileSync(new URL(f, src), "utf8").matchAll(link)) {
      const [, first, rest] = m;
      if (first === "" && rest.startsWith("$")) continue; // built at run time
      if (!served.has(first) && !rest.endsWith(".html")) bad.push(`${f}: /${first}${rest}`);
    }
  }
  assert.deepEqual(bad, []);
});
