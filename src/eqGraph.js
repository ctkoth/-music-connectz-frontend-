// The EQ graph's arithmetic: where a frequency and a gain sit on the picture, what the response curve is, how a drag
// or a key press changes a band, and the factory presets. Pure, so it is tested under node. The curve is read from the
// same biquads the audio runs (src/mastering/strip.js `eqAt`), so what the graph shows is what the speakers do.
import { F, Q, BAND_TYPES, MAX_BANDS, cleanBands, defaultBands, hasGain, hasWidth, isCut, FILTER_TYPES, bandRoom } from "./eqbands.js";
import { eqAt } from "./mastering/strip.js";

/** The plot inside the SVG's own coordinate box (400 x 160). The margins hold the dB and frequency labels. */
export const VIEW = { w: 400, h: 160 };
export const PLOT = { x0: 34, x1: 394, y0: 8, y1: 140 };
/** The picture's dB scale, fixed, so a steep cut shows its depth. Gain limits (a plan's ±12 or ±18) only bound what a drag
 *  may set; they do not squeeze the picture. */
export const DISPLAY_DB = 18;
/** The curve is computed at this rate. Within a fraction of a dB below 10 kHz whatever the device rate is. */
export const CURVE_FS = 48000;
export const FREQ_TICKS = [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];
export const Q_STEP = 0.1;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Frequency to x inside the plot, on a log axis from F.min to F.max. */
export const xOfFreq = (f) => PLOT.x0 + (Math.log(clamp(f, F.min, F.max) / F.min) / Math.log(F.max / F.min)) * (PLOT.x1 - PLOT.x0);
/** x inside the plot back to a whole-Hz frequency. */
export const freqOfX = (x) => {
  const t = clamp((x - PLOT.x0) / (PLOT.x1 - PLOT.x0), 0, 1);
  return Math.round(F.min * Math.pow(F.max / F.min, t));
};
/** dB to y: +DISPLAY_DB at the top, 0 in the middle, −DISPLAY_DB at the bottom. */
export const yOfDb = (db) => PLOT.y0 + ((DISPLAY_DB - clamp(db, -DISPLAY_DB, DISPLAY_DB)) / (2 * DISPLAY_DB)) * (PLOT.y1 - PLOT.y0);
/** y back to dB, rounded to half a dB, the step the gain slider uses. */
export const dbOfY = (y) => {
  const db = DISPLAY_DB - ((clamp(y, PLOT.y0, PLOT.y1) - PLOT.y0) / (PLOT.y1 - PLOT.y0)) * 2 * DISPLAY_DB;
  return Math.round(clamp(db, -DISPLAY_DB, DISPLAY_DB) * 2) / 2;
};

/** A band's point on the picture. Cuts and notches have no gain, so they sit on the 0 dB line. */
export function nodeOf(band) {
  return { x: xOfFreq(band.f), y: yOfDb(hasGain(band.type) ? band.gain : 0) };
}

/** The response curve as [x, y] points across the plot, log-spaced. Clamped to the plot; a notch's deep bottom is the floor. */
export function curvePoints(bands, range = DISPLAY_DB, n = 160) {
  const list = cleanBands(bands, { gain: range });
  const pts = [];
  for (let i = 0; i < n; i++) {
    const f = F.min * Math.pow(F.max / F.min, i / (n - 1));
    const db = list.length ? eqAt({ bands: list }, CURVE_FS, f) : 0;
    // A notch's centre is −infinity on paper: the picture floors it at the bottom of the scale.
    pts.push([xOfFreq(f), yOfDb(Number.isFinite(db) ? db : -DISPLAY_DB)]);
  }
  return pts;
}

/** An SVG path for the curve: "M x y L x y …", rounded so the markup stays short. */
export function curvePath(bands, range, n) {
  return curvePoints(bands, range, n).map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
}

/**
 * A band moved by a pointer, given its position in the plot. Frequency follows x. Gain follows y only for bells and
 * shelves: a cut or a notch moves sideways, because its gain is not a thing you set.
 */
export function movedBand(band, x, y, range = 12) {
  const next = { ...band, f: clamp(freqOfX(x), F.min, F.max) };
  if (hasGain(band.type)) next.gain = clamp(dbOfY(y), -range, range);
  return next;
}

/** A key press or a wheel step on a band. Left/right move the frequency by a twelfth of an octave (a half with Shift). */
export function nudgedBand(band, key, { shift = false, range = 12 } = {}) {
  const next = { ...band };
  const oct = shift ? 1 / 2 : 1 / 12;
  const db = shift ? 1 : 0.5;
  switch (key) {
    case "ArrowLeft": next.f = clamp(Math.round(band.f / Math.pow(2, oct)), F.min, F.max); break;
    case "ArrowRight": next.f = clamp(Math.round(band.f * Math.pow(2, oct)), F.min, F.max); break;
    case "ArrowDown": if (hasGain(band.type)) next.gain = clamp(band.gain - db, -range, range); break;
    case "ArrowUp": if (hasGain(band.type)) next.gain = clamp(band.gain + db, -range, range); break;
    case "widen": if (hasWidth(band.type)) next.q = clamp(Math.round((band.q + Q_STEP) * 10) / 10, Q.min, Q.max); break;
    case "narrow": if (hasWidth(band.type)) next.q = clamp(Math.round((band.q - Q_STEP) * 10) / 10, Q.min, Q.max); break;
    default: break;
  }
  return next;
}

/** A new bell where a click landed on the graph, if the plan has room for one more band. */
export function bandAt(x, y, range, count, cap) {
  const room = bandRoom(count, cap);
  if (!room.ok) return null;
  return { type: "peaking", f: clamp(freqOfX(x), F.min, F.max), gain: clamp(dbOfY(y), -range, range), q: 1 };
}

/** The name a band is read by on the picture: "bell 1 kHz, +3 dB, Q 1.0". Used for the aria label. */
export function describeBand(band) {
  const hz = band.f >= 1000 ? `${Math.round(band.f / 100) / 10} kHz` : `${Math.round(band.f)} Hz`;
  const name = BAND_TYPES[band.type]?.label || band.type;
  const parts = [name.toLowerCase(), hz];
  if (hasGain(band.type)) parts.push(`${band.gain > 0 ? "+" : ""}${Number(band.gain).toFixed(1)} dB`);
  if (isCut(band.type)) parts.push(`${band.slope === 24 ? 24 : 12} dB per octave`);
  if (hasWidth(band.type)) parts.push(`width Q ${Number(band.q).toFixed(1)}`);
  return parts.join(", ");
}

/**
 * The factory presets. Written for this app: each is a few bands with a plain name and what it does, using the band
 * types we have. Every one fits the lowest plan's band count (3), so a Free member can apply any of them.
 */
export const EQ_PRESETS = [
  { key: "flat", label: "Flat", what: "Every band back to flat. Nothing changes the sound.", bands: () => defaultBands() },
  { key: "vocal", label: "Clean vocal", what: "Rolls off the rumble under the voice, eases a boxy 300 Hz and adds a little presence at 3 kHz.",
    bands: [{ type: "highpass", f: 90, slope: 12 }, { type: "peaking", f: 300, gain: -2.5, q: 1.4 }, { type: "peaking", f: 3000, gain: 2, q: 1 }] },
  { key: "boom", label: "Tame the boom", what: "A little less low shelf and a muddy dip around 220 Hz.",
    bands: [{ type: "lowshelf", f: 120, gain: -3, q: 1 }, { type: "peaking", f: 220, gain: -2, q: 1.2 }] },
  { key: "air", label: "Air", what: "Lifts the top end above 10 kHz.", bands: [{ type: "highshelf", f: 10000, gain: 3, q: 1 }] },
  { key: "warm", label: "Warm", what: "A little more low end and a little less top.",
    bands: [{ type: "lowshelf", f: 150, gain: 2, q: 1 }, { type: "highshelf", f: 9000, gain: -2, q: 1 }] },
  { key: "phone", label: "Telephone", what: "Keeps only the middle: a steep cut below 300 Hz and above 3.4 kHz.",
    bands: [{ type: "highpass", f: 300, slope: 24 }, { type: "lowpass", f: 3400, slope: 24 }] },
  { key: "hum", label: "Hum notches", what: "Two narrow notches at 60 Hz and its 120 Hz harmonic. In a 50 Hz country, move them to 50 and 100.",
    bands: [{ type: "notch", f: 60, q: 8 }, { type: "notch", f: 120, q: 8 }] },
];

/** The bands a preset sets, cleaned the same way a saved EQ is. */
export function presetBands(preset, range = 12) {
  const raw = typeof preset.bands === "function" ? preset.bands() : preset.bands;
  return cleanBands(raw, { gain: range });
}

/**
 * Whether a preset may replace the bands the member has. It replaces them, so it may hold no more bands than the plan
 * allows, unless the EQ already holds that many (a lapsed plan keeps what it has, the same rule as adding a band).
 */
export function presetRoom(presetCount, currentCount, cap) {
  if (cap === undefined || cap === null) return { ok: presetCount <= MAX_BANDS };
  const allowed = Math.max(cap, currentCount);
  return { ok: presetCount <= allowed && presetCount <= MAX_BANDS, allowed };
}

export { FILTER_TYPES };
