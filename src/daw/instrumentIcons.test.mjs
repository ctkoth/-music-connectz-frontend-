// Every instrument icon names a real catalogue id, and every catalogue id the picker shows has a usable answer
// (an icon, or null so the chip renders its label alone). Plain node: no import.meta here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { PART_SOUND } from "../instrumentalz.js";
import { CATALOG_PARTS } from "./catalogInstruments.js";
import { instrumentIconBody, INSTRUMENT_ICON_IDS } from "./instrumentIcons.js";

// The composer's own instruments are not in the DAW's catalogue, which is how the piano, the bass and the drums once
// shipped with no icon while "every instrument has one" passed. PART_SOUND names exactly those.
const catalogIds = new Set([...CATALOG_PARTS.map(([id]) => id), ...Object.keys(PART_SOUND)]);

test("every icon belongs to a catalogue instrument", () => {
  for (const id of INSTRUMENT_ICON_IDS) assert.ok(catalogIds.has(id), `${id} is not in the catalogue`);
});

test("the picker's 'cat:' prefix resolves to the same icon", () => {
  assert.equal(instrumentIconBody("cat:clarinet"), instrumentIconBody("clarinet"));
  assert.ok(instrumentIconBody("cat:clarinet"));
});

test("an unknown or missing id gets no icon", () => {
  assert.equal(instrumentIconBody("cat:not-real"), null);
  assert.equal(instrumentIconBody(undefined), null);
});

test("every instrument has an icon", () => {
  for (const id of catalogIds) assert.ok(instrumentIconBody(id), `${id} has no icon`);
});
