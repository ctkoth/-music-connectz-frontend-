// Rhymes on the device: the rhyme pad's colours, its syllable counts and the rhyme finder. Pure, so it runs under plain node.
//
// What makes two words rhyme is how they are SAID, so this reads the CMU Pronouncing Dictionary, packed by
// tools/build-rhyme-dict.mjs into public/rhymes/words.txt (word, a commonness level from SCOWL, the phones). Nothing is
// sent anywhere and nothing is charged.
//
// A word the dictionary does not have (slang, a new name, a typo) is GUESSED from its spelling, and everything built on a
// guess says so: a guessed syllable count reads "~", a guessed word is marked. A guess is never presented as a reading.
//
// The three kinds of rhyme, and the rule for each:
//   perfect — the same sounds from the last stressed vowel to the end ("night" / "fight", "nation" / "station").
//   near    — the same vowels over that span, and the last sound in the same family (both stops, both nasals…), but not
//             perfect ("time" / "line", "cake" / "fate"). What most lyrics actually use.
//   multi   — the same vowels across the last two or three syllables, consonants free ("lyrical" / "miracle"): the
//             multisyllabic rhyme rap is built on. A phrase works too ("hot sauce" / "lost cause").

export const VOWELS = ["AA", "AE", "AH", "AO", "AW", "AY", "EH", "ER", "EY", "IH", "IY", "OW", "OY", "UH", "UW"];
export const CONSONANTS = ["B", "CH", "D", "DH", "F", "G", "HH", "JH", "K", "L", "M", "N", "NG", "P", "R", "S", "SH", "T", "TH", "V", "W", "Y", "Z", "ZH"];
export const SCOWL_LEVELS = [10, 20, 35, 40, 50, 55, 60, 70];   // level 1..8 in the file; 9 = in no list (names, rare words)
export const COMMON_MAX = 8;                                   // shown by default; 9 waits for "rarer words and names"

// The last sound's family, for a near rhyme: voicing and exact place may differ, the manner may not.
const FAMILY = {
  P: "stop", B: "stop", T: "stop", D: "stop", K: "stop", G: "stop",
  M: "nasal", N: "nasal", NG: "nasal",
  F: "fric", V: "fric", TH: "fric", DH: "fric", S: "fric", Z: "fric", SH: "fric", ZH: "fric", HH: "fric",
  CH: "affr", JH: "affr", L: "liquid", R: "liquid", W: "glide", Y: "glide",
};

/** "B" | "AY1" … from the packed code. */
export function decode(code) {
  const out = [];
  for (let i = 0; i < code.length; i++) {
    const ch = code.charCodeAt(i);
    if (ch >= 65 && ch <= 90) { out.push(VOWELS[ch - 65] + code[i + 1]); i++; } else out.push(CONSONANTS[ch - 97]);
  }
  return out;
}

const isVowel = (p) => /\d$/.test(p);
// An unstressed AH / IH / EH / UH is the same lazy vowel in speech (the "i" of "lyrical" and the "a" of "miracle"), so a
// rhyme treats them as one: "@". A stressed vowel keeps its name.
const REDUCES = new Set(["AH", "IH", "EH", "UH"]);
const bare = (p) => { const v = p.replace(/\d$/, ""); return p.endsWith("0") && REDUCES.has(v) ? "@" : v; };
const VOWEL_NAMES = new Set([...VOWELS, "@"]);

export function syllablesOf(phones) { return phones.filter(isVowel).length; }

/** Index of the vowel a rhyme starts on: the last stressed one, else the last vowel. -1 when there is none. */
function rhymeStart(phones) {
  let last = -1;
  for (let i = phones.length - 1; i >= 0; i--) {
    if (!isVowel(phones[i])) continue;
    if (last < 0) last = i;
    if (/[12]$/.test(phones[i])) return i;
  }
  return last;
}

/** The keys a pronunciation rhymes on. */
export function keysOf(phones) {
  const s = rhymeStart(phones);
  if (s < 0) return { perfect: "", near: "", vowels: [] };
  const span = phones.slice(s).map(bare);
  const vowels = phones.filter(isVowel).map(bare);
  const end = span[span.length - 1];
  const tail = VOWEL_NAMES.has(end) ? "open" : (FAMILY[end] || end);
  return { perfect: span.join(" "), near: `${span.filter((p) => VOWEL_NAMES.has(p)).join(" ")}|${tail}`, vowels };
}

/** words.txt -> Map(word -> {level, phones}). One pass, phones decoded lazily (a Map of 125k strings, not arrays). */
export function parseDict(text) {
  const map = new Map();
  for (const line of String(text || "").split("\n")) {
    const a = line.indexOf(" ");
    if (a < 1) continue;
    const b = line.indexOf(" ", a + 1);
    map.set(line.slice(0, a), { level: Number(line.slice(a + 1, b)) || 9, code: line.slice(b + 1).trim() });
  }
  return map;
}

// ---- Guessing a word the dictionary does not have ---------------------------------------------------------------------

/** Syllables from spelling: groups of vowels, a silent final "e" dropped, never below 1. An estimate and labelled one. */
export function guessSyllables(word) {
  const w = String(word || "").toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  let n = (w.match(/[aeiouy]+/g) || []).length;
  if (/[^aeiouy]e$/.test(w) && !/[^aeiouy]le$/.test(w) && n > 1) n--;
  return Math.max(1, n);
}

/** A spelling rhyme key: the last vowel group and what follows it ("dissin" -> "in"). */
export function guessKey(word) {
  const w = String(word || "").toLowerCase().replace(/[^a-z]/g, "").replace(/e$/, "");
  const m = /[aeiouy]+[^aeiouy]*$/.exec(w);
  return m ? `~${m[0]}` : "";
}

// ---- Words in text ------------------------------------------------------------------------------------------------------

const WORD = /[A-Za-z][A-Za-z']*/g;
// "runnin'" is said like "running": read the dropped g BEFORE the apostrophes are trimmed.
const norm = (w) => w.toLowerCase().replace(/in'$/, "ing").replace(/^'+|'+$/g, "");

/** {phones, level, guessed} for one word, from the dictionary or, failing that, its spelling. */
export function lookup(dict, word) {
  const w = norm(word);
  const hit = dict?.get(w) || dict?.get(w.replace(/'s$/, "")) || null;
  if (hit) return { word: w, phones: decode(hit.code), level: hit.level, guessed: false };
  return { word: w, phones: null, level: 9, guessed: true };
}

// Short function words colour everything if they are allowed to; they only count at the END of a line, where a rhyme on
// "me" / "free" is meant.
const STOP = new Set(("a an the and or but if of to in on at by for with from as is are was were be been am i me my you your he " +
  "him his she her it its we us our they them their this that these those so not no do does did have has had will would can " +
  "could just than then there here what who how when where").split(" "));

/**
 * Lines of text -> [{text, syllables, guessed, words: [{start, end, key, guessed}]}] and the rhyme families found.
 * `mode` "perfect" colours only perfect rhymes; "near" also joins slant rhymes. A family is a key on two or more words;
 * families are numbered by where they first appear (the screen colours the first 8 and underlines the rest — a palette
 * is never cycled, so two families never share a colour).
 */
export function analyze(dict, text, mode = "perfect") {
  const lines = String(text || "").split("\n");
  const out = [];
  const count = new Map();
  for (const line of lines) {
    const words = [];
    let syl = 0;
    let guessed = false;
    const all = [...line.matchAll(WORD)];
    all.forEach((m, i) => {
      const info = lookup(dict, m[0]);
      const isEnd = i === all.length - 1;
      let key = "";
      if (info.phones) {
        const k = keysOf(info.phones);
        key = mode === "near" ? k.near : k.perfect;
        syl += syllablesOf(info.phones);
      } else {
        key = guessKey(m[0]);
        syl += guessSyllables(m[0]);
        guessed = true;
      }
      if (!isEnd && STOP.has(info.word)) key = "";
      words.push({ start: m.index, end: m.index + m[0].length, key, guessed: info.guessed });
      if (key) count.set(key, (count.get(key) || 0) + 1);
    });
    out.push({ text: line, syllables: syl, guessed, words });
  }
  // A guessed key and a dictionary key never meet (letters are not sounds), so a guess only ever joins other guesses —
  // which is the honest version: two slang words spelt alike probably rhyme; a slang word and a real one, we can't say.
  const families = [];
  const order = new Map();
  for (const l of out) {
    for (const w of l.words) {
      if (!w.key || count.get(w.key) < 2) { w.family = -1; continue; }
      if (!order.has(w.key)) { order.set(w.key, families.length); families.push({ key: w.key, count: count.get(w.key) }); }
      w.family = order.get(w.key);
    }
  }
  return { lines: out, families };
}

// ---- The finder ---------------------------------------------------------------------------------------------------------

const rank = (q) => (a, b) => a.level - b.level || Math.abs(a.syllables - q) - Math.abs(b.syllables - q) || a.word.localeCompare(b.word);

/**
 * Rhymes for a word or a short phrase. -> {known, syllables, perfect, near, multi, unknown: [words not in the dictionary]}.
 * Each list is [{word, syllables, level}] best first: common words before rare ones, then closest in length. `rare` also
 * returns level-9 words (names and the long tail). A phrase is read word by word and joined, so "hot sauce" finds "lost cause".
 */
export function findRhymes(dict, query, { limit = 60, rare = false } = {}) {
  const parts = String(query || "").match(WORD) || [];
  const empty = { known: false, syllables: 0, perfect: [], near: [], multi: [], unknown: [] };
  if (!parts.length || !dict) return empty;
  const looked = parts.map((p) => lookup(dict, p));
  const unknown = looked.filter((x) => !x.phones).map((x) => x.word);
  if (unknown.length) return { ...empty, unknown, syllables: parts.reduce((n, p) => n + guessSyllables(p), 0) };
  const phones = looked.flatMap((x) => x.phones);
  const k = keysOf(phones);
  const syl = syllablesOf(phones);
  const self = new Set(looked.map((x) => x.word));
  const multiN = Math.min(3, syl);
  const multiKey = syl >= 2 ? k.vowels.slice(-multiN).join(" ") : "";
  const perfect = [];
  const near = [];
  const multi = [];
  for (const [word, e] of dict) {
    if (self.has(word) || (!rare && e.level > COMMON_MAX)) continue;
    const p = decode(e.code);
    const kk = keysOf(p);
    const row = { word, syllables: syllablesOf(p), level: e.level };
    if (kk.perfect && kk.perfect === k.perfect) perfect.push(row);
    else if (kk.near && kk.near === k.near) near.push(row);
    else if (multiKey && kk.vowels.length >= multiN && kk.vowels.slice(-multiN).join(" ") === multiKey) multi.push(row);
  }
  const by = rank(syl);
  return { known: true, syllables: syl, unknown: [],
           perfect: perfect.sort(by).slice(0, limit), near: near.sort(by).slice(0, limit), multi: multi.sort(by).slice(0, limit) };
}

/** From an `analyze` result: the rhyme sets already written, and each line's last word (newest first, no repeats). */
export function noteRhymes(a) {
  const sets = a.families.map(() => new Map());
  const ends = new Map();
  for (const l of a.lines) {
    for (const w of l.words) if (w.family >= 0) {
      const word = l.text.slice(w.start, w.end);
      sets[w.family].set(word.toLowerCase(), word);
    }
    const last = l.words[l.words.length - 1];
    if (last) {
      const word = l.text.slice(last.start, last.end);
      ends.delete(word.toLowerCase());
      ends.set(word.toLowerCase(), word);
    }
  }
  return { sets: sets.map((m) => [...m.values()]), ends: [...ends.values()].reverse() };
}
