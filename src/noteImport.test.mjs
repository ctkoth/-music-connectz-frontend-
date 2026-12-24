import test from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { decodeText, docxToHtml, fileKind, leftLine, mdToHtml, parseXml, resultLines, textToHtml, titleFromFile, tooLong, unzip } from "./noteImport.js";

const bytes = (s) => new TextEncoder().encode(s);
const doc = (body, more = {}) => docxToHtml({ "word/document.xml": `<?xml version="1.0"?><w:document xmlns:w="x"><w:body>${body}</w:body></w:document>`, ...more });
const p = (words, pr = "") => `<w:p>${pr ? `<w:pPr>${pr}</w:pPr>` : ""}<w:r><w:t>${words}</w:t></w:r></w:p>`;

/** A real zip, small enough to build here. */
function zip(files) {
  const local = [], dir = [];
  let at = 0;
  for (const [name, text] of Object.entries(files)) {
    const n = Buffer.from(name), data = deflateRawSync(Buffer.from(text));
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(8, 8); h.writeUInt16LE(n.length, 26);
    const d = Buffer.alloc(46); d.writeUInt32LE(0x02014b50, 0); d.writeUInt16LE(8, 10); d.writeUInt32LE(data.length, 20); d.writeUInt16LE(n.length, 28); d.writeUInt32LE(at, 42);
    local.push(h, n, data); dir.push(d, n); at += 30 + n.length + data.length;
  }
  const e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(Object.keys(files).length, 10); e.writeUInt32LE(at, 16);
  return new Uint8Array(Buffer.concat([...local, ...dir, e]));
}

test("a file is known by its bytes, and one that can't be read says what to do", () => {
  assert.equal(fileKind("a.docx", zip({ x: "y" })).kind, "docx");
  assert.ok(fileKind("a.zip", zip({ x: "y" })).why);
  assert.match(fileKind("a.doc", new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 1])).why, /\.docx/);
  assert.match(fileKind("a.txt", bytes("%PDF-1.7")).why, /PDF/);
  assert.equal(fileKind("ours.doc", bytes("<!doctype html><html>")).kind, "html");
  assert.equal(fileKind("a.MD", bytes("# x")).kind, "md");
  assert.equal(fileKind("lyrics.txt", bytes("x")).kind, "text");
  assert.ok(fileKind("song.mp3", new Uint8Array([1, 0, 2, 0])).why);
  assert.ok(fileKind("a.txt", new Uint8Array()).why);
});

test("text keeps every line and every gap, and is never read as code", () => {
  assert.equal(textToHtml("one\r\n\r\n<b>two\n"), "<p>one</p><p></p><p>&lt;b&gt;two</p>");
});

test("older encodings read as words", () => {
  assert.equal(decodeText(new Uint8Array([0xff, 0xfe, 0x68, 0, 0x69, 0])).replace("\ufeff", ""), "hi");
  assert.equal(decodeText(new Uint8Array([0x63, 0x61, 0x66, 0xe9])), "café");
});

test("markdown: nesting, tasks, links and the lyric line break", () => {
  const { html, left } = mdToHtml("# T\n\na\nb\n\nc\n\n- x\n  - y\n- [x] z\n\n![p](u.png)");
  assert.ok(html.startsWith("<h1>T</h1><p>a</p><p>b</p><p></p><p>c</p><ul><li><p>x</p><ul><li><p>y</p></li></ul></li></ul><ul data-type=\"taskList\">"), html);
  assert.equal(left.pictures, 1);
  assert.equal(mdToHtml("snake_case_name and 2 * 3 * 4").html, "<p>snake_case_name and 2 * 3 * 4</p>");
  assert.equal(mdToHtml("**bold** \\*not\\* `<i>`").html, "<p><strong>bold</strong> *not* <code>&lt;i&gt;</code></p>");
  assert.equal(mdToHtml("<script>x</script>").html, "<p>&lt;script&gt;x&lt;/script&gt;</p>");
  assert.equal(mdToHtml("| a | b |\n|---|---|\n| 1 \\| 2 | 3 |").html.match(/<td>/g).length, 2);
  assert.equal(mdToHtml("a | b\nc").html, "<p>a | b</p><p>c</p>");
});

test("a list that starts deep or falls back still closes every list it opened", () => {
  const { html } = mdToHtml("    - a\n        - b\n- c\n1. d");
  for (const t of ["ul", "ol", "li"]) assert.equal(html.split(`<${t}>`).length, html.split(`</${t}>`).length, t + html);
  assert.equal((html.match(/<p>/g) || []).length, 4);
});

test("word: headings by the style's name whatever language Word ran in", () => {
  const styles = '<w:styles><w:style w:styleId="berschrift2"><w:name w:val="heading 2"/></w:style><w:style w:styleId="Mine"><w:name w:val="Mine"/><w:basedOn w:val="berschrift2"/></w:style></w:styles>';
  assert.equal(doc(p("Hi", '<w:pStyle w:val="berschrift2"/>') + p("Yo", '<w:pStyle w:val="Mine"/>'), { "word/styles.xml": styles }).html, "<h2>Hi</h2><h2>Yo</h2>");
});

test("word: bold can be switched off, tracked deletions are gone and additions are in", () => {
  assert.equal(doc('<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>a</w:t></w:r><w:r><w:rPr><w:b w:val="0"/></w:rPr><w:t>b</w:t></w:r></w:p>').html, "<p><strong>a</strong>b</p>");
  assert.equal(doc('<w:p><w:del><w:r><w:delText>old</w:delText></w:r></w:del><w:ins><w:r><w:t>new &amp; <![CDATA[x<y]]></w:t></w:r></w:ins></w:p>').html, "<p>new &amp; x&lt;y</p>");
});

test("word: black ink is the page's own, a chosen colour is kept", () => {
  const c = (v) => doc(`<w:p><w:r><w:rPr><w:color w:val="${v}"/></w:rPr><w:t>a</w:t></w:r></w:p>`).html;
  assert.equal(c("000000"), "<p>a</p>");
  assert.equal(c("auto"), "<p>a</p>");
  assert.match(c("FF0000"), /color:#FF0000/);
});

test("word: what a note can't hold is counted once", () => {
  const box = "<w:r><mc:AlternateContent><mc:Choice><w:drawing><w:txbxContent>x</w:txbxContent></w:drawing></mc:Choice><mc:Fallback><w:pict><w:txbxContent>x</w:txbxContent></w:pict></mc:Fallback></mc:AlternateContent></w:r>";
  const { left } = doc(`<w:p><w:r><w:drawing/></w:r>${box}<w:r><w:footnoteReference/></w:r></w:p>`);
  assert.deepEqual(left, { pictures: 1, boxes: 1, footnotes: 1, comments: 0 });
  assert.equal(leftLine(left), "1 picture, 1 text box and 1 footnote");
  assert.throws(() => docxToHtml({}), /no document/);
});

test("a zip gives the parts asked for, and a damaged one says so", async () => {
  assert.deepEqual(await unzip(zip({ "a.xml": "<a/>", "b.xml": "no" }), ["a.xml"]), { "a.xml": "<a/>" });
  await assert.rejects(unzip(bytes("PK not really a zip at all, honest"), ["a"]), /damaged/);
  const cut = zip({ "a.xml": "x".repeat(500) }); cut[35] = 0xff;
  await assert.rejects(unzip(cut, ["a.xml"]), /damaged/);
});

test("a file that unpacks to something enormous stops", async () => {
  await assert.rejects(unzip(zip({ "a.xml": "a".repeat(41_000_000) }), ["a.xml"]), /too long/);
});

test("xml entities a document makes up are never expanded", () => {
  assert.equal(parseXml('<!DOCTYPE a [<!ENTITY z "boom">]><a>&z;&#65;</a>').c.find((k) => k.n === "a").c[0].t, "&z;A");
});

test("names, size and the report", () => {
  assert.equal(titleFromFile("C:\\x\\My  song.v2.docx"), "My song.v2");
  assert.equal(titleFromFile(".docx"), "Imported note");
  assert.equal(tooLong({ text: "é".repeat(170_000) }), true);
  assert.equal(tooLong({ text: "e".repeat(170_000) }), false);
  const lines = resultLines({ done: [{ name: "A", left: { pictures: 2 } }], failed: [{ file: "b.pdf", why: "it's a PDF." }], over: 3 });
  assert.equal(lines.length, 4);
  assert.match(lines[1], /2 pictures didn't come in\. You can add/);
});
