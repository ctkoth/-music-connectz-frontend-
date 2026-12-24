// Green screen (chroma key) as pure maths, so it runs under plain node and is tested there. render.js draws with it.
//
// A pixel is taken out by how close its COLOUR is to the picked one, with brightness left out of it, so a screen that
// is lit unevenly still goes. The distance is measured in units of the picked colour's own strength: 0 is that colour,
// 1 is plain grey. A grey shirt and white hair are therefore always 1 away, whichever colour was picked.
//
// It runs on the clip's OWN pixels, before its filter and adjustments, so the colour that was filmed is the colour that
// is matched and changing the look can never break the key.

const num = (v, d) => (v !== null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : d);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const CHROMA = {
  reach: { label: "Reach", min: 5, max: 80, default: 45, unit: "%", hint: "How far from the picked colour still counts as the screen. Raise it for shadows and creases; lower it if the person starts to disappear." },
  soft: { label: "Soft edge", min: 0, max: 40, default: 15, unit: "%", hint: "How gradually the edge fades. Raise it for hair." },
  spill: { label: "Clean the glow", min: 0, max: 100, default: 80, unit: "%", hint: "Takes the screen's colour off skin and hair that it bounced onto." },
};
export const SCREENS = [["#00b140", "Green"], ["#0047bb", "Blue"]];
export const DEFAULT_CHROMA = Object.freeze({ color: "#00b140", reach: CHROMA.reach.default, soft: CHROMA.soft.default, spill: CHROMA.spill.default });

/** Below this the picked colour is nearly grey, and matching it by colour would take out every grey in the picture. */
const MIN_STRENGTH = 25;

export const rgbOf = (hex) => {
  const n = parseInt(String(hex).slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const hexOf = (r, g, b) => `#${[r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("")}`;
const cbOf = (r, g, b) => -0.1687 * r - 0.3313 * g + 0.5 * b;
const crOf = (r, g, b) => 0.5 * r - 0.4187 * g - 0.0813 * b;
const strength = (r, g, b) => Math.hypot(cbOf(r, g, b), crOf(r, g, b));

/** The setting with every value in range, or null for "no green screen". */
export function cleanChroma(c) {
  if (!c || typeof c !== "object") return null;
  const out = { color: /^#[0-9a-f]{6}$/i.test(c.color || "") ? c.color.toLowerCase() : DEFAULT_CHROMA.color };
  for (const [k, s] of Object.entries(CHROMA)) out[k] = clamp(Math.round(num(c[k], s.default)), s.min, s.max);
  return out;
}

/** Why this colour can't be taken out, or null. */
export function chromaProblem(c) {
  if (!c) return null;
  return strength(...rgbOf(c.color)) < MIN_STRENGTH
    ? "That colour is nearly grey, black or white, so nothing is taken out. Pick a strong colour such as the green or blue of a screen."
    : null;
}

/** Take the colour out of `data` (RGBA bytes), in place: matched pixels go transparent, the edge fades, the glow is cleaned. */
export function keyPixels(data, chroma) {
  const c = cleanChroma(chroma);
  if (!c || chromaProblem(c)) return data;
  const [kr, kg, kb] = rgbOf(c.color);
  const kcb = cbOf(kr, kg, kb), kcr = crOf(kr, kg, kb), unit = Math.hypot(kcb, kcr);
  const lo = (c.reach / 100) * unit, hi = lo + (c.soft / 100) * unit, span = hi - lo;
  const lo2 = lo * lo, hi2 = hi * hi;
  // The glow is an excess of the screen's strongest channel. It comes down no lower than the larger of the other two,
  // which is why a yellow or a cyan keeps its colour.
  const m = kg >= kr && kg >= kb ? 1 : kb >= kr ? 2 : 0;
  const p = (m + 1) % 3, q = (m + 2) % 3, spill = c.spill / 100;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const x = -0.1687 * r - 0.3313 * g + 0.5 * b - kcb, y = 0.5 * r - 0.4187 * g - 0.0813 * b - kcr;
    const d2 = x * x + y * y;
    if (d2 <= lo2) data[i + 3] = 0;
    else if (d2 < hi2) {
      const t = (Math.sqrt(d2) - lo) / span;
      data[i + 3] = Math.round(data[i + 3] * t * t * (3 - 2 * t));
    }
    const top = Math.max(data[i + p], data[i + q]);
    if (data[i + m] > top) data[i + m] = Math.round(data[i + m] - (data[i + m] - top) * spill);
  }
  return data;
}

/** The colour of a small patch around (x, y), averaged so one noisy pixel is never the pick. */
export function patchColor(data, w, h, x, y, rad = 3) {
  let r = 0, g = 0, b = 0, n = 0;
  for (let j = Math.max(0, y - rad); j <= Math.min(h - 1, y + rad); j++) {
    for (let i = Math.max(0, x - rad); i <= Math.min(w - 1, x + rad); i++) {
      const k = (j * w + i) * 4;
      r += data[k]; g += data[k + 1]; b += data[k + 2]; n++;
    }
  }
  return n ? hexOf(r / n, g / n, b / n) : null;
}

/**
 * The screen's colour, read off the top and side edges of the picture, where a screen usually is and a person usually
 * is not. Null when no one strong colour fills at least a third of them: it says so rather than guessing.
 */
export function edgeColor(data, w, h) {
  const bins = new Map();
  const band = Math.max(1, Math.round(Math.min(w, h) * 0.05));
  let seen = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!(y < band || x < band || x >= w - band)) continue;
      seen++;
      const i = (y * w + x) * 4, r = data[i], g = data[i + 1], b = data[i + 2];
      if (strength(r, g, b) < MIN_STRENGTH) continue;
      const key = Math.round((Math.atan2(crOf(r, g, b), cbOf(r, g, b)) + Math.PI) / (Math.PI / 12)) % 24;
      const s = bins.get(key) || { n: 0, r: 0, g: 0, b: 0 };
      s.n++; s.r += r; s.g += g; s.b += b;
      bins.set(key, s);
    }
  }
  const best = [...bins.values()].sort((a, b) => b.n - a.n)[0];
  return best && best.n >= seen / 3 ? hexOf(best.r / best.n, best.g / best.n, best.b / best.n) : null;
}
