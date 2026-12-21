// What a tuner says about a pitch, in words, from cents (positive = SHARP, negative = FLAT).
//
// TunerZ printed "↓ N cents flat" when the cents were POSITIVE, so a sharp note was reported as flat and
// somebody following the arrow tuned the wrong way. The sign convention is the one findClosestNote uses:
// cents = 100 * (semitonesFromA4 - roundedSemitone), so above the note is positive.

/** Within this many cents a note is called in tune. Five is inside what most people can hear. */
export const IN_TUNE_CENTS = 5;

/** { state: "in"|"sharp"|"flat", cents: <abs>, text, action } — never guesses a state for no reading. */
export function tuneVerdict(cents) {
  if (cents == null || !Number.isFinite(cents)) return null;
  const abs = Math.abs(Math.round(cents));
  if (abs <= IN_TUNE_CENTS) return { state: "in", cents: abs, text: "In tune", action: "Hold it there" };
  return cents > 0
    ? { state: "sharp", cents: abs, text: `${abs} cents sharp`, action: "Bring it down" }
    : { state: "flat", cents: abs, text: `${abs} cents flat`, action: "Bring it up" };
}

// ---- Instruments, tunings and the arithmetic around them (TunerZ's second wave) ----
// A string is a note NAME ("E2"), and its frequency is computed from the name and the reference pitch, so a tuning can
// never carry a frequency typed wrong and "A4 = 432" moves every string at once.

export const A4_DEFAULT = 440;
export const A4_MIN = 415;   // baroque pitch
export const A4_MAX = 466;
export const clampA4 = (n) => Math.max(A4_MIN, Math.min(A4_MAX, Math.round(Number(n)) || A4_DEFAULT));

const SEMI = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };

/** "E2" → its frequency in Hz at the given A4. Anything that is not a note name gives null, never a guess. */
export function stringFreq(name, a4 = A4_DEFAULT) {
  const m = /^([A-G]#?)(-?\d)$/.exec(String(name));
  if (!m) return null;
  const midi = 12 * (Number(m[2]) + 1) + SEMI[m[1]];
  return clampA4(a4) * Math.pow(2, (midi - 69) / 12);
}

/** How far `freq` is from `target`, in cents. Positive is sharp, the same sign as findClosestNote. */
export function centsFrom(freq, target) {
  if (!(freq > 0) || !(target > 0)) return null;
  return 1200 * Math.log2(freq / target);
}

/** Which string a pitch is closest to, by cents (not Hz, so a low string and a high one are judged alike). */
export function nearestString(freq, freqs) {
  if (!(freq > 0) || !freqs.length) return null;
  let best = 0, bestAbs = Infinity;
  freqs.forEach((f, i) => {
    const c = centsFrom(freq, f);
    if (c != null && Math.abs(c) < bestAbs) { best = i; bestAbs = Math.abs(c); }
  });
  return best;
}

// Low string first, as a player counts them. Each tuning is a list of note names.
export const INSTRUMENTS = {
  guitar: { label: "Guitar", tunings: [
    { key: "standard", label: "Standard (EADGBE)", notes: ["E2", "A2", "D3", "G3", "B3", "E4"] },
    { key: "halfdown", label: "Half step down", notes: ["D#2", "G#2", "C#3", "F#3", "A#3", "D#4"] },
    { key: "fulldown", label: "Whole step down", notes: ["D2", "G2", "C3", "F3", "A3", "D4"] },
    { key: "dropd", label: "Drop D", notes: ["D2", "A2", "D3", "G3", "B3", "E4"] },
    { key: "dadgad", label: "DADGAD", notes: ["D2", "A2", "D3", "G3", "A3", "D4"] },
    { key: "openg", label: "Open G", notes: ["D2", "G2", "D3", "G3", "B3", "D4"] },
    { key: "opend", label: "Open D", notes: ["D2", "A2", "D3", "F#3", "A3", "D4"] },
    { key: "seven", label: "7-string", notes: ["B1", "E2", "A2", "D3", "G3", "B3", "E4"] },
  ] },
  bass: { label: "Bass guitar", tunings: [
    { key: "standard", label: "4-string (EADG)", notes: ["E1", "A1", "D2", "G2"] },
    { key: "dropd", label: "4-string, Drop D", notes: ["D1", "A1", "D2", "G2"] },
    { key: "five", label: "5-string (BEADG)", notes: ["B0", "E1", "A1", "D2", "G2"] },
  ] },
  ukulele: { label: "Ukulele", tunings: [
    { key: "standard", label: "Standard (GCEA)", notes: ["G4", "C4", "E4", "A4"] },
    { key: "baritone", label: "Baritone (DGBE)", notes: ["D3", "G3", "B3", "E4"] },
  ] },
  violin: { label: "Violin", tunings: [{ key: "standard", label: "Standard (GDAE)", notes: ["G3", "D4", "A4", "E5"] }] },
  viola: { label: "Viola", tunings: [{ key: "standard", label: "Standard (CGDA)", notes: ["C3", "G3", "D4", "A4"] }] },
  cello: { label: "Cello", tunings: [{ key: "standard", label: "Standard (CGDA)", notes: ["C2", "G2", "D3", "A3"] }] },
  mandolin: { label: "Mandolin", tunings: [{ key: "standard", label: "Standard (GDAE)", notes: ["G3", "D4", "A4", "E5"] }] },
  banjo: { label: "Banjo (5-string)", tunings: [
    { key: "standard", label: "Open G (gDGBD)", notes: ["G4", "D3", "G3", "B3", "D4"] },
  ] },
  chromatic: { label: "Chromatic (any note)", tunings: [{ key: "standard", label: "Any note", notes: [] }] },
};

export function tuningOf(instrument, key) {
  const inst = INSTRUMENTS[instrument] || INSTRUMENTS.guitar;
  return inst.tunings.find((t) => t.key === key) || inst.tunings[0];
}

/** The lowest pitch the detector has to hear for this tuning: a bass B0 is 31 Hz, which a floor of 55 Hz could never see. */
export function detectorFloorHz(notes, a4 = A4_DEFAULT) {
  const lows = notes.map((n) => stringFreq(n, a4)).filter(Boolean);
  if (!lows.length) return 55;
  return Math.max(24, Math.min(55, Math.floor(Math.min(...lows) * 0.8)));
}
