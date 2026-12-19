// How the rhyme pad looks: the font size, a colour for each part of a song (intro, verse, chorus, bridge, outro) and a
// colour for each rhyme family. Pure, so node can test it; the pad only draws what this decides.
//
// The tier buys PICKING the colours, never whether the colours exist (the ladder rule): every member gets the defaults and the
// font size; Premium and StatZ choose each colour. A pick made on Premium is KEPT when a plan lapses and simply rests, and
// the defaults show until it is back, so nobody loses what they chose.

export const SECTIONS = [
  { key: "intro", label: "Intro", color: "#94a3b8" },
  { key: "verse", label: "Verse", color: "#60a5fa" },
  { key: "chorus", label: "Chorus", color: "#f472b6" },
  { key: "bridge", label: "Bridge", color: "#fbbf24" },
  { key: "outro", label: "Outro", color: "#a78bfa" },
];
// The eight rhyme-family colours the pad has always used (a ninth family is dotted, never a reused colour).
export const RHYME_COLORS = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"];

export const SIZE = { min: 12, max: 28, step: 2, def: 14 };
export const DEFAULTS = Object.freeze({
  size: SIZE.def,
  sections: Object.fromEntries(SECTIONS.map((s) => [s.key, s.color])),
  rhymes: RHYME_COLORS.slice(),
  fmt: {},
});

// Bold and italic per part of the song and per rhyme family, keyed "verse".."outro" and "r0".."r7". Value is "b", "i" or "bi".
export const FMT_KEYS = [...SECTIONS.map((s) => s.key), ...RHYME_COLORS.map((_, i) => `r${i}`)];
export const cleanFmt = (raw) => {
  const r = raw && typeof raw === "object" ? raw : {};
  const out = {};
  for (const k of FMT_KEYS) {
    const v = typeof r[k] === "string" ? r[k] : "";
    const f = (v.includes("b") ? "b" : "") + (v.includes("i") ? "i" : "");
    if (f) out[k] = f;
  }
  return out;
};
/** CSS for a key's bold / italic (empty string when neither). */
export const fmtCss = (fmt, key) => {
  const f = (fmt && fmt[key]) || "";
  return `${f.includes("b") ? "font-weight:700;" : ""}${f.includes("i") ? "font-style:italic;" : ""}`;
};
export const fmtStyle = (fmt, key) => {
  const f = (fmt && fmt[key]) || "";
  return { ...(f.includes("b") ? { fontWeight: 700 } : {}), ...(f.includes("i") ? { fontStyle: "italic" } : {}) };
};

export const canPickColors = (tier) => ["premium", "statz", "debug", "owner"].includes(String(tier || "").toLowerCase());

const HEX = /^#[0-9a-fA-F]{6}$/;
export const cleanColor = (v, fallback) => (typeof v === "string" && HEX.test(v.trim()) ? v.trim().toLowerCase() : fallback);

export function cleanSize(v) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return SIZE.def;
  return Math.min(SIZE.max, Math.max(SIZE.min, n));
}

/** Whatever was stored (or typed) -> a full, safe set. Junk becomes the default for that one slot, never a refusal. */
export function cleanPrefs(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const sec = r.sections && typeof r.sections === "object" ? r.sections : {};
  const rh = Array.isArray(r.rhymes) ? r.rhymes : [];
  return {
    size: cleanSize(r.size ?? SIZE.def),
    sections: Object.fromEntries(SECTIONS.map((s) => [s.key, cleanColor(sec[s.key], s.color)])),
    rhymes: RHYME_COLORS.map((c, i) => cleanColor(rh[i], c)),
    fmt: cleanFmt(r.fmt),
  };
}

/** What is DRAWN: the member's own colours only while their plan lets them pick; the size is theirs at every tier. */
export function effective(prefs, tier) {
  const p = cleanPrefs(prefs);
  return canPickColors(tier) ? p : { ...p, sections: { ...DEFAULTS.sections }, rhymes: DEFAULTS.rhymes.slice(), fmt: {} };
}

export const isCustom = (prefs) => {
  const p = cleanPrefs(prefs);
  return JSON.stringify({ s: p.sections, r: p.rhymes, f: p.fmt }) !== JSON.stringify({ s: DEFAULTS.sections, r: DEFAULTS.rhymes, f: {} });
};

// "Hook" is the word SentenceZ's own section button writes, and a hook is a chorus: it is coloured as one.
const NAMES = [...SECTIONS.map((s) => s.key), "hook"].join("|");
const BRACKETED = new RegExp(`^\\s*[\\[\\(\\{]\\s*(${NAMES})s?\\b[^\\]\\)\\}]*[\\]\\)\\}]\\s*:?\\s*$`, "i");
const PLAIN = new RegExp(`^\\s*(${NAMES})s?(?:\\s*\\d+)?\\s*:?\\s*$`, "i");
const LABELLED = new RegExp(`^\\s*(${NAMES})s?\\s*\\d*\\s*[:\\-–]\\s*$`, "i");

/** The part a header line names ("[Verse 2]", "(Chorus x2)", "Bridge:", "Outro"), or null if the line is just a lyric. */
export function headerOf(line) {
  const m = BRACKETED.exec(line) || PLAIN.exec(line) || LABELLED.exec(line);
  const k = m ? m[1].toLowerCase() : null;
  return k === "hook" ? "chorus" : k;
}

/**
 * One entry per line: {section, header}. A header sets the part for every line after it until the next header; lines before
 * any header belong to no part (and are drawn plain, never guessed). Nothing is inferred from how a line sounds.
 */
export function sectionsOf(lines) {
  let cur = null;
  return lines.map((l) => {
    const h = headerOf(l);
    if (h) { cur = h; return { section: h, header: true }; }
    return { section: cur, header: false };
  });
}

export const labelOf = (key) => SECTIONS.find((s) => s.key === key)?.label || key;

/** "#rrggbb" + alpha 0..1 -> rgba(), for the tint behind a part. */
export function tint(hex, alpha) {
  const h = cleanColor(hex, "#ffffff").slice(1);
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
