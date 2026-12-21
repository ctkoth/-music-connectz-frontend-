// ChordZ's arithmetic: what a chord is made of, how to play it on a fretted instrument, and what a progression is.
// Pure and tested; the screen only draws it. Notes are spelled with sharps, as everywhere else in the app.
//
// Fingerings are GENERATED from the chord's notes, not typed in. The old hand-written table only held the six natural
// roots (no B, no sharps, so half the keys drew nothing) and seven of the ten chord types, and some entries were wrong
// (its D7 was the D major shape). A generator cannot be wrong that way: every note it sounds is checked against the chord.

export const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
export const pc = (n) => NOTES.indexOf(n);

// Intervals from the root, in semitones. `need` are the tones a voicing must contain; the fifth is left out of that list for
// four-note chords, because players drop it first and a voicing that insisted on it would be harder than the one they play.
export const CHORD_TYPES = {
  major: { name: "Major", suffix: "", iv: [0, 4, 7], need: [0, 4, 7] },
  minor: { name: "Minor", suffix: "m", iv: [0, 3, 7], need: [0, 3, 7] },
  major7: { name: "Major 7", suffix: "maj7", iv: [0, 4, 7, 11], need: [0, 4, 11] },
  minor7: { name: "Minor 7", suffix: "m7", iv: [0, 3, 7, 10], need: [0, 3, 10] },
  dominant7: { name: "Dominant 7", suffix: "7", iv: [0, 4, 7, 10], need: [0, 4, 10] },
  sus2: { name: "Suspended 2", suffix: "sus2", iv: [0, 2, 7], need: [0, 2, 7] },
  sus4: { name: "Suspended 4", suffix: "sus4", iv: [0, 5, 7], need: [0, 5, 7] },
  dim: { name: "Diminished", suffix: "°", iv: [0, 3, 6], need: [0, 3, 6] },
  aug: { name: "Augmented", suffix: "+", iv: [0, 4, 8], need: [0, 4, 8] },
  add9: { name: "Add 9", suffix: "add9", iv: [0, 4, 7, 14], need: [0, 4, 14] },
  sixth: { name: "Major 6", suffix: "6", iv: [0, 4, 7, 9], need: [0, 4, 9] },
  minor6: { name: "Minor 6", suffix: "m6", iv: [0, 3, 7, 9], need: [0, 3, 9] },
  ninth: { name: "Dominant 9", suffix: "9", iv: [0, 4, 7, 10, 14], need: [0, 4, 10, 14] },
  halfdim: { name: "Half-diminished", suffix: "m7♭5", iv: [0, 3, 6, 10], need: [0, 3, 6, 10] },
  dim7: { name: "Diminished 7", suffix: "°7", iv: [0, 3, 6, 9], need: [0, 3, 6, 9] },
};

export const chordName = (root, type) => `${root}${CHORD_TYPES[type]?.suffix ?? ""}`;
/** The pitch classes (0..11) a chord is made of, or [] for an unknown root or type. */
export function chordPcs(root, type) {
  const r = pc(root), t = CHORD_TYPES[type];
  if (r < 0 || !t) return [];
  return [...new Set(t.iv.map((i) => (r + i) % 12))];
}
/** The chord's notes as names, root first. */
export const chordNoteNames = (root, type) => chordPcs(root, type).map((p) => NOTES[p]);

// Open strings as MIDI note numbers, lowest first.
export const FRETTED = {
  guitar: { label: "Guitar", open: [40, 45, 50, 55, 59, 64], names: ["E", "A", "D", "G", "B", "E"], maxFret: 12 },
  ukulele: { label: "Ukulele", open: [67, 60, 64, 69], names: ["G", "C", "E", "A"], maxFret: 12 },
};

const SPAN = 3;          // frets a hand covers beyond its first finger (a four-fret stretch)
const MAX_FINGERS = 4;

/** Is this shape playable, and what does it cost? Returns null when it cannot be played or is not the chord. */
function judge(frets, open, root, need, allowed) {
  const n = frets.length;
  const sounding = frets.map((f, i) => (f === "x" ? null : open[i] + f));
  const idx = sounding.map((m, i) => (m == null ? -1 : i)).filter((i) => i >= 0);
  if (idx.length < Math.min(n, 4) - (n <= 4 ? 1 : 0)) return null;           // four strings on a guitar, three on a ukulele
  // Muted strings may only be at the low end: a dead string between two ringing ones is not a chord anybody plays.
  if (idx[idx.length - 1] - idx[0] + 1 !== idx.length) return null;
  if (idx[idx.length - 1] !== n - 1) return null;                              // the top string rings
  const pcs = new Set(sounding.filter((m) => m != null).map((m) => m % 12));
  for (const p of pcs) if (!allowed.has(p)) return null;                        // nothing outside the chord
  for (const t of need) if (!pcs.has(t % 12)) return null;                      // and nothing the chord needs left out
  const fretted = frets.map((f, i) => (f !== "x" && f > 0 ? [i, f] : null)).filter(Boolean);
  const minF = fretted.length ? Math.min(...fretted.map(([, f]) => f)) : 0;
  const maxF = fretted.length ? Math.max(...fretted.map(([, f]) => f)) : 0;
  if (maxF - minF > SPAN) return null;
  // Fingers: one finger per pressed string, unless there are more pressed strings than fingers. Then the strings at the
  // lowest fret must be one barre, which also presses every string above it, so an open string above a barre is not open.
  const atMin = fretted.filter(([, f]) => f === minF).map(([i]) => i);
  const barre = fretted.length > MAX_FINGERS;
  if (barre) {
    if (atMin.length < 2) return null;
    for (let i = atMin[0] + 1; i < n; i++) if (frets[i] === 0) return null;
  }
  const fingers = barre ? 1 + fretted.filter(([, f]) => f !== minF).length : fretted.length;
  if (fingers > MAX_FINGERS) return null;
  // The bass is the lowest PITCH, which on a ukulele is not the first string (its G is tuned above its C).
  const bassPc = Math.min(...sounding.filter((m) => m != null)) % 12;
  const mutes = n - idx.length;
  const cost = minF * 1.6 + fretted.length + mutes * 1.5 + (bassPc === root ? 0 : 5) + (barre ? 2 : 0) + (maxF - minF) * 0.4;
  return { cost, barre, fingers, minF };
}

const cache = new Map();
/**
 * The best ways to play a chord on `instrument`, best first. Each is { frets: ["x"|0..12, ...] low string first, barre,
 * fingers, base } where `base` is the fret the diagram should start at. [] for an unknown chord.
 */
export function voicings(instrument, root, type, limit = 6) {
  const key = `${instrument}|${root}|${type}|${limit}`;
  if (cache.has(key)) return cache.get(key);
  const inst = FRETTED[instrument], t = CHORD_TYPES[type], r = pc(root);
  if (!inst || !t || r < 0) return [];
  const allowed = new Set(chordPcs(root, type));
  const need = t.need.map((i) => (r + i) % 12);
  const n = inst.open.length;
  const found = new Map();
  // One window of frets at a time: open strings, muted strings, and the frets the hand can reach from its first finger.
  for (let w = 1; w <= inst.maxFret - SPAN + 1; w++) {
    const options = inst.open.map((m, i) => {
      const o = ["x", 0];
      for (let f = w; f <= w + SPAN; f++) o.push(f);
      return o;
    });
    const frets = new Array(n);
    const walk = (i) => {
      if (i === n) {
        const j = judge(frets, inst.open, r, need, allowed);
        if (j) { const k = frets.join(","); if (!found.has(k) || found.get(k).cost > j.cost) found.set(k, { frets: frets.slice(), ...j }); }
        return;
      }
      for (const f of options[i]) { frets[i] = f; walk(i + 1); }
    };
    walk(0);
  }
  const out = [...found.values()].sort((a, b) => a.cost - b.cost).slice(0, limit)
    .map(({ frets, barre, fingers, minF }) => ({ frets, barre, fingers, base: minF > 2 ? minF : 1 }));
  cache.set(key, out);
  return out;
}

/** The notes a shape sounds, as names, low string first ("x" strings are skipped). */
export function shapeNotes(instrument, frets) {
  const inst = FRETTED[instrument];
  return frets.map((f, i) => (f === "x" ? null : NOTES[(inst.open[i] + f) % 12])).filter(Boolean);
}

/**
 * With a capo on fret `capo`, the chord you hear is the shape you play moved UP by `capo`. So to hear `root`, play the
 * shape of the chord `capo` semitones below it.
 */
export function capoShapeRoot(root, capo) {
  const r = pc(root);
  if (r < 0) return null;
  return NOTES[(((r - capo) % 12) + 12) % 12];
}

/** A piano keyboard: for two octaves from C, which keys are in the chord and which is the root. */
export function pianoKeys(root, type, octaves = 2) {
  const pcs = new Set(chordPcs(root, type));
  const r = pc(root);
  const keys = [];
  for (let o = 0; o < octaves; o++) for (let i = 0; i < 12; i++) keys.push({ pc: i, name: NOTES[i], black: NOTES[i].includes("#"), on: pcs.has(i), root: i === r });
  return keys;
}

// ---- Progressions: the same four chords, in any key ----
const DEGREES = {
  major: { steps: [0, 2, 4, 5, 7, 9, 11], quality: ["major", "minor", "minor", "major", "major", "minor", "dim"] },
  minor: { steps: [0, 2, 3, 5, 7, 8, 10], quality: ["minor", "dim", "major", "minor", "minor", "major", "major"] },
};
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];
const SEVENTH = { major: "major7", minor: "minor7", dim: "halfdim" };

/** One step of a progression: degree 1..7 and whether it is a seventh chord. The numeral is cased by quality: ii, V, vii°. */
export function progressionChord(root, mode, deg, seventh = false) {
  const m = DEGREES[mode];
  const r = pc(root);
  if (!m || r < 0 || deg < 1 || deg > 7) return null;
  const q = m.quality[deg - 1];
  const dom = seventh && q === "major" && ((mode === "major" && deg === 5) || (mode === "minor" && deg === 7));
  const type = seventh ? (dom ? "dominant7" : SEVENTH[q]) : q;
  const note = NOTES[(r + m.steps[deg - 1]) % 12];
  const numeral = (q === "major" ? ROMAN[deg - 1] : ROMAN[deg - 1].toLowerCase()) + (q === "dim" ? "°" : "") + (seventh ? "7" : "");
  return { deg, seventh, root: note, type, name: chordName(note, type), numeral };
}

// Progressions players name. Each step is [degree, seventh?]. Minor ones are written in the minor key's own degrees.
export const PROGRESSIONS = [
  { key: "pop", name: "Pop: I – V – vi – IV", mode: "major", steps: [[1], [5], [6], [4]] },
  { key: "fifties", name: "50s: I – vi – IV – V", mode: "major", steps: [[1], [6], [4], [5]] },
  { key: "jazz", name: "Jazz: ii – V – I", mode: "major", steps: [[2, true], [5, true], [1, true]] },
  { key: "blues", name: "12-bar blues", mode: "major", steps: [[1, true], [1, true], [1, true], [1, true], [4, true], [4, true], [1, true], [1, true], [5, true], [4, true], [1, true], [5, true]] },
  { key: "canon", name: "Canon: I – V – vi – iii – IV – I – IV – V", mode: "major", steps: [[1], [5], [6], [3], [4], [1], [4], [5]] },
  { key: "minorpop", name: "Minor: i – VI – III – VII", mode: "minor", steps: [[1], [6], [3], [7]] },
  { key: "andalusian", name: "Andalusian: i – VII – VI – V", mode: "minor", steps: [[1], [7], [6], [5]] },
];

/** A named progression in a key. The V of a minor key is borrowed from the harmonic minor (a major chord), as players do. */
export function progressionIn(root, key) {
  const p = PROGRESSIONS.find((x) => x.key === key);
  if (!p) return [];
  return p.steps.map(([deg, seventh]) => {
    const c = progressionChord(root, p.mode, deg, !!seventh);
    if (c && p.mode === "minor" && deg === 5 && !seventh) {
      const note = c.root;
      return { ...c, type: "major", name: chordName(note, "major"), numeral: "V" };
    }
    return c;
  });
}
