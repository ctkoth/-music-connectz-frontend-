import test from "node:test";
import assert from "node:assert/strict";
import { soundFor, soundsByName, PART_SOUND } from "./instrumentalz.js";
import { INSTRUMENTS } from "./daw/instruments.js";

test("every sound a part maps to is a real DAW instrument", () => {
  const keys = new Set(INSTRUMENTS.map(([k]) => k));
  for (const [part, snd] of Object.entries(PART_SOUND)) assert.ok(keys.has(snd), `${part} -> ${snd} is not an instrument`);
});
test("an unknown part falls back to piano, never to nothing", () => assert.equal(soundFor("kazoo"), "piano"));
test("sounds are looked up by the part's label for the Arsenal hand-off", () => {
  assert.deepEqual(soundsByName([{ id: "synth_bass", label: "Synth bass" }, { id: "drums", label: "Drums" }]), { "Synth bass": "synth:reese", Drums: "drums" });
});

import { soundForProgram, regionsOf } from "./instrumentalz.js";

test("a catalogue part with no patch of its own is played by the nearest family of voices", () => {
  assert.equal(soundFor("sitar", 104), "synth:pluck");        // ethnic plucked
  assert.equal(soundFor("violin", 40), "synth:strings");      // bowed
  assert.equal(soundFor("trumpet", 56), "synth:brass");
  assert.equal(soundFor("bansuri", 73), "synth:ether");       // flute family
  assert.equal(soundFor("kazoo", undefined), "piano");        // no program: as before
  assert.equal(soundForProgram(999), "piano");
});

test("a part the sound table names keeps its own patch whatever the program says", () => {
  assert.equal(soundFor("bass", 2), "synth:sub");
});

test("regions are only the ones a part belongs to, in the server's order", () => {
  const parts = [{ region: "Indian" }, { region: "European" }, { region: "Indian" }];
  assert.deepEqual(regionsOf(parts, ["European", "American", "Indian"]), ["European", "Indian"]);
  assert.deepEqual(regionsOf(undefined, ["European"]), []);
});

import { catalogSound } from "./daw/instruments.js";
import { PRESET_IDS } from "./daw/synth/patch.js";
import { CATALOG_PARTS } from "./daw/catalogInstruments.js";

test("every catalogue part plays through a sound the DAW has", () => {
  const daw = new Set(["piano", "bass", "drums", "epiano", "strings", "lead", "pad", "organ", "pluck", "bell", "brass", "sub808"]);
  const synths = new Set(PRESET_IDS.map((id) => `synth:${id}`));
  for (const [id] of CATALOG_PARTS) {
    const sound = catalogSound(`cat:${id}`);
    assert.ok(sound, id);
    assert.ok(daw.has(sound) || synths.has(sound), `${id} -> ${sound}`);
  }
});

test("a key the catalogue does not hold is not a catalogue sound", () => {
  assert.equal(catalogSound("piano"), null);
  assert.equal(catalogSound("cat:not-real"), null);
});
