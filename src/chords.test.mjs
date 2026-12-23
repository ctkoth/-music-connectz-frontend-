import test from "node:test";
import assert from "node:assert/strict";
import {
  NOTES, CHORD_TYPES, chordPcs, chordName, chordNoteNames, FRETTED, voicings, shapeNotes, capoShapeRoot, pianoKeys,
  progressionChord, progressionIn, PROGRESSIONS,
} from "./chords.js";

test("a chord's notes come from its intervals", () => {
  assert.deepEqual(chordNoteNames("C", "major"), ["C", "E", "G"]);
  assert.deepEqual(chordNoteNames("A", "minor"), ["A", "C", "E"]);
  assert.deepEqual(chordNoteNames("G", "dominant7"), ["G", "B", "D", "F"]);
  assert.deepEqual(chordNoteNames("C", "add9"), ["C", "E", "G", "D"]);
  assert.deepEqual(chordPcs("H", "major"), []);
  assert.equal(chordName("F#", "minor7"), "F#m7");
});

test("the common open chords come out as the shapes players know", () => {
  const top = (inst, root, type) => voicings(inst, root, type)[0].frets.join(",");
  assert.equal(top("guitar", "C", "major"), "x,3,2,0,1,0");
  assert.equal(top("guitar", "G", "major"), "3,2,0,0,0,3");
  assert.equal(top("guitar", "E", "minor"), "0,2,2,0,0,0");
  assert.equal(top("guitar", "A", "minor"), "x,0,2,2,1,0");
  assert.equal(top("guitar", "D", "major"), "x,x,0,2,3,2");
  assert.equal(top("ukulele", "C", "major"), "0,0,0,3");
  assert.equal(top("ukulele", "G", "major"), "0,2,3,2");
});

test("every root and every chord type has a playable shape on guitar and ukulele (the old table had half the roots)", () => {
  for (const inst of Object.keys(FRETTED)) {
    for (const root of NOTES) {
      for (const type of Object.keys(CHORD_TYPES)) {
        assert.ok(voicings(inst, root, type).length > 0, `${inst} ${chordName(root, type)} has no shape`);
      }
    }
  }
});

test("every note a shape sounds is in the chord, and what the chord needs is there", () => {
  for (const inst of Object.keys(FRETTED)) {
    for (const root of NOTES) {
      for (const [type, t] of Object.entries(CHORD_TYPES)) {
        const pcs = new Set(chordNoteNames(root, type));
        const need = t.need.map((i) => NOTES[(NOTES.indexOf(root) + i) % 12]);
        for (const v of voicings(inst, root, type)) {
          const notes = shapeNotes(inst, v.frets);
          for (const n of notes) assert.ok(pcs.has(n), `${inst} ${chordName(root, type)} ${v.frets}: ${n} is not in the chord`);
          for (const n of need) assert.ok(notes.includes(n), `${inst} ${chordName(root, type)} ${v.frets}: missing ${n}`);
        }
      }
    }
  }
});

test("shapes are playable: four fingers at most, a reachable span, no dead string between ringing ones", () => {
  for (const root of NOTES) {
    for (const type of Object.keys(CHORD_TYPES)) {
      for (const v of voicings("guitar", root, type)) {
        assert.ok(v.fingers <= 4, `${chordName(root, type)} ${v.frets} needs ${v.fingers} fingers`);
        const fretted = v.frets.filter((f) => f !== "x" && f > 0);
        if (fretted.length) assert.ok(Math.max(...fretted) - Math.min(...fretted) <= 3);
        const rings = v.frets.map((f) => f !== "x");
        assert.equal(rings.lastIndexOf(false) < rings.indexOf(true) || !rings.includes(false), true, `${v.frets} has a hole`);
      }
    }
  }
});

test("a movable chord is a barre and says so: F major is the E shape at the first fret", () => {
  const f = voicings("guitar", "F", "major", 30).find((v) => v.frets.join() === "1,3,3,2,1,1");
  assert.ok(f, "the full F barre is on offer");
  assert.equal(f.barre, true);
  const bb = voicings("guitar", "A#", "major", 30).find((v) => v.frets.join() === "x,1,3,3,3,1");
  assert.ok(bb && bb.barre, "A# major is the A shape barred at the first fret");
  const up = voicings("guitar", "C#", "major", 30).find((v) => v.barre && v.base > 1);
  assert.ok(up, "a barre up the neck says which fret the diagram starts at");
});

test("the old table's mistakes are gone: D7 is not D major, and Csus2 has no E in it", () => {
  assert.notEqual(voicings("guitar", "D", "dominant7")[0].frets.join(), voicings("guitar", "D", "major")[0].frets.join());
  assert.ok(!shapeNotes("guitar", voicings("guitar", "C", "sus2")[0].frets).includes("E"));
});

test("a capo moves the shape you play down by the capo's fret", () => {
  assert.equal(capoShapeRoot("C", 3), "A");
  assert.equal(capoShapeRoot("G", 0), "G");
  assert.equal(capoShapeRoot("C", 5), "G");
  assert.equal(capoShapeRoot("A", 7), "D");
  assert.equal(capoShapeRoot("Q", 2), null);
});

test("the keyboard marks the chord's keys and its root, over two octaves", () => {
  const keys = pianoKeys("C", "major");
  assert.equal(keys.length, 24);
  assert.deepEqual(keys.filter((k) => k.on).map((k) => k.name), ["C", "E", "G", "C", "E", "G"]);
  assert.equal(keys.filter((k) => k.root).length, 2);
  assert.equal(keys.filter((k) => k.black).length, 10);
});

test("progressions are the same numerals in any key", () => {
  assert.deepEqual(progressionIn("C", "pop").map((c) => c.name), ["C", "G", "Am", "F"]);
  assert.deepEqual(progressionIn("G", "pop").map((c) => c.name), ["G", "D", "Em", "C"]);
  assert.deepEqual(progressionIn("C", "pop").map((c) => c.numeral), ["I", "V", "vi", "IV"]);
  assert.deepEqual(progressionIn("C", "jazz").map((c) => c.name), ["Dm7", "G7", "Cmaj7"]);
  assert.deepEqual(progressionIn("A", "minorpop").map((c) => c.name), ["Am", "F", "C", "G"]);
  assert.equal(progressionIn("C", "blues").length, 12);
  assert.deepEqual(progressionIn("C", "nope"), []);
});

test("the minor key's V is major, as in the Andalusian cadence (Am G F E)", () => {
  assert.deepEqual(progressionIn("A", "andalusian").map((c) => c.name), ["Am", "G", "F", "E"]);
});

test("every progression builds in every key, and the diminished chord is spelled as one", () => {
  for (const p of PROGRESSIONS) for (const r of NOTES) assert.ok(progressionIn(r, p.key).every((c) => c && c.name));
  assert.equal(progressionChord("C", "major", 7).numeral, "vii°");
  assert.equal(progressionChord("C", "major", 7).type, "dim");
  assert.equal(progressionChord("C", "major", 9), null);
});
