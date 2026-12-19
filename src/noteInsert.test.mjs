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
