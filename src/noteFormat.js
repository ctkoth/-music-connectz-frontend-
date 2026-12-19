// SentenceZ's font family, text colour, and find & replace: the pure part (no imports of the editor), so it runs under plain node.
// Everything a member picks is checked against a closed list or a strict pattern, so what is saved in a note (and sent to Word)
// can only ever be one of our own fonts and a plain #rrggbb colour.

export const FONTS = [
  { key: "sans", label: "Sans", css: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif' },
  { key: "serif", label: "Serif", css: 'Georgia, "Times New Roman", Times, serif' },
  { key: "mono", label: "Mono", css: 'ui-monospace, "SF Mono", Menlo, Consolas, "Courier New", monospace' },
  { key: "hand", label: "Handwriting", css: '"Comic Sans MS", "Segoe Print", "Bradley Hand", cursive' },
  { key: "display", label: "Display", css: 'Impact, "Arial Black", "Helvetica Neue", sans-serif' },
];
export const cssOfFont = (key) => FONTS.find((f) => f.key === key)?.css || "";
/** A stored or pasted font-family string -> one of our keys, or "" (so a foreign font is dropped, never kept). */
export function fontKeyOf(css) {
  const c = String(css || "").toLowerCase();
  if (!c) return "";
  const hit = FONTS.find((f) => f.css.toLowerCase() === c) || FONTS.find((f) => c.split(",")[0].replace(/["']/g, "").trim() === f.css.split(",")[0].replace(/["']/g, "").trim().toLowerCase());
  return hit ? hit.key : "";
}

export const TEXT_COLORS = [
  { color: "#ef4444", label: "Red" }, { color: "#f97316", label: "Orange" }, { color: "#eab308", label: "Yellow" },
  { color: "#22c55e", label: "Green" }, { color: "#06b6d4", label: "Cyan" }, { color: "#3b82f6", label: "Blue" },
  { color: "#a855f7", label: "Purple" }, { color: "#ec4899", label: "Pink" },
];
const HEX = /^#[0-9a-f]{6}$/i;
/** "#ABCDEF" or "rgb(1, 2, 3)" -> "#abcdef", else "" (names, urls, anything else is refused). */
export function cleanTextColor(v) {
  const s = String(v || "").trim();
  if (HEX.test(s)) return s.toLowerCase();
  const m = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i.exec(s);
  if (!m) return "";
  const n = [m[1], m[2], m[3]].map(Number);
  return n.some((x) => x > 255) ? "" : `#${n.map((x) => x.toString(16).padStart(2, "0")).join("")}`;
}

/**
 * Where `query` is in `text`: [{start, end}], left to right, never overlapping. Empty query finds nothing.
 * `whole` matches whole words only; `matchCase` is exact case. Plain text, never a pattern.
 */
export function findMatches(text, query, { matchCase = false, whole = false } = {}) {
  const q = String(query || "");
  if (!q) return [];
  const hay = matchCase ? String(text) : String(text).toLowerCase();
  const needle = matchCase ? q : q.toLowerCase();
  const out = [];
  const word = /[\p{L}\p{N}_']/u;
  for (let at = hay.indexOf(needle); at !== -1; at = hay.indexOf(needle, at + needle.length)) {
    const end = at + needle.length;
    if (whole && ((at > 0 && word.test(text[at - 1])) || (end < text.length && word.test(text[end])))) continue;
    out.push({ start: at, end });
  }
  return out;
}
