// Builds public/rhymes/words.txt — the pronouncing dictionary the rhyme pad and rhyme finder read on the device.
//
//   node tools/build-rhyme-dict.mjs <cmudict.dict> <scowl final/ directory>
//
// Sources (both permissive, both notices shipped in public/licenses/):
//   - CMU Pronouncing Dictionary (cmusphinx/cmudict, BSD-style): how each word is SAID — what makes two words rhyme.
//   - SCOWL word lists (Kevin Atkinson, permission to use/copy/modify/sell with the notice): how COMMON each word is, by the
//     size level of the smallest list that holds it (10 = the most common words … 95 = rare). cmudict has no frequencies, and
//     without this a rhyme list buries "night" under surnames. A word in no list (names, oddities) gets level 9 and is shown
//     only when the member asks for rarer words.
//
// Format, one word per line:  word<space>level<space>phones
//   level: 1..8 for SCOWL 10,20,35,40,50,55,60,70; 9 for anything else.
//   phones: a vowel is an UPPERCASE letter plus its stress digit (0 none, 1 primary, 2 secondary); a consonant is one
//   lowercase letter. The two tables below are the code, and src/rhymes.js holds the same tables (a test reads both).
// Only the first pronunciation of a word is kept ("word(2)" lines are dropped), which is the size/accuracy trade: a word
// said two ways rhymes on its first. Words with digits or odd characters are dropped.
import fs from "node:fs";
import path from "node:path";

export const VOWELS = ["AA", "AE", "AH", "AO", "AW", "AY", "EH", "ER", "EY", "IH", "IY", "OW", "OY", "UH", "UW"];
export const CONSONANTS = ["B", "CH", "D", "DH", "F", "G", "HH", "JH", "K", "L", "M", "N", "NG", "P", "R", "S", "SH", "T", "TH", "V", "W", "Y", "Z", "ZH"];
const LEVELS = [10, 20, 35, 40, 50, 55, 60, 70];

const [dictPath, scowlDir] = process.argv.slice(2);
if (!dictPath || !scowlDir) {
  console.error("usage: node tools/build-rhyme-dict.mjs <cmudict.dict> <scowl final/ dir>");
  process.exit(2);
}

const level = new Map();
LEVELS.forEach((size, i) => {
  for (const kind of ["english-words", "american-words"]) {
    const f = path.join(scowlDir, `${kind}.${size}`);
    if (!fs.existsSync(f)) continue;
    for (const raw of fs.readFileSync(f, "latin1").split("\n")) {
      const w = raw.trim().toLowerCase();
      if (w && !level.has(w)) level.set(w, i + 1);
    }
  }
});

const code = (ph) => {
  const m = /^([A-Z]+)([012])?$/.exec(ph);
  if (!m) return null;
  const v = VOWELS.indexOf(m[1]);
  if (v >= 0) return String.fromCharCode(65 + v) + (m[2] ?? "0");
  const c = CONSONANTS.indexOf(m[1]);
  return c >= 0 ? String.fromCharCode(97 + c) : null;
};

const out = [];
let dropped = 0;
for (const line of fs.readFileSync(dictPath, "utf8").split("\n")) {
  const t = line.replace(/#.*/, "").trim();
  if (!t) continue;
  const [word, ...phones] = t.split(/\s+/);
  if (/\(\d+\)$/.test(word) || !/^[a-z][a-z']*$/.test(word)) { dropped++; continue; }
  const c = phones.map(code);
  if (c.some((x) => x == null)) { dropped++; continue; }
  out.push(`${word} ${level.get(word) || 9} ${c.join("")}`);
}
const dest = path.resolve("public/rhymes/words.txt");
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, `${out.join("\n")}\n`);
console.log(`${out.length} words (${dropped} dropped) -> ${dest} (${(fs.statSync(dest).size / 1e6).toFixed(2)} MB)`);
