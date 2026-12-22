import test from "node:test";
import assert from "node:assert/strict";
import { chargeLine, drumVoice, joinParts, keyChoices, keyFor, midiName, missingLine, missingParts, modesFor, splitKey } from "./instrumentalz.js";

test("a key name splits into its note and mode, sharps and flats included", () => {
  assert.deepEqual(splitKey("A minor"), { root: "A", mode: "minor" });
  assert.deepEqual(splitKey("F# major"), { root: "F#", mode: "major" });
  assert.deepEqual(splitKey("Bb dorian"), { root: "Bb", mode: "dorian" });
});

test("the note and mode choices come from the server's list, in its order", () => {
  const keys = [{ key: "A minor" }, { key: "C major" }, { key: "A major" }, { key: "C minor" }];
  assert.deepEqual(keyChoices(keys), { roots: ["A", "C"], modes: ["minor", "major"] });
  assert.deepEqual(keyChoices(null), { roots: [], modes: [] });
});

test("a note and a mode join back into the server's own name, or nothing", () => {
  const keys = [{ key: "A minor" }, { key: "C major" }];
  assert.equal(keyFor(keys, "A", "minor"), "A minor");
  assert.equal(keyFor(keys, "C", "minor"), "", "a pair the server does not list is never invented");
  assert.deepEqual(modesFor(keys, "A"), ["minor"]);
  assert.deepEqual(modesFor(keys, "Z"), []);
});
import { PROMPTZ } from "./resources.js";

test("an open hat and a crash ring; a closed hat ticks; a snare is a burst", () => {
  assert.equal(drumVoice(42).len, 0.06);      // closed hat
  assert.equal(drumVoice(44).len, 0.06);      // pedal hat
  assert.equal(drumVoice(46).len, 0.4);       // open hat — was unreachable behind `pitch >= 42`
  assert.equal(drumVoice(49).len, 0.4);       // crash
  assert.equal(drumVoice(57).len, 0.4);       // crash 2
  assert.equal(drumVoice(38).len, 0.15);      // snare
  assert.equal(drumVoice(39).len, 0.15);      // clap
});

test("the drum filter follows the same split: highs for the metal, a band for the body", () => {
  assert.deepEqual(drumVoice(46), { len: 0.4, filter: "highpass", freq: 7000 });
  assert.deepEqual(drumVoice(42), { len: 0.06, filter: "highpass", freq: 7000 });
  assert.deepEqual(drumVoice(38), { len: 0.15, filter: "bandpass", freq: 1800 });
});

test("F# minor downloads as F-sharp, not as F minor", () => {
  assert.equal(midiName({ genre: "boom bap", key: "F# minor", bpm: 90 }), "boom-bap-Fsharpminor-90bpm.mid");
  assert.equal(midiName({ genre: "", key: "C# minor", bpm: 70 }), "instrumental-Csharpminor-70bpm.mid");
  assert.notEqual(midiName({ genre: "x", key: "F# minor", bpm: 90 }), midiName({ genre: "x", key: "F minor", bpm: 90 }));
});

test("a file name never starts or ends with a dash, and survives a genre of symbols", () => {
  assert.equal(midiName({ genre: "R&B", key: "A minor", bpm: 80 }), "R-B-Aminor-80bpm.mid");
  assert.equal(midiName({ genre: "!!!", key: "A minor", bpm: 80 }), "instrumental-Aminor-80bpm.mid");
  assert.equal(midiName({ genre: "lo-fi", key: "Db major", bpm: 75 }), "lo-fi-Dbmajor-75bpm.mid");
});

const track = (instrument) => ({ instrument, notes: [[60, 0, 1, 90]] });

test("a part that was asked for and did not come back is named", () => {
  const w = { instruments: ["drums", "bass", "piano"], tracks: [track("drums")] };
  assert.deepEqual(missingParts(w), ["bass", "piano"]);
  assert.deepEqual(missingParts({ instruments: ["drums"], tracks: [track("drums")] }), []);
});

test("the server's own `missing` list wins when it sends one, even an empty one", () => {
  const w = { instruments: ["drums", "bass"], tracks: [track("drums")], missing: ["bass"] };
  assert.deepEqual(missingParts(w), ["bass"]);
  assert.deepEqual(missingParts({ ...w, missing: [] }), []);
});

test("an older work with no instruments list says nothing rather than guess", () => {
  assert.deepEqual(missingParts({ tracks: [track("drums")] }), []);
  assert.deepEqual(missingParts(null), []);
});

test("parts read as a sentence: the first as labelled, the rest lower-cased", () => {
  const label = { piano: "Piano", bass: "Bass", drums: "Drums", synth_bass: "Synth bass" };
  const of = (i) => label[i];
  assert.equal(joinParts(["piano"], of), "Piano");
  assert.equal(joinParts(["piano", "bass"], of), "Piano and bass");
  assert.equal(joinParts(["piano", "bass", "drums"], of), "Piano, bass and drums");
  assert.equal(joinParts(["bass", "synth_bass"], of), "Bass and synth bass");
  assert.equal(joinParts(["mystery"], of), "mystery");           // an id with no label is shown as itself
  assert.equal(joinParts([], of), "");
});

test("the missing line is a sentence, or nothing", () => {
  const of = (i) => ({ piano: "Piano", bass: "Bass" })[i] || i;
  assert.equal(missingLine({ instruments: ["piano", "bass", "drums"], tracks: [track("drums")] }, of), "Piano and bass didn't come back.");
  assert.equal(missingLine({ instruments: ["drums"], tracks: [track("drums")] }, of), "");
});

test("whether the run was charged is the server's fact, or only what is certain", () => {
  assert.equal(chargeLine({ charged_cents: 3 }), `Charged as a normal run: −3 ${PROMPTZ}.`);
  assert.equal(chargeLine({ charged_cents: 0 }), "Not charged — a free PromptZ covered it.");
  assert.equal(chargeLine({}), "It counted as a normal run.");
  assert.equal(chargeLine(null), "It counted as a normal run.");
});

import { readFileSync } from "node:fs";
import { DAW_CHOICES, lengthBody, lengthFor, lengthsOf, pieceTime, previewChunks, sectionLine, tracksBetween } from "./instrumentalz.js";

const LENGTHS = [{ key: "4", bars: 4, allowed: true, written: null }, { key: "8", bars: 8, allowed: false, written: null },
  { key: "song", bars: 88, allowed: false, written: 7 }];

test("a preset longer than the plan writes falls back to the plan's length, never to a paid song", () => {
  assert.equal(lengthFor(LENGTHS, 8), "4");
  assert.equal(lengthFor(LENGTHS.map((l) => ({ ...l, allowed: true })), 8), "8");
  assert.equal(lengthFor(LENGTHS.map((l) => ({ ...l, allowed: true })), 99), "8");
});
test("a loop is asked for by bars, a song by name, and an older server still offers its loops", () => {
  assert.deepEqual(lengthBody(LENGTHS[0]), { bars: 4 });
  assert.deepEqual(lengthBody(LENGTHS[2]), { length: "song" });
  assert.deepEqual(lengthsOf({ bars: [4, 8] }).map((l) => l.key), ["4", "8"]);
});
test("time and sections are worded from the server's numbers", () => {
  assert.equal(pieceTime(88, 90), "3:55");
  assert.equal(pieceTime(88, 0), "");
  assert.equal(sectionLine([{ name: "Intro", bars: 8 }, { name: "Verse", bars: 16 }]), "Intro 8 · Verse 16");
});
test("a loop previews twice; a song plays its sections once, from the one picked", () => {
  assert.deepEqual(previewChunks({ bars: 4 }), [{ from: 0, to: 16 }, { from: 0, to: 16 }]);
  const song = { bars: 24, sections: [{ start: 0, bars: 8 }, { start: 8, bars: 16 }] };
  assert.deepEqual(previewChunks(song), [{ from: 0, to: 32 }, { from: 32, to: 96 }]);
  assert.deepEqual(previewChunks(song, 1), [{ from: 32, to: 96 }]);
  assert.deepEqual(tracksBetween([{ instrument: "bass", notes: [[36, 1, 1, 90], [40, 33, 2, 80]] }], 32, 96)[0].notes, [[40, 1, 2, 80]]);
});
test("every DAW offered is a real tab, and Fruity Möbius then Intuition lead", () => {
  const app = readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
  for (const [k] of DAW_CHOICES) assert.ok(app.includes(`{ key: "${k}"`), k);
  assert.deepEqual(DAW_CHOICES.slice(0, 2).map(([k]) => k), ["fruitymobius", "intuition"]);
});
