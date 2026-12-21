// Pitch detection for TunerZ, kept out of the component so it can be tested with generated tones under plain node.

// Pitch detection by the McLeod method (NSDF), replacing a hand-rolled
// autocorrelation that had two faults a tuner cannot afford.
//
//   * It was AMPLITUDE-SENSITIVE. The old score was
//     `1 - Σ|x[i] - x[i+τ]| / N`, a raw difference with no normalisation, so
//     a quiet signal produced small differences, a value near 1, and sailed
//     past the fixed `> 0.9` threshold. A quiet room gave confident nonsense
//     instead of "no signal".
//   * It RETURNED ON THE FIRST peak it liked, scanning lags upward — so it
//     took the smallest period above threshold, which is how a detector locks
//     onto a harmonic and reports the note an octave up.
//
// The NSDF is normalised into [-1, 1] by construction, so one clarity
// threshold means the same thing at any volume. And the fundamental is chosen
// as the FIRST key maximum within `NSDF_K` of the highest one, which is the
// standard octave-safe pick: a harmonic peak is never taller than the
// fundamental's by more than that margin, so preferring the earliest tall
// peak keeps the period whole.
export const NSDF_K = 0.9;          // how close to the best peak still counts
export const NSDF_MIN_CLARITY = 0.5; // below this it is noise, not a note
export const RMS_GATE = 0.01;
export const PITCH_MIN_HZ = 55;      // A1 — below any voice or guitar string
export const PITCH_MAX_HZ = 1400;    // above the top of a soprano's range

export function autoCorrelate(buffer, sampleRate, minHz = PITCH_MIN_HZ) {
  const SIZE = buffer.length;

  let rms = 0;
  for (let i = 0; i < SIZE; i++) rms += buffer[i] * buffer[i];
  rms = Math.sqrt(rms / SIZE);
  if (rms < RMS_GATE) return -1;

  // Only lags that could be a musical pitch. Bounding this is what keeps an
  // O(n²) detector inside a 60fps frame.
  const minLag = Math.max(2, Math.floor(sampleRate / PITCH_MAX_HZ));
  const maxLag = Math.min(Math.floor(sampleRate / minHz),
                          Math.floor(SIZE / 2));
  if (maxLag <= minLag + 2) return -1;

  const window = SIZE - maxLag;
  const nsdf = new Float32Array(maxLag + 1);
  for (let tau = minLag; tau <= maxLag; tau++) {
    let acf = 0, norm = 0;
    for (let i = 0; i < window; i++) {
      const a = buffer[i], b = buffer[i + tau];
      acf += a * b;
      norm += a * a + b * b;
    }
    nsdf[tau] = norm > 0 ? (2 * acf) / norm : 0;
  }

  // Key maxima: the tallest point of each positive run. The FIRST run is skipped: near zero lag the signal is still
  // correlated with itself, so a low note (a bass E1 is 41 Hz, a guitar's low E 82 Hz) shows a tall "peak" right at the
  // shortest lag, which read as a 1400 Hz pitch and was thrown out as out of range — the low strings were never heard.
  // The real period is the first peak after the curve has gone negative (McLeod and McCartney's rule).
  const peaks = [];
  let i = minLag;
  while (i <= maxLag && nsdf[i] > 0) i++;
  while (i <= maxLag) {
    if (nsdf[i] > 0) {
      let top = i;
      while (i <= maxLag && nsdf[i] > 0) {
        if (nsdf[i] > nsdf[top]) top = i;
        i++;
      }
      peaks.push(top);
    } else i++;
  }
  if (!peaks.length) return -1;

  let best = peaks[0];
  for (const p of peaks) if (nsdf[p] > nsdf[best]) best = p;
  if (nsdf[best] < NSDF_MIN_CLARITY) return -1;

  const cutoff = NSDF_K * nsdf[best];
  const chosen = peaks.find((p) => nsdf[p] >= cutoff) ?? best;

  // Parabolic interpolation — a lag is a whole number of samples, and a note
  // is not, so without this the reading quantises and the cents jump.
  const y1 = nsdf[chosen - 1] ?? nsdf[chosen];
  const y2 = nsdf[chosen];
  const y3 = nsdf[chosen + 1] ?? nsdf[chosen];
  const denom = 2 * (2 * y2 - y1 - y3);
  const period = chosen + (denom !== 0 ? (y3 - y1) / denom : 0);

  const hz = period > 0 ? sampleRate / period : -1;
  return hz >= minHz && hz <= PITCH_MAX_HZ ? hz : -1;
}

