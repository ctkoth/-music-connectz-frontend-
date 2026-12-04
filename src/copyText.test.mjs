import test from "node:test";
import assert from "node:assert/strict";
import { copyText, pieceText } from "./copyText.js";

test("uses the clipboard API when there is one", async () => {
  let got = null;
  const env = { navigator: { clipboard: { writeText: async (t) => { got = t; } } } };
  assert.equal(await copyText("hello", env), true);
  assert.equal(got, "hello");
});

test("falls back to the select-and-copy command when the clipboard API refuses", async () => {
  let selected = false, removed = false;
  const ta = { setAttribute() {}, style: {}, select() { selected = true; }, setSelectionRange() {}, remove() { removed = true; } };
  const env = {
    navigator: { clipboard: { writeText: async () => { throw new Error("denied"); } } },
    document: { body: { appendChild() {} }, createElement: () => ta, execCommand: (c) => c === "copy" },
  };
  assert.equal(await copyText("hello", env), true);
  assert.ok(selected && removed);
});

test("says false when nothing could copy, never pretends", async () => {
  assert.equal(await copyText("hello", {}), false);
  const env = { document: { body: { appendChild() {} }, createElement: () => ({ setAttribute() {}, style: {}, select() {}, remove() {} }), execCommand: () => false } };
  assert.equal(await copyText("hello", env), false);
});

test("empty text is not copied", async () => {
  const env = { navigator: { clipboard: { writeText: async () => { throw new Error("should not be called"); } } } };
  assert.equal(await copyText("", env), false);
  assert.equal(await copyText(null, env), false);
});

test("a revision copies the whole fixed song, not only the changed lines", () => {
  assert.equal(pieceText({ text: "changed line", revision: { lyrics: "whole song" } }), "whole song");
  assert.equal(pieceText({ text: "  plain  " }), "plain");
  assert.equal(pieceText(null), "");
});
