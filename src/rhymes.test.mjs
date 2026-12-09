import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { CONSONANTS, VOWELS, analyze, decode, findRhymes, guessSyllables, keysOf, lookup, parseDict } from "./rhymes.js";

const dict = parseDict(fs.readFileSync(new URL("../public/rhymes/words.txt", import.meta.url), "utf8"));
const words = (list) => list.map((r) => r.word);

test("the packing table here is the build tool's table", () => {
  const tool = fs.readFileSync(new URL("../tools/build-rhyme-dict.mjs", import.meta.url), "utf8");
  assert.ok(tool.includes(JSON.stringify(VOWELS).replace(/,/g, ", ")), "vowels");
  assert.ok(tool.includes(JSON.stringify(CONSONANTS).replace(/,/g, ", ")), "consonants");
  assert.deepEqual(decode(dict.get("night").code), ["N", "AY1", "T"]);
});

test("perfect rhymes share the sounds from the last stressed vowel", () => {
  const r = findRhymes(dict, "night");
  assert.equal(r.known, true);
  for (const w of ["fight", "light", "right", "tonight"]) assert.ok(words(r.perfect).includes(w), w);
  assert.ok(!words(r.perfect).includes("night"));
  assert.equal(keysOf(lookup(dict, "nation").phones).perfect, keysOf(lookup(dict, "station").phones).perfect);
});

test("near rhymes are slant: same vowel, last sound of the same family", () => {
  const r = findRhymes(dict, "time");
  assert.ok(words(r.near).includes("line"));
  assert.ok(!words(r.near).includes("rhyme"), "a perfect rhyme is not listed as near");
  assert.ok(words(r.perfect).includes("rhyme"));
  assert.ok(!words(r.near).includes("ride"), "a stop is not a nasal");
});

test("multisyllabic rhymes match the vowels, and a phrase works", () => {
  const lyr = findRhymes(dict, "lyrical", { limit: 500 });
  assert.ok(words([...lyr.perfect, ...lyr.near, ...lyr.multi]).includes("miracle"), "the lazy vowel makes these a rhyme");
  assert.ok(lyr.multi.length > 0);
  const tail = (w) => keysOf(lookup(dict, w).phones).vowels.slice(-3).join(" ");
  for (const r of lyr.multi) assert.equal(tail(r.word), tail("lyrical"), r.word);
  const phrase = findRhymes(dict, "hot sauce", { limit: 1000, rare: true });
  assert.equal(phrase.syllables, 2);
  assert.ok([...phrase.perfect, ...phrase.near, ...phrase.multi].length > 0);
});

test("common words come before names and rare ones, which wait for rare=true", () => {
  const r = findRhymes(dict, "night");
  assert.ok(r.perfect.every((x) => x.level <= 8));
  assert.ok(r.perfect[0].level <= r.perfect[r.perfect.length - 1].level);
  assert.ok(findRhymes(dict, "night", { rare: true, limit: 5000 }).perfect.some((x) => x.level === 9));
});

test("a word the dictionary lacks is guessed and says so", () => {
  const r = findRhymes(dict, "skrrtsplat");
  assert.deepEqual(r.unknown, ["skrrtsplat"]);
  assert.equal(r.known, false);
  assert.equal(guessSyllables("dissin"), 2);
  assert.equal(guessSyllables("cake"), 1);
  assert.equal(lookup(dict, "runnin'").guessed, false, "an apostrophe ending is read as -ing");
});

test("the pad counts syllables per line and colours families that occur twice", () => {
  const a = analyze(dict, "I stay up late at night\nI keep my mind on what is right\nzorbflux and blorpflux");
  assert.equal(a.lines[0].syllables, 6);
  assert.equal(a.lines[0].guessed, false);
  const fam = (li, i) => a.lines[li].words[i].family;
  assert.ok(fam(0, 5) >= 0 && fam(0, 5) === fam(1, 7), "night / right share a family");
  assert.equal(a.lines[2].guessed, true);
  assert.ok(fam(2, 0) >= 0 && fam(2, 0) === fam(2, 2), "two guessed words spelt alike join each other");
  assert.notEqual(fam(2, 0), fam(0, 5));
  const words0 = a.lines[1].words.map((w) => w.key);
  assert.equal(words0[0], "", "a function word mid-line is not coloured");
});

test("the finder answers in reasonable time on a phone-sized budget", () => {
  const t = performance.now();
  findRhymes(dict, "pressure");
  findRhymes(dict, "pressure");
  assert.ok(performance.now() - t < 3000, `${Math.round(performance.now() - t)}ms`);
});

test("a note's rhyme sets and line endings, newest ending first", async () => {
  const { noteRhymes } = await import("./rhymes.js");
  const a = { families: [{}], lines: [
    { text: "the cat", words: [{ start: 4, end: 7, family: 0 }] },
    { text: "a Hat", words: [{ start: 2, end: 5, family: 0 }] },
  ] };
  assert.deepEqual(noteRhymes(a), { sets: [["cat", "Hat"]], ends: ["Hat", "cat"] });
});
