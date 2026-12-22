// The small, pure decisions Instrumental ConnectZ's screen makes. Kept out of the
// component so they run under plain node: which drum voice the preview uses, what
// the .mid is called, and which of the parts a member asked for did not come back.
// The loop, its keys and its price are the server's; this only chooses what to SHOW.
import { PROMPTZ } from "./resources.js";

/**
 * The preview's noise voice for a General MIDI drum note (the kick is its own
 * oscillator and never reaches here). Open hat (46) and the cymbals (49 and up)
 * ring for 0.4s; closed hats (42-45) are a short tick; everything below is a
 * snare/clap-sized burst.
 *
 * The ring was tested AFTER `pitch >= 42`, which every one of those notes also
 * satisfies, so the long branch could never run and an open hat or crash played
 * as a 60ms tick.
 */
export function drumVoice(pitch) {
  const hat = pitch >= 42;
  const ring = pitch === 46 || pitch >= 49;
  return {
    len: ring ? 0.4 : hat ? 0.06 : 0.15,
    filter: hat ? "highpass" : "bandpass",
    freq: hat ? 7000 : 1800,
  };
}

/**
 * The .mid's file name. '#' is spelled out before anything is stripped: it is not
 * a word character, so "F# minor" used to become "Fminor" — a different key — in
 * the member's downloads folder.
 */
export function midiName(work) {
  const slug = (t) => String(t || "").replace(/#/g, "sharp").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
  const genre = slug(work?.genre) || "instrumental";
  const key = String(work?.key || "").replace(/#/g, "sharp").replace(/[^\p{L}\p{N}]+/gu, "");
  return `${genre}-${key}-${work?.bpm}bpm.mid`;
}

/**
 * The instrument ids that were asked for and did not come back. The server's own
 * list (`missing`) wins when it sends one; otherwise it is the comparison of what
 * the piece was made for (`instruments`) against the parts it holds (`tracks`).
 * The model may return fewer parts than it was asked for, and that is still a
 * loop — so the only way anyone learns a part is absent is being told.
 */
export function missingParts(work) {
  if (Array.isArray(work?.missing)) return [...new Set(work.missing.map(String))];
  const asked = Array.isArray(work?.instruments) ? work.instruments : [];
  const got = new Set((work?.tracks || []).map((t) => t.instrument));
  return [...new Set(asked.filter((i) => !got.has(i)))];
}

/** "Piano and bass", "Piano, bass and drums" — the first as written, the rest lower-cased. */
export function joinParts(ids, labelOf) {
  const names = ids.map((i, n) => {
    const l = String(labelOf?.(i) || i);
    return n === 0 ? l : l.charAt(0).toLowerCase() + l.slice(1);
  });
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** "Piano and bass didn't come back." — or "" when everything did. */
export function missingLine(work, labelOf) {
  const ids = missingParts(work);
  return ids.length ? `${joinParts(ids, labelOf)} didn't come back.` : "";
}

/**
 * Whether the run that made this piece was charged, in the server's own words
 * for it. `charged_cents` is on the POST response (0 when a free prompt covered
 * the run). Without it — an older API — it says only what is certain: a loop
 * with a part missing is still a loop, and it counted as a normal run.
 */
export function chargeLine(run) {
  const c = run?.charged_cents;
  if (typeof c === "number") {
    return c > 0 ? `Charged as a normal run: −${c} ${PROMPTZ}.` : "Not charged — a free PromptZ covered it.";
  }
  return "It counted as a normal run.";
}

// ---- which sound each part plays ----------------------------------------------------------------------
// Instrumental ConnectZ's instrument ids -> the DAW's instrument keys (src/daw/instruments.js): the synth engine's
// patches where one fits, the original voices where it does not (a piano or an organ is not a synth patch, and
// pretending a pad is a piano would be a worse sound, not a better one). Drums are the DAW's own kit.
export const PART_SOUND = {
  piano: "piano", epiano: "synth:glass", organ: "organ", acoustic_guitar: "synth:pluck", electric_guitar: "synth:pluck",
  bass: "synth:sub", synth_bass: "synth:reese", strings: "synth:strings", choir: "synth:vocal", children_choir: "synth:childchoir",
  ghost_choir: "synth:ghostchoir", angel_choir: "synth:angelchoir", demon_choir: "synth:demonchoir", brass: "synth:brass",
  lead: "synth:supersaw", pad: "synth:ether", drums: "drums",
};
/**
 * The DAW's sound for a General MIDI program, for a part with no PART_SOUND entry (the catalogue's regional and
 * orchestral instruments). Each range is the nearest family of voices the engine has; it is an approximation, and the
 * picker says so for the catalogue's approximations. A program nobody maps is the piano, as before.
 */
export function soundForProgram(program) {
  const p = Number(program);
  if (!Number.isInteger(p) || p < 0 || p > 127) return "piano";
  if (p <= 15) return "piano";                 // pianos and chromatic percussion
  if (p <= 23) return "organ";                 // organs, accordion, harmonica
  if (p <= 31) return "synth:pluck";           // guitars and harps' plucked neighbours
  if (p <= 39) return "synth:sub";             // basses
  if (p <= 51) return "synth:strings";         // bowed and ensemble strings
  if (p <= 54) return "synth:vocal";           // voices
  if (p <= 63) return "synth:brass";           // brass
  if (p <= 71) return "synth:brass";           // reeds
  if (p <= 79) return "synth:ether";           // flutes and pipes
  if (p <= 95) return p <= 87 ? "synth:supersaw" : "synth:ether";  // synth leads and pads
  if (p <= 111) return "synth:pluck";          // ethnic plucked and bowed
  return "piano";
}
/** The DAW's sound for a part: its own patch where one fits, else the nearest by its General MIDI program. */
export const soundFor = (instrument, program) => PART_SOUND[instrument] || soundForProgram(program);
/** The regions the picker groups by, in the order the server sends (only those a part actually belongs to). */
export function regionsOf(instruments, order) {
  const present = new Set((instruments || []).map((i) => i.region).filter(Boolean));
  return (order || []).filter((r) => present.has(r));
}
/** By the part's name in the .mid (the server names each track by its label), for the hand-off to Arsenal. */
export function soundsByName(instruments) {
  return Object.fromEntries((instruments || []).map((i) => [i.label, soundFor(i.id, i.program)]));
}

// ---- a key picked by its note and its mode ----------------------------------------------------------
// The server's key names are "<note> <mode>" ("A minor", "F# major"). The picker splits one into its note
// and mode, and joins a note and a mode back into the exact name the server listed, so it never invents a key.
/** "F# minor" -> { root: "F#", mode: "minor" }. The mode is the last word; the note is everything before it. */
export function splitKey(name) {
  const s = String(name || "").trim();
  const i = s.lastIndexOf(" ");
  return i <= 0 ? { root: s, mode: "" } : { root: s.slice(0, i), mode: s.slice(i + 1) };
}
/** The distinct notes and modes the server offers, in the order it lists them. */
export function keyChoices(keys) {
  const roots = [], modes = [];
  for (const k of keys || []) {
    const { root, mode } = splitKey(k.key);
    if (!roots.includes(root)) roots.push(root);
    if (!modes.includes(mode)) modes.push(mode);
  }
  return { roots, modes };
}
/** The server's key name for a note and a mode, or "" when the server does not list that pair. */
export function keyFor(keys, root, mode) {
  return (keys || []).find((k) => { const p = splitKey(k.key); return p.root === root && p.mode === mode; })?.key || "";
}
/** The modes the server offers with this note, so a note is never paired with a mode it does not have. */
export function modesFor(keys, root) {
  return (keys || []).filter((k) => splitKey(k.key).root === root).map((k) => splitKey(k.key).mode);
}

// ---- how long a piece is ------------------------------------------------------------------------------
/** The lengths to offer: the server's rows, each with its own price; an older server's bare bar counts as loops. */
export function lengthsOf(s) {
  if (Array.isArray(s?.lengths) && s.lengths.length) return s.lengths;
  return (s?.bars || [4]).map((b) => ({ key: String(b), label: `${b} bars`, bars: b, allowed: true, written: null, sections: [] }));
}
/** The longest allowed length that is no longer than `bars` (a preset asks for 8 and the plan may write 4). */
export function lengthFor(lengths, bars) {
  const ok = (lengths || []).filter((l) => l.allowed !== false && !l.written);
  return (ok.filter((l) => l.bars <= bars).pop() || ok[0])?.key || "4";
}
/** What the request says: a loop by its bars, as always, and a longer piece by its name. */
export const lengthBody = (l) => (l?.written ? { length: l.key } : { bars: l?.bars || 4 });
/** "3:54" for a number of bars of 4/4 at a tempo, or "" when either is missing. */
export function pieceTime(bars, bpm) {
  const sec = Math.round((Number(bars) * 4 * 60) / Number(bpm));
  return Number.isFinite(sec) && sec > 0 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}` : "";
}
/** "Intro 8 · Verse 16 · Hook 8": the order it plays in, in bars. */
export const sectionLine = (sections) => (sections || []).map((x) => `${x.name} ${x.bars}`).join(" · ");
/**
 * What the preview plays, a stretch at a time: [{ from, to }] in beats. A loop is the whole of it twice. A longer piece
 * is its sections once each, from section `at` on, because rendering four minutes of six parts at once would not fit
 * in a phone's memory.
 */
export function previewChunks(work, at = 0) {
  const all = { from: 0, to: work.bars * 4 };
  if (!work.sections?.length) return [all, all];
  return work.sections.slice(at).map((x) => ({ from: x.start * 4, to: (x.start + x.bars) * 4 }));
}
/** The piece's tracks between two beats, moved to start at 0. */
export const tracksBetween = (tracks, from, to) => tracks.map((t) => ({
  ...t, notes: t.notes.filter((n) => n[1] >= from && n[1] < to).map(([p, s, ...rest]) => [p, s - from, ...rest]),
}));

// ---- which DAW it opens in ----------------------------------------------------------------------------
/** The DAWs share one engine and one MIDI window, so any of them opens a piece. The two beat builders lead (Corey). */
export const DAW_CHOICES = [
  ["fruitymobius", "Fruity Möbius 🍑"], ["intuition", "Intuition 💭"], ["studiodragon", "Studio Dragon 🐉"],
  ["arsenal", "Arsenal ⚔️"], ["formulawon", "FormulaWon 🚦"], ["azrael", "Azrael ☠️"],
  ["trumptoupee", "Trump Toupee 🤵🏼‍♂️"], ["witchcraft", "Witchcraft"],
];
