import test from "node:test";
import assert from "node:assert/strict";
import { cleanHref, allowedUri, tableSize, canAddRow, canAddCol, TABLE_MAX_ROWS, TABLE_MAX_COLS } from "./noteInsert.js";

test("links: web and mail addresses pass, everything else is refused", () => {
  assert.equal(cleanHref("https://example.com/a?b=1"), "https://example.com/a?b=1");
  assert.equal(cleanHref("example.com"), "https://example.com");
  assert.equal(cleanHref("me@band.com"), "mailto:me@band.com");
  for (const bad of ["javascript:alert(1)", "JaVaScRiPt:x", "data:text/html,hi", "vbscript:x", "file:///etc/passwd", "", "   ", "not a link", "https://a b.com", "<x>", "mailto:nope", "https://nodot"]) {
    assert.equal(cleanHref(bad), "", bad);
    assert.equal(allowedUri(bad), false, bad);
  }
});
test("tables: sizes are whole numbers inside the bounds", () => {
  assert.deepEqual(tableSize(2, 4), { rows: 2, cols: 4 });
  assert.deepEqual(tableSize(99, 99), { rows: TABLE_MAX_ROWS, cols: TABLE_MAX_COLS });
  assert.deepEqual(tableSize("x", -1), { rows: 3, cols: 3 });
  assert.deepEqual(tableSize(2.9, 0), { rows: 2, cols: 3 });
  assert.equal(canAddRow(TABLE_MAX_ROWS), false); assert.equal(canAddRow(2), true);
  assert.equal(canAddCol(TABLE_MAX_COLS), false); assert.equal(canAddCol(2), true);
});

import { cleanImageSrc, imageProblem, cleanAlt, IMAGE_ALT_MAX } from "./noteInsert.js";
test("images: only our own uploads are shown", () => {
  assert.equal(cleanImageSrc("https://admin.musicconnectz.net/api/economy/media/12/pic.png"), "https://admin.musicconnectz.net/api/economy/media/12/pic.png");
  assert.equal(cleanImageSrc("/api/economy/media/3/a.jpg"), "/api/economy/media/3/a.jpg");
  for (const bad of ["", "data:image/png;base64,AAAA", "https://evil.example/pixel.gif", "javascript:x", "https://x.net/api/economy/media/12/pic.png?track=1", "/api/economy/media/x/a.png", "https://x.net/api/economy/media/12/"]) assert.equal(cleanImageSrc(bad), "", bad);
});
test("images: file checks and alt text", () => {
  assert.equal(imageProblem({ type: "image/png", size: 10 }), "");
  assert.match(imageProblem({ type: "image/svg+xml", size: 10 }), /PNG/);
  assert.match(imageProblem({ type: "image/png", size: 0 }), /empty/);
  assert.match(imageProblem(null), /Pick/);
  assert.equal(cleanAlt("  a \n b  "), "a b");
  assert.equal(cleanAlt("x".repeat(500)).length, IMAGE_ALT_MAX);
});
