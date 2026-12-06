// The radar on a score card, as geometry.
//
// Each spoke is ONE real score out of ten, and the shape is those scores joined: a vertex sits `value / 10` of the
// way out its spoke, the first spoke straight up and the rest clockwise. That is the rule the card's PICTURE follows
// too (cardimage.radar_points on the server), so the chart in the app and the one that gets posted are the same
// shape. Nothing here rounds, smooths, pads or invents a number:
//
//   - a part with no number (or one outside 0..10, which is not a rating) is NOT drawn, never drawn as a zero;
//   - under three real numbers there is no shape to draw, and the answer is null;
//   - the numbers beside the chart are the same numbers the vertices came from.
//
// Pure, so a test can hold every vertex to the number it came from. No React, no DOM, nothing from import.meta.env.

export const MIN_SPOKES = 3;
export const TOP = 10;

/** A real score: a finite number from 0 to 10. Anything else is not a rating and is never drawn. */
export const isScore = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= TOP;

/** The parts that can sit on the chart, in the order the server sent them (the instrument's own order). */
export function drawable(parts) {
  return (Array.isArray(parts) ? parts : []).filter((p) => p && p.label && isScore(p.value));
}

/** Angle of spoke i of n: the first straight up, the rest clockwise (the screen's y grows downward). */
export const angleOf = (i, n) => -Math.PI / 2 + (2 * Math.PI * i) / n;

/** The point `frac` (0..1) of the way out spoke i of n, round (cx, cy) with the given radius. */
export function pointAt(i, n, frac, cx, cy, radius) {
  const a = angleOf(i, n);
  return { x: cx + radius * frac * Math.cos(a), y: cy + radius * frac * Math.sin(a) };
}

/** A spoke's name without its emoji or marks ("Flow 🌊" -> "Flow"), because an emoji is the legend's job and a
 *  glyph at 10px on a chart is a smudge. The label is the server's; this only trims what is not a word. */
export function plainName(label) {
  const s = String(label || "").replace(/[^\p{L}\p{N}\s&'’-]/gu, "").replace(/\s+/g, " ").trim();
  return s || String(label || "").trim();
}

/** A name over two lines at most, split at a space when it is long ("Harmony & Melody" -> two lines), so a side spoke
 *  does not run off the edge of a phone. A short name stays one line. */
export function nameLines(label, max = 11) {
  const name = plainName(label);
  if (name.length <= max || !name.includes(" ")) return [name];
  // An "&" belongs to the word before it ("Harmony &" over "Melody"), so no line starts on a bare connector.
  const words = [];
  for (const w of name.split(" ")) {
    if (w === "&" && words.length) words[words.length - 1] += " &";
    else words.push(w);
  }
  if (words.length < 2) return [name];
  let best = [name];
  let bestWorst = name.length;
  for (let cut = 1; cut < words.length; cut++) {
    const lines = [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
    const worst = Math.max(lines[0].length, lines[1].length);
    if (worst < bestWorst) { best = lines; bestWorst = worst; }
  }
  return best;
}

/** Which way a spoke's name leans: the sides push outward, the top and bottom centre. */
export function anchorOf(i, n) {
  const c = Math.cos(angleOf(i, n));
  return Math.abs(c) < 0.3 ? "middle" : c > 0 ? "start" : "end";
}

const r2 = (x) => Math.round(x * 100) / 100;

/** The whole chart for a card's parts, or null when there is no shape to draw (under three real numbers).
 *
 *  `width` x `height` is the drawing's own box; `radius` the length of a spoke at 10/10. The vertices are kept
 *  unrounded in `points` (a test holds each to its number); `polygon` is the same points as an SVG string. */
export function radarShape(parts, { width = 360, height = 260, radius = 78 } = {}) {
  const shown = drawable(parts);
  const n = shown.length;
  if (n < MIN_SPOKES) return null;
  const cx = width / 2;
  const cy = height / 2 + 2;
  const spokes = shown.map((p, i) => {
    const tip = pointAt(i, n, 1, cx, cy, radius);
    const at = pointAt(i, n, p.value / TOP, cx, cy, radius);
    const lab = pointAt(i, n, 1, cx, cy, radius + 14);
    return {
      key: p.key ?? String(i), label: p.label, value: p.value,
      angle: angleOf(i, n), tip, at, lab,
      anchor: anchorOf(i, n), lines: nameLines(p.label),
      // The top spoke's name sits above its tip and the bottom one's below, the sides centre on the spoke.
      top: Math.sin(angleOf(i, n)) < -0.3, bottom: Math.sin(angleOf(i, n)) > 0.3,
    };
  });
  const rings = [0.25, 0.5, 0.75, 1].map((frac) => ({
    frac,
    points: spokes.map((_, i) => pointAt(i, n, frac, cx, cy, radius)),
  }));
  const poly = (pts) => pts.map((q) => `${r2(q.x)},${r2(q.y)}`).join(" ");
  return {
    width, height, cx, cy, radius, n,
    spokes,
    points: spokes.map((s) => s.at),
    polygon: poly(spokes.map((s) => s.at)),
    rings: rings.map((r) => ({ frac: r.frac, polygon: poly(r.points) })),
  };
}

/** What a screen reader gets for the chart: every part with its real number, in the instrument's order. */
export function radarSummary(parts) {
  const shown = drawable(parts);
  if (shown.length < MIN_SPOKES) return "";
  const fmt = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
  return `Skill breakdown: ${shown.map((p) => `${plainName(p.label)} ${fmt(p.value)} out of 10`).join(", ")}.`;
}
