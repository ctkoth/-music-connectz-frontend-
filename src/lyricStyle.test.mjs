import test from "node:test";
import assert from "node:assert/strict";
import { cleanFmt, fmtCss, DEFAULTS, SIZE, canPickColors, cleanPrefs, cleanSize, effective, headerOf, isCustom, sectionsOf, tint } from "./lyricStyle.js";

test("header lines are found, lyrics that merely contain the word are not", () => {
  for (const [l, k] of [["[Verse 1]", "verse"], ["(Chorus x2)", "chorus"], ["Bridge:", "bridge"], ["INTRO", "intro"],
    ["Outro", "outro"], ["[Verse 2 - Ty]", "verse"], ["Verses", "verse"], ["Hook", "chorus"], ["[Hook]", "chorus"], ["Chorus 2:", "chorus"]]) assert.equal(headerOf(l), k, l);
  for (const l of ["I walk the bridge tonight", "the chorus sings", "verse me up", "", "Intro to my life"]) assert.equal(headerOf(l), null, l);
});

test("a header sets the part until the next one; lines before any header have none", () => {
  const r = sectionsOf(["la la", "[Verse]", "a", "b", "[Chorus]", "c"]);
  assert.deepEqual(r.map((x) => x.section), [null, "verse", "verse", "verse", "chorus", "chorus"]);
  assert.deepEqual(r.map((x) => x.header), [false, true, false, false, true, false]);
});

test("junk never refuses: it becomes the default for that slot", () => {
  const p = cleanPrefs({ size: "huge", sections: { verse: "red", chorus: "#ABCDEF", nope: "#000000" }, rhymes: ["#123456", 5, "#12"] });
  assert.equal(p.size, SIZE.def);
  assert.equal(p.sections.verse, DEFAULTS.sections.verse);
  assert.equal(p.sections.chorus, "#abcdef");
  assert.equal(p.rhymes[0], "#123456");
  assert.equal(p.rhymes[1], DEFAULTS.rhymes[1]);
  assert.equal(p.rhymes.length, 8);
  assert.equal("nope" in p.sections, false);
  assert.deepEqual(cleanPrefs(null), cleanPrefs({}));
});

test("the size is bounded and whole", () => {
  assert.equal(cleanSize(3), SIZE.min);
  assert.equal(cleanSize(99), SIZE.max);
  assert.equal(cleanSize(17.6), 18);
});

test("only the paid plans pick colours; Free keeps the default look and the size", () => {
  const mine = cleanPrefs({ size: 20, sections: { verse: "#111111" }, rhymes: ["#222222"] });
  assert.equal(effective(mine, "free").sections.verse, DEFAULTS.sections.verse);
  assert.equal(effective(mine, "free").rhymes[0], DEFAULTS.rhymes[0]);
  assert.equal(effective(mine, "free").size, 20);
  assert.equal(effective(mine, "premium").sections.verse, "#111111");
  assert.equal(effective(mine, "statz").rhymes[0], "#222222");
  assert.equal(effective(mine, undefined).sections.verse, DEFAULTS.sections.verse);
  assert.equal(canPickColors("free"), false);
  assert.equal(canPickColors("premium"), true);
});

test("a lapsed pick is kept, not erased, and custom is detected", () => {
  const mine = cleanPrefs({ sections: { verse: "#111111" } });
  assert.equal(isCustom(mine), true);
  assert.equal(isCustom({}), false);
  assert.equal(cleanPrefs(mine).sections.verse, "#111111");
});

test("tint is a real rgba", () => {
  assert.equal(tint("#ff0000", 0.5), "rgba(255, 0, 0, 0.5)");
  assert.equal(tint("junk", 0.1), "rgba(255, 255, 255, 0.1)");
});

test("bold and italic are kept per part and rhyme, junk dropped, and only paid plans see them", () => {
  assert.deepEqual(cleanFmt({ verse: "ib", r3: "i", nope: "b", chorus: "x", bridge: 5 }), { verse: "bi", r3: "i" });
  assert.equal(fmtCss({ verse: "bi" }, "verse"), "font-weight:700;font-style:italic;");
  assert.equal(fmtCss({}, "verse"), "");
  const mine = cleanPrefs({ fmt: { verse: "b" } });
  assert.equal(isCustom(mine), true);
  assert.deepEqual(effective(mine, "free").fmt, {});
  assert.deepEqual(effective(mine, "premium").fmt, { verse: "b" });
});
