// The one EQ band model: TrackZ's channel strip (src/mastering/strip.js) and every DAW's EQ effect
// (src/daw/plugins.js) both hold a list of these, so the two EQs gain and lose bands the same way.
//
// How many bands an EQ may have is the tier's (`eq_bands`, served by /limits/: Free 3, Premium 6,
// StatZ 12 — Corey's numbers). The count is applied where a band is ADDED, never by cutting a list:
// an EQ already over the count keeps playing every band, the same rule as tracks and presets.
// MAX_BANDS is the engine's own bound: no plan's number goes past it, and the owner's unlimited runs to it.
//
// Pure: no DOM, no Web Audio, so it is tested under plain node.

import { planWords } from "./tierCount.js";

export const BAND_TYPES = {
  lowshelf: { label: "Low shelf", short: "lows" },
  peaking: { label: "Bell", short: "bell" },
  highshelf: { label: "High shelf", short: "highs" },
  // Cuts: everything past the frequency is turned down, at 12 or 24 dB per octave. No gain: they are on, not turned up.
  highpass: { label: "High-pass (cut lows)", short: "high cut" },
  lowpass: { label: "Low-pass (cut highs)", short: "low cut" },
  // A narrow cut at one frequency, for a ring or a hum. Its width is the bell's Q.
  notch: { label: "Notch", short: "notch" },
};
/** A cut's steepness, in dB per octave. Only these two exist: 12 is one section, 24 is two cascaded. */
export const SLOPES = [12, 24];
/** Bands that cut rather than boost: they have no gain, and they change the sound whatever their gain is. */
export const CUT_TYPES = ["highpass", "lowpass"];
export const FILTER_TYPES = ["highpass", "lowpass", "notch"];
export const isCut = (type) => CUT_TYPES.includes(type);
export const hasGain = (type) => type === "lowshelf" || type === "highshelf" || type === "peaking";
export const hasWidth = (type) => type === "peaking" || type === "notch";
export const MAX_BANDS = 32;
export const F = { min: 20, max: 20000 };
export const Q = { min: 0.3, max: 8 };

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);

/** A whole EQ in three bands: shelve the lows and highs, one bell in the middle. Every plan's starting point. */
export const defaultBands = () => [
  { type: "lowshelf", f: 100, gain: 0, q: 1 },
  { type: "peaking", f: 1000, gain: 0, q: 1 },
  { type: "highshelf", f: 8000, gain: 0, q: 1 },
];

/**
 * The Q of each section in a Butterworth cut. A 12 dB/oct cut is one section at the Butterworth Q; a 24 dB/oct cut is
 * two sections, whose Qs multiply out to the flat (maximally smooth) response. `q` scales both, for a filter with
 * its own resonance (the DAW's filter effect); at the Butterworth default it is exactly the two classic values.
 */
export function slopeQs(slope, q = Math.SQRT1_2) {
  if (Number(slope) !== 24) return [q];
  const k = q / Math.SQRT1_2;
  return [0.5412 * k, 1.3066 * k];
}

/** Bands as stored: known types, numbers in range, at most MAX_BANDS. `gain` is the ± range in dB. */
export function cleanBands(raw, { gain = 18 } = {}) {
  return (Array.isArray(raw) ? raw : [])
    .filter((b) => b && BAND_TYPES[b.type] && Number.isFinite(Number(b.f)))
    .slice(0, MAX_BANDS)
    .map((b) => ({
      type: b.type,
      f: clamp(Math.round(Number(b.f)), F.min, F.max),
      // A cut and a notch have no gain; a shelf or bell keeps its own.
      gain: hasGain(b.type) ? clamp(num(b.gain, 0), -gain, gain) : 0,
      q: clamp(num(b.q, 1), Q.min, Q.max),
      ...(isCut(b.type) ? { slope: SLOPES.includes(Number(b.slope)) ? Number(b.slope) : 12 } : {}),
    }));
}

/** True when a band changes the sound. Cuts and notches always do: they are on by being there. */
export const bandOn = (b) => (FILTER_TYPES.includes(b.type) ? true : Math.abs(b.gain) > 0.01);

/** The tier's band count from /limits/: a number, null for unlimited, undefined while unknown. */
export const bandCap = (lim) => (lim && "eq_bands" in lim ? lim.eq_bands : undefined);
/** The plans above the member's band count, for the line under a locked "Add a band": served numbers only. */
export const bandsAbove = (lim) => planWords(lim, "eq_bands");

/** Whether a band can be added, and how many are left. Unknown or unlimited blocks nothing. */
export function bandRoom(count, cap) {
  if (cap === undefined || cap === null) return { ok: count < MAX_BANDS, left: null };
  return { ok: count < Math.min(cap, MAX_BANDS), left: Math.max(0, Math.min(cap, MAX_BANDS) - count) };
}

/** A new bell, placed in the middle of the widest empty stretch of the spectrum (in octaves). */
export function newBand(bands) {
  const fs = [F.min, ...bands.map((b) => b.f), F.max].map((f) => Math.log2(f)).sort((a, b) => a - b);
  let best = 0;
  for (let i = 1; i < fs.length - 1; i++) if (fs[i + 1] - fs[i] > fs[best + 1] - fs[best]) best = i;
  return { type: "peaking", f: Math.round(2 ** ((fs[best] + fs[best + 1]) / 2)), gain: 0, q: 1 };
}

export const fmtHz = (f) => (f >= 1000 ? `${Math.round(f / 100) / 10} kHz` : `${Math.round(f)} Hz`);
const sdb = (v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(Math.round(v * 10) / 10)} dB`;
/** One band in words: "lows +2 dB at 100 Hz", "−6 dB at 1.3 kHz", "high cut 24 dB/oct at 80 Hz", "notch at 1 kHz". */
export const bandWords = (b) => {
  if (isCut(b.type)) return `${BAND_TYPES[b.type].short} ${b.slope === 24 ? 24 : 12} dB/oct at ${fmtHz(b.f)}`;
  if (b.type === "notch") return `notch at ${fmtHz(b.f)}`;
  return b.type === "peaking" ? `${sdb(b.gain)} at ${fmtHz(b.f)}` : `${BAND_TYPES[b.type].short} ${sdb(b.gain)} at ${fmtHz(b.f)}`;
};
