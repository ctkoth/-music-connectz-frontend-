// Every instrument icon names a real catalogue id, and every catalogue id the picker shows has a usable answer
// (an icon, or null so the chip renders its label alone). Plain node: no import.meta here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOG_PARTS } from "./catalogInstruments.js";
import { instrumentIconBody, INSTRUMENT_ICON_IDS } from "./instrumentIcons.js";

const catalogIds = new Set(CATALOG_PARTS.map(([id]) => id));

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

test("every catalogue instrument has an icon", () => {
  for (const id of catalogIds) assert.ok(instrumentIconBody(id), `${id} has no icon`);
});
