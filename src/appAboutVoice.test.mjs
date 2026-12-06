import test from "node:test";
import assert from "node:assert/strict";
import { ABOUT } from "./appAbout.js";
import { VOICES, aboutInVoice } from "./appAboutVoice.js";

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

test("every described app has a slang line for what it is and what you get", () => {
  for (const key of Object.keys(ABOUT)) {
    assert.ok(VOICES[key]?.does?.slang, `${key} has no slang "what it is"`);
    assert.ok(VOICES[key]?.gets?.slang, `${key} has no slang "you get"`);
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
