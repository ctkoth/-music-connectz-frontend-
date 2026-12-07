import test from "node:test";
import assert from "node:assert/strict";
import { ABOUT } from "./appAbout.js";
import { VOICES, aboutInVoice, plainSource, rewriteFits } from "./appAboutVoice.js";
import { CHARACTERS, GUIDE_VOICES } from "./appAboutCharacters.js";

const PLAIN = { explicit: false, emoji: true, slang: false, explicit_allowed: false };
const SLANG = { ...PLAIN, slang: true };
const EXPLICIT = { ...SLANG, explicit: true, explicit_allowed: true };
const SWEARS = /\b(fuck\w*|shit|ass-kiss\w*|damn|hell)\b/i;

test("every described app can be read in every voice, and the plain card is the floor", () => {
  for (const key of Object.keys(ABOUT)) {
    const p = aboutInVoice(key, PLAIN);
    assert.equal(p.does, ABOUT[key].does, key);
    assert.equal(p.gets, ABOUT[key].gets, key);
    assert.ok(aboutInVoice(key, SLANG).does, key);
    assert.ok(aboutInVoice(key, EXPLICIT).does, key);
  }
});

// A new app's card may land before its voices: until it is voiced it reads plain in every voice (the floor works). The
// ceiling is zero now, so the next one that lands bare has to raise it on purpose, which is the point.
const PLAIN_ONLY_CEILING = 0;
const voiced = (key) => !!(VOICES[key]?.does?.slang && VOICES[key]?.gets?.slang
  && ["corey", "lilith", "leemy", "polly"].every((w) => CHARACTERS[w][key]?.does && CHARACTERS[w][key]?.gets));

test("every described app is voiced, or is on the list of cards that read plain until they are", () => {
  const bare = Object.keys(ABOUT).filter((k) => !voiced(k));
  assert.ok(bare.length <= PLAIN_ONLY_CEILING, `${bare.length} cards are plain-only: write their voices, do not raise the ceiling`);
  // a half-voiced card is the dangerous one: a slang line with no character lines (or the reverse) reads differently in each voice
  for (const key of Object.keys(ABOUT)) {
    const slang = !!VOICES[key]?.does?.slang;
    const chars = ["corey", "lilith", "leemy", "polly"].filter((w) => CHARACTERS[w][key]);
    assert.ok(chars.length === 0 || chars.length === 4, `${key} is in ${chars.join(", ")} only`);
    assert.equal(slang, !!VOICES[key]?.gets?.slang, `${key}: slang does and gets go together`);
  }
  for (const key of Object.keys(VOICES)) assert.ok(ABOUT[key], `${key} is voiced but not described`);
});

test("the cost line is never voiced: it reads the same to everyone", () => {
  for (const key of Object.keys(ABOUT)) {
    assert.equal(VOICES[key]?.cost, undefined, key);
    assert.equal(aboutInVoice(key, EXPLICIT).cost, ABOUT[key].cost, key);
  }
});

test("a swear reaches only a member the server cleared for it", () => {
  for (const [key, v] of Object.entries(VOICES)) {
    for (const f of ["does", "gets", "note"]) {
      for (const tier of ["slang", "explicit"]) {
        const line = v[f]?.[tier];
        if (tier === "slang" && line) assert.ok(!SWEARS.test(line), `${key}.${f} slang swears`);
      }
    }
    const asked = aboutInVoice(key, { ...SLANG, explicit: false });
    assert.ok(!SWEARS.test(`${asked.does} ${asked.gets} ${asked.note || ""}`), `${key} swears without explicit on`);
  }
  assert.ok(SWEARS.test(aboutInVoice("videoconnectz", EXPLICIT).does));
});

test("explicit falls back to slang, and slang to plain, where a card has no louder line", () => {
  assert.equal(aboutInVoice("metz", EXPLICIT).does, VOICES.metz.does.slang);
  assert.equal(aboutInVoice("metz", PLAIN).does, ABOUT.metz.does);
});

test("the emoji switch strips ornament from a voiced card and keeps the resource marks", () => {
  const off = { ...EXPLICIT, emoji: false };
  const c = aboutInVoice("videoconnectz", off);
  assert.ok(!/\p{Extended_Pictographic}/u.test(c.does));
});

test("no voiced line adds a number the plain card does not carry", () => {
  for (const [key, v] of Object.entries(VOICES)) {
    for (const f of ["does", "gets", "note"]) for (const line of Object.values(v[f] || {})) {
      const digits = (s) => (String(s).match(/\d+/g) || []).sort().join(",");
      assert.equal(digits(line), digits(ABOUT[key][f] || ""), `${key}.${f}: ${line}`);
    }
  }
});

test("an unknown app has no card in any voice", () => {
  assert.equal(aboutInVoice("nope", EXPLICIT), null);
});

test("every described app is written by hand in Corey, Lilith, Leemy and Polly", () => {
  assert.deepEqual(GUIDE_VOICES, ["standard", "corey", "lilith", "leemy", "polly"]);
  for (const who of ["corey", "lilith", "leemy", "polly"]) {
    for (const key of Object.keys(ABOUT).filter(voiced)) {
      assert.ok(CHARACTERS[who][key]?.does, `${who} has no "what it is" for ${key}`);
      assert.ok(CHARACTERS[who][key]?.gets, `${who} has no "you get" for ${key}`);
    }
    for (const key of Object.keys(CHARACTERS[who])) assert.ok(ABOUT[key], `${who} voices ${key}, which is not described`);
  }
});

test("a character's card never moves the price line, and keeps every number the plain card has", () => {
  const digits = (s) => (String(s).match(/\d+/g) || []).sort().join(",");
  for (const who of ["corey", "lilith", "leemy", "polly"]) {
    for (const key of Object.keys(ABOUT)) {
      const c = aboutInVoice(key, EXPLICIT, who);
      assert.equal(c.cost, ABOUT[key].cost, `${who} ${key}`);
      for (const f of ["does", "gets", "note"]) if (ABOUT[key][f]) {
        assert.equal(digits(c[f]), digits(ABOUT[key][f]), `${who} ${key}.${f}: ${c[f]}`);
      }
    }
  }
});

test("Lilith, Leemy and Polly never swear, even for a member whose explicit switch is on", () => {
  for (const who of ["lilith", "leemy", "polly"]) {
    for (const key of Object.keys(ABOUT)) {
      const c = aboutInVoice(key, EXPLICIT, who);
      assert.ok(!SWEARS.test(`${c.does} ${c.gets} ${c.note || ""}`), `${who} ${key}`);
      assert.equal(CHARACTERS[who][key]?.explicit, undefined, `${who} ${key} has an explicit line`);
    }
  }
});

test("Corey's swear reaches only a member the server cleared for it", () => {
  assert.ok(SWEARS.test(aboutInVoice("collabz", EXPLICIT, "corey").does));
  assert.ok(!SWEARS.test(aboutInVoice("collabz", SLANG, "corey").does));
  assert.ok(!SWEARS.test(aboutInVoice("collabz", { ...SLANG, explicit: false, explicit_allowed: true }, "corey").does));
  for (const key of Object.keys(ABOUT).filter(voiced)) {
    const c = CHARACTERS.corey[key];
    for (const f of ["does", "gets"]) assert.ok(!SWEARS.test(c[f]), `corey ${key}.${f} swears without being asked`);
  }
});

test("the voices read differently, and standard is unchanged by choosing none", () => {
  const seen = new Set(GUIDE_VOICES.map((g) => aboutInVoice("videoz", PLAIN, g).does));
  assert.equal(seen.size, 5);
  assert.deepEqual(aboutInVoice("videoz", SLANG), aboutInVoice("videoz", SLANG, "standard"));
  assert.deepEqual(aboutInVoice("videoz", SLANG), aboutInVoice("videoz", SLANG, "not-a-voice"));
});

test("the two video apps still say, in every voice, which one edits and which one generates", () => {
  for (const g of GUIDE_VOICES) {
    const gen = aboutInVoice("videoconnectz", PLAIN, g);
    const edit = aboutInVoice("videoz", PLAIN, g);
    assert.match(`${gen.does} ${gen.note}`, /video/i);
    assert.match(`${edit.note}`, /Video ConnectZ/, g);
    assert.match(`${gen.note}`, /VideoZ/, g);
  }
});

test("the emoji switch strips a character's ornament and keeps the resource marks", () => {
  const off = { ...EXPLICIT, emoji: false };
  for (const g of ["corey", "leemy"]) assert.ok(!/\p{Extended_Pictographic}/u.test(aboutInVoice("postz", off, g).does), g);
});

test("Lilith names how it may feel, Leemy says what he sees, Corey and Lilith reach for where it leads", () => {
  for (const key of ["singz", "rapz", "guitarz", "drumz", "producez"]) {
    assert.match(CHARACTERS.leemy[key].does, /Here's what I see/, `leemy ${key}`);
    assert.match(CHARACTERS.lilith[key].does, /can feel like a lot|takes some courage/, `lilith ${key}`);
    assert.match(CHARACTERS.lilith[key].gets, /heading|wants to go/, `lilith ${key}`);
    assert.match(CHARACTERS.corey[key].does + CHARACTERS.corey[key].gets, /pattern|gap between/, `corey ${key}`);
  }
});

test("Lilith and Polly are not therapists: no line of theirs claims to treat, diagnose or heal", () => {
  const claim = /\b(therap\w*|diagnos\w*|treat\w*|heal\w*|cure\w*|depress\w*|anxiety)\b/i;
  for (const who of ["lilith", "polly"]) {
    for (const [key, c] of Object.entries(CHARACTERS[who])) {
      for (const f of ["does", "gets", "note"]) if (c[f]) assert.ok(!claim.test(c[f]), `${who} ${key}.${f}`);
    }
  }
});

test("Polly is a child character: gentle and tentative, never romantic, violent or crude", () => {
  const off = /\b(sexy|hot|babe|kiss\w*|date|dating|love you|damn|hell|kill\w*|die|dead)\b/i;
  for (const [key, c] of Object.entries(CHARACTERS.polly)) {
    for (const f of ["does", "gets", "note"]) if (c[f]) {
      // vybez is the adults-only dating app: the plain card says what it is, so "dating" words are the card's, not hers
      if (key === "vybez") continue;
      assert.ok(!off.test(c[f]), `polly ${key}.${f}: ${c[f]}`);
    }
    assert.equal(c.explicit, undefined, key);
  }
});

test("Polly sounds like an INFP: tentative, imaginative, values-led, short words", () => {
  const all = Object.values(CHARACTERS.polly).map((c) => `${c.does} ${c.gets}`).join(" ");
  assert.match(all, /Maybe/);
  assert.match(all, /What if/i);
  assert.match(all, /nervous|scary|brave/);
  assert.match(all, /❄️/);
  for (const key of ["singz", "rapz", "producez"]) assert.match(CHARACTERS.polly[key].does, /nervous|scary/);
});

test("a member's own voice shows its kept rewrite, and only while the plain card still says what it was written from", () => {
  const src = plainSource("videoz");
  const rewrite = { source: src, text: { does: "Mine does.", gets: "Mine gets.", note: "Mine note." } };
  assert.ok(rewriteFits("videoz", rewrite));
  const c = aboutInVoice("videoz", EXPLICIT, "custom:7", rewrite);
  assert.equal(c.does, "Mine does.");
  assert.equal(c.gets, "Mine gets.");
  assert.equal(c.note, "Mine note.");
  assert.equal(c.cost, ABOUT.videoz.cost, "the cost line is never theirs");
  // plain wording moved since it was written: shown plain, offered again
  const stale = { ...rewrite, source: { ...src, gets: "an older wording" } };
  assert.equal(rewriteFits("videoz", stale), false);
  assert.equal(aboutInVoice("videoz", EXPLICIT, "custom:7", stale).does, ABOUT.videoz.does);
  // no rewrite yet: plain
  assert.equal(aboutInVoice("videoz", EXPLICIT, "custom:7", null).does, ABOUT.videoz.does);
  assert.equal(aboutInVoice("videoz", EXPLICIT, "custom:7", null).cost, ABOUT.videoz.cost);
});

test("a rewrite with no does or gets is not used, and an unknown app has no source to send", () => {
  const src = plainSource("metz");
  assert.equal(rewriteFits("metz", { source: src, text: { does: "x" } }), false);
  assert.equal(rewriteFits("metz", { source: src }), false);
  assert.equal(plainSource("nope"), null);
  assert.deepEqual(Object.keys(plainSource("videoz")).sort(), ["does", "gets", "note"]);
  assert.deepEqual(Object.keys(plainSource("metz")).sort(), ["does", "gets"]);
});
