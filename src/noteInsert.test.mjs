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

import { cleanWidth, cleanAlign, typedLine, plainPicture, pickPictures, isPicturePaste, noteIsEmpty, PICTURES_AT_ONCE } from "./noteInsert.js";
import { exportHtml } from "./notes.js";
test("pictures: only our widths and sides; anything else is the plain full-width picture", () => {
  assert.equal(cleanWidth("50%"), 50); assert.equal(cleanWidth(25), 25);
  for (const bad of ["", null, "33%", 9999, "50px", "x"]) assert.equal(cleanWidth(bad), 100, String(bad));
  assert.equal(cleanAlign("Center"), "center");
  for (const bad of ["", null, "justify", "center;color:red"]) assert.equal(cleanAlign(bad), "left", String(bad));
  assert.equal(plainPicture({ width: 100, align: "left", caption: "  " }), true);
  assert.equal(plainPicture({}), true);
  for (const a of [{ width: 50 }, { align: "right" }, { caption: "The loft" }]) assert.equal(plainPicture(a), false);
});
test("pictures: a caption being typed keeps its trailing space and stays one bounded line", () => {
  assert.equal(typedLine("the \n loft "), "the loft ");
  assert.equal(typedLine("x".repeat(900)).length, IMAGE_ALT_MAX);
});
test("pictures: a paste or drop takes pictures, says what it left out and is bounded", () => {
  const png = { type: "image/png", size: 5 };
  assert.deepEqual(pickPictures([png]), { pictures: [png], note: "" });
  const mixed = pickPictures([png, { type: "application/pdf", size: 5 }]);
  assert.equal(mixed.pictures.length, 1); assert.match(mixed.note, /1 file was left out/);
  const many = pickPictures(Array(PICTURES_AT_ONCE + 2).fill(png));
  assert.equal(many.pictures.length, PICTURES_AT_ONCE); assert.match(many.note, /2 left out/);
  assert.deepEqual(pickPictures(null), { pictures: [], note: "" });
});
test("pictures: a paste that carries words is a paste of words", () => {
  assert.equal(isPicturePaste(["Files"], 1), true);
  assert.equal(isPicturePaste(["text/html", "Files"], 1), false);
  assert.equal(isPicturePaste(["text/plain"], 0), false);
});
test("a note that is only a picture is not an empty note", () => {
  assert.equal(noteIsEmpty({ title: "", text: "", html: '<img src="/api/economy/media/1/a.png">' }), false);
  assert.equal(noteIsEmpty({ title: " ", text: "\n", html: "<p></p>" }), true);
  assert.equal(noteIsEmpty(null), true);
});
test("Word gets an aligned block and a caption line, not a <figure>", () => {
  const out = exportHtml('<p>a</p><figure data-note-picture="" data-align="center" style="text-align:center"><img src="/x" width="50%"><figcaption>The loft</figcaption></figure><p>b</p>');
  assert.ok(!/figure|figcaption/.test(out)); assert.match(out, /<div align="center"/); assert.match(out, /<p align="center"[^>]*>The loft<\/p>/);
  assert.match(out, /^<p>a<\/p>/); assert.match(out, /<p>b<\/p>$/);
});
