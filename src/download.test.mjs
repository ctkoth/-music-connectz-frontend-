import test from "node:test";
import assert from "node:assert/strict";
import { BOM, blobParts, safeName } from "./download.js";
import { aabOnDesktop, buildsFor } from "./downloadBuilds.js";

test("a CSV gets a byte-order mark so Excel reads the emoji headers, and text does not", () => {
  assert.deepEqual(blobParts("a,b", "text/csv"), [BOM + "a,b"]);
  assert.deepEqual(blobParts("hello", "text/plain"), ["hello"]);
  assert.deepEqual(blobParts("{}", "application/json"), ["{}"]);
});

test("a filename the server sent cannot carry a path or odd characters", () => {
  assert.equal(safeName("rapz-takes-2026-10-18.csv"), "rapz-takes-2026-10-18.csv");
  assert.ok(!safeName("../../etc/passwd").includes("/"));
  assert.equal(safeName("", "x.txt"), "x.txt");
  assert.equal(safeName(null), "download.txt");
});

test("the .apk is offered only on an Android phone, never on a computer (Corey: take the apk off desktop)", () => {
  for (const p of ["win", "other", "ios"]) assert.ok(!buildsFor(p).some((b) => b.key === "android"), p);
  assert.ok(buildsFor("android").some((b) => b.key === "android"));
});

test("the Play bundle is shown on a computer and never on a phone, and it is the backend's signed bundle", () => {
  for (const p of ["win", "other"]) assert.equal(aabOnDesktop(p), true, p);
  for (const p of ["android", "ios"]) assert.equal(aabOnDesktop(p), false, p);
  const aab = buildsFor("win").find((b) => b.key === "android-aab");
  assert.match(aab.href, /music-connectz-backend\/releases\/download\/aab-latest\/MusicConnectZ\.aab$/);
  assert.ok(!buildsFor("ios").some((b) => b.key === "android-aab"));
});

test("the logged-out pages no longer draw the .apk tile for a computer", async () => {
  const { readFileSync } = await import("node:fs");
  for (const f of ["src/Landing.jsx", "src/auth/AuthShell.jsx"]) {
    const src = readFileSync(f, "utf8");
    assert.ok(!src.includes("alternateBuild"), f);
    assert.ok(src.includes("aabOnDesktop() && <AabLink />"), f);
  }
});
