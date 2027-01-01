import { test } from "node:test";
import assert from "node:assert/strict";
import { namedFlaws, softName } from "./flawDoors.js";

const parts = [
  { key: "breath", label: "Breath 🫁", value: 3, weak: true,
    door: { key: "breathz", label: "Train your breath", tab: "breathz", target: "breathz-pacer" } },
  { key: "pitch", label: "Pitch 🎯", value: 9, weak: false, door: null },
  { key: "agility", label: "Agility", value: 5, weak: true,
    door: { key: "tool", label: "Speed drill", tab: "metz", target: "metz-trainer" } },
];

test("the name is the part's plain label, lower case, with the emoji gone", () => {
  assert.equal(softName("Breath 🫁"), "breath");
  assert.equal(softName("HookZ 🪝"), "hookz");
  assert.equal(softName(""), "");
});

test("a weak part the sentence names is returned, with its door", () => {
  const found = namedFlaws("This take scores 5 overall, and the weakest spot is breath at 3.", parts);
  assert.deepEqual(found.map((p) => p.key), ["breath"]);
  assert.equal(found[0].door.target, "breathz-pacer");
});

test("a name counts only as a whole word", () => {
  assert.deepEqual(namedFlaws("Your breathing is fine.", parts), []);
  assert.deepEqual(namedFlaws("Agilities vary.", parts), []);
});

test("a strong part is never a flaw, even when it is named", () => {
  assert.deepEqual(namedFlaws("Your pitch is sharp on the high notes.", parts), []);
});

test("a weak part with no door is not offered one", () => {
  const noDoor = [{ key: "x", label: "Agility", value: 2, weak: true, door: null }];
  assert.deepEqual(namedFlaws("Work on agility.", noDoor), []);
});

test("matching ignores case and punctuation around the word", () => {
  assert.deepEqual(namedFlaws("BREATH, again!", parts).map((p) => p.key), ["breath"]);
});

test("several weak parts come back weakest first", () => {
  const both = namedFlaws("Breath is low and so is agility.", parts);
  assert.deepEqual(both.map((p) => p.key), ["breath", "agility"]);
});

test("no text, or no parts, names nothing", () => {
  assert.deepEqual(namedFlaws("", parts), []);
  assert.deepEqual(namedFlaws("breath", undefined), []);
});
