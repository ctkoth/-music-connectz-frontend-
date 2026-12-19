import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { blocksOf, buildDecorations } from "./lyricDecor.js";
import { DEFAULTS } from "./lyricStyle.js";
import { parseDict } from "./rhymes.js";

// A tiny stand-in for a ProseMirror doc: textblocks with content.size, enough for what the module reads.
const doc = (texts) => {
  let pos = 0;
  const kids = texts.map((t) => { const n = { isTextblock: true, content: { size: t.length }, textBetween: () => t, pos }; pos += t.length + 2; return n; });
  return { descendants: (fn) => kids.forEach((n) => fn(n, n.pos)) };
};
const fake = { node: (from, to, attrs) => ({ k: "node", from, to, attrs }), inline: (from, to, attrs) => ({ k: "inline", from, to, attrs }) };
const set = { create: (_d, list) => list };
const look = { sections: DEFAULTS.sections, rhymes: DEFAULTS.rhymes };

test("blocks line up with their text and start positions", () => {
  const b = blocksOf(doc(["Verse", "hello"]));
  assert.deepEqual(b.map((x) => [x.pos, x.size, x.text]), [[0, 5, "Verse"], [7, 5, "hello"]]);
});

test("blocks under a header take that part's colour; blocks before one stay plain", () => {
  const d = buildDecorations(doc(["intro line", "Verse 1", "a", "[Chorus]", "b"]), { look }, fake, set);
  assert.equal(d.length, 4);
  assert.ok(d[0].attrs.style.includes(DEFAULTS.sections.verse));
  assert.ok(d[2].attrs.style.includes(DEFAULTS.sections.chorus));
  assert.equal(d.filter((x) => x.from === 0).length, 0);
});

test("rhyming words are underlined in their family's colour, header text is not read", () => {
  const dict = parseDict(fs.readFileSync(new URL("../public/rhymes/words.txt", import.meta.url), "utf8"));
  const d = buildDecorations(doc(["Verse", "I see the light", "in the night"]), { look, dict, rhymes: true }, fake, set);
  const inl = d.filter((x) => x.k === "inline");
  assert.equal(inl.length, 2);
  assert.ok(inl.every((x) => x.attrs.style.includes(DEFAULTS.rhymes[0])));
  assert.equal(inl[0].from, 7 + 1 + "I see the ".length);
});

test("rhymes off draws no underline", () => {
  assert.equal(buildDecorations(doc(["x"]), { look, rhymes: false }, fake, set).length, 0);
});
