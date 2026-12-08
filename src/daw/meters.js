// Readings for the effect meters. Pure, so the arithmetic is tested under node; the audio nodes are read in plugins.js.
// Every reduction here is a POSITIVE number of dB: how far a processor turned the sound down (0 = not at all).

// Chromium's compressor reports a small baseline (about 0.2 dB) even on silence. Below this it is not reduction, so the
// meter shows 0 rather than a number that would read as the effect working on nothing.
export const NOISE_FLOOR_DB = 0.25;

/** A DynamicsCompressorNode's `reduction` is negative dB (0 = nothing). Some browsers don't report it: that is null, not 0. */
export function nativeReductionDb(raw) {
  const r = Number(raw);
  if (!Number.isFinite(r)) return null;
  const db = Math.max(0, -r);
  return db < NOISE_FLOOR_DB ? 0 : db;
}

/** The bar's fill, 0 to 1, for a reduction. `full` is the reduction that fills the bar. */
export function reductionFraction(db, full = 24) {
  if (!Number.isFinite(db) || db <= 0) return 0;
  return Math.min(1, db / full);
}

/** The words under the bar: always the number, never a bare bar. */
export function reductionLabel(db, { verb = "Gain reduction" } = {}) {
  if (db == null || !Number.isFinite(db)) return "Not reporting yet";
  return `${verb} ${db.toFixed(1)} dB`;
}

/**
 * The words under the bar, for every state the panel can be in. `reading` is undefined before the first look, null when
 * nothing is playing, otherwise what the engine reported. Pure on purpose: the FIRST render has no reading yet, and the
 * panel once threw on exactly that (it read `reading.reduction` on undefined), so that case is tested here.
 */
export function meterText(reading, { type, verb } = {}) {
  if (reading === null) return "Press Play to see this move.";
  const db = reading?.reduction;
  if (reading && db == null && type === "duck") return "Pick a sidechain track to see it duck.";
  return reductionLabel(db ?? null, { verb });
}

/**
 * Spectrum bins (dB per bin, from AnalyserNode.getFloatFrequencyData) as canvas points on a LOG frequency axis
 * between fMin and fMax, with the level between minDb (bottom) and maxDb (top). Bins below fMin or above fMax are left out.
 * Returns [[x, y], ...] in the width and height given.
 */
export function binsToPoints(bins, { sampleRate, fftSize, width, height, fMin = 20, fMax = 20000, minDb = -90, maxDb = 0 }) {
  const pts = [];
  if (!bins || !bins.length || !sampleRate || !fftSize || !(width > 0) || !(height > 0)) return pts;
  const span = Math.log(fMax / fMin);
  const binHz = sampleRate / fftSize;
  for (let i = 1; i < bins.length; i++) {
    const hz = i * binHz;
    if (hz < fMin || hz > fMax) continue;
    const x = (Math.log(hz / fMin) / span) * width;
    const d = Number.isFinite(bins[i]) ? Math.min(maxDb, Math.max(minDb, bins[i])) : minDb;
    const y = height - ((d - minDb) / (maxDb - minDb)) * height;
    pts.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
  }
  return pts;
}
