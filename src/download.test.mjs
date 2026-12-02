import test from "node:test";
import assert from "node:assert/strict";
import { BOM, blobParts, safeName } from "./download.js";
import { alternateFor, alternateLine } from "./downloadBuilds.js";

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

test("anyone on a computer is offered the Android file; an Android phone has it already and an iPhone cannot install it", () => {
  for (const p of ["win", "other"]) assert.equal(alternateFor(p)?.key, "android", p);
  assert.equal(alternateFor("android"), null);
  assert.equal(alternateFor("ios"), null);
  assert.match(alternateFor("win").href, /\.apk$/);
});

test("on a computer the link says it is for moving to a phone", () => {
  assert.match(alternateLine("win"), /Want it on your phone/);
  assert.match(alternateLine("android"), /On Android/);
});

test("the logged-out pages draw the Android file as a tile like the .exe, not a small link", async () => {
  const { readFileSync } = await import("node:fs");
  for (const f of ["src/Landing.jsx", "src/auth/AuthShell.jsx"]) {
    const src = readFileSync(f, "utf8");
    assert.ok(src.includes("<DownloadTile build={alternateBuild()}"), f);
    assert.ok(!src.includes("alternateLine"), `${f} no longer uses the small link`);
  }
});
