// Stem split (Intuition's Stem Splitter, first version): a mixed song cut into four parts by signal processing, on the device, with no AI.
//   Bass     everything below BASS_HZ
//   Drums    what is percussive: energy that is a short burst in time and spread across pitches (HPSS, Fitzgerald 2010)
//   Centre   what is sustained AND sits in the middle of the stereo picture (usually the lead vocal, but also a centred bass guitar or pad)
//   Other    what is sustained and to the sides, plus the remainder
// The four are made with masks that add up to exactly 1 at every point, so the four stems summed ARE the original (to rounding). That is the honest
// limit of the method: it cannot pull a voice out from under a guitar in the same place; it separates by WHERE and HOW a sound sits, not by what it is.
// Pure and tested. Heavy parts yield to the event loop so a screen stays alive.
import { fft } from "../mastering/dsp.js";

export const BASS_HZ = 140;
export const BASS_SOFT = 40;                // the bass mask fades out over this many Hz above BASS_HZ
export const MAX_SECONDS = 360;                  // memory, not a plan: a 3-minute stereo song holds about half a gigabyte while it works
const N = 2048, HOP = 1024, BINS = N / 2 + 1, KT = 9, KF = 9;   // frame, hop, bins, median lengths (time, frequency)
const SEG_SEC = 30, OVERLAP_SEC = 1;
export const STEMS = [
  { key: "drums", label: "Drums (percussive)" },
  { key: "bass", label: "Bass (under 140 Hz)" },
  { key: "centre", label: "Centre (vocal-like)" },
  { key: "other", label: "Other (sides and the rest)" },
];

const WIN = Float32Array.from({ length: N }, (_, i) => Math.sin((Math.PI * (i + 0.5)) / N));   // sine window: analysis × synthesis = Hann, which overlap-adds to 1 at 50%

function stft(x) {
  const frames = Math.max(1, Math.ceil((x.length + N) / HOP));
  const re = new Float32Array(frames * BINS), im = new Float32Array(frames * BINS);
  const r = new Float64Array(N), m = new Float64Array(N);
  for (let f = 0; f < frames; f++) {
    const s = f * HOP - N / 2;
    for (let i = 0; i < N; i++) { const k = s + i; r[i] = k >= 0 && k < x.length ? x[k] * WIN[i] : 0; m[i] = 0; }
    fft(r, m);
    for (let b = 0; b < BINS; b++) { re[f * BINS + b] = r[b]; im[f * BINS + b] = m[b]; }
  }
  return { re, im, frames };
}
function istft(re, im, frames, length) {
  const out = new Float32Array(length), r = new Float64Array(N), m = new Float64Array(N);
  for (let f = 0; f < frames; f++) {
    for (let b = 0; b < BINS; b++) { r[b] = re[f * BINS + b]; m[b] = -im[f * BINS + b]; }      // conjugate: the forward FFT run backwards gives the inverse
    for (let b = 1; b < N / 2; b++) { r[N - b] = r[b]; m[N - b] = -m[b]; }
    fft(r, m);
    const s = f * HOP - N / 2;
    for (let i = 0; i < N; i++) { const k = s + i; if (k >= 0 && k < length) out[k] += (r[i] / N) * WIN[i]; }
  }
  return out;
}

const tmp = new Float32Array(Math.max(KT, KF));
function median(vals, n) {                      // insertion sort on a handful of values
  for (let i = 0; i < n; i++) { const v = vals[i]; let j = i - 1; while (j >= 0 && tmp[j] > v) { tmp[j + 1] = tmp[j]; j--; } tmp[j + 1] = v; }
  return tmp[n >> 1];
}

/** Percussive share (0..1) at every time-frequency point, from the loudness picture: median across TIME keeps what is sustained, across FREQUENCY what is a burst. */
function percussiveMask(mag, frames) {
  const mp = new Float32Array(mag.length), win = new Float32Array(Math.max(KT, KF));
  const hh = KT >> 1, hf = KF >> 1;
  for (let f = 0; f < frames; f++) {
    for (let b = 0; b < BINS; b++) {
      let n = 0; for (let k = -hh; k <= hh; k++) { const ff = f + k; if (ff >= 0 && ff < frames) win[n++] = mag[ff * BINS + b]; }
      const H = median(win, n);
      n = 0; for (let k = -hf; k <= hf; k++) { const bb = b + k; if (bb >= 0 && bb < BINS) win[n++] = mag[f * BINS + bb]; }
      const P = median(win, n);
      const h2 = H * H, p2 = P * P;
      mp[f * BINS + b] = h2 + p2 > 1e-18 ? p2 / (h2 + p2) : 0.5;
    }
  }
  return mp;
}

const bassMask = (rate) => Float32Array.from({ length: BINS }, (_, b) => { const hz = (b * rate) / N; return hz <= BASS_HZ ? 1 : hz >= BASS_HZ + BASS_SOFT ? 0 : 1 - (hz - BASS_HZ) / BASS_SOFT; });

const tick = () => new Promise((r) => setTimeout(r, 0));

/** One stretch of the song (both channels) → four stems of the same length. Stems add back to the input. */
async function splitSegment(L, R, rate) {
  const a = stft(L), b = stft(R), frames = a.frames, size = a.re.length;
  const mag = new Float32Array(size);
  for (let i = 0; i < size; i++) mag[i] = Math.hypot(a.re[i] + b.re[i], a.im[i] + b.im[i]) / 2;
  await tick();
  const mp = percussiveMask(mag, frames);
  await tick();
  const bm = bassMask(rate);
  const keys = ["drums", "bass", "centre", "other"];
  const sp = {}; for (const k of keys) sp[k] = { lre: new Float32Array(size), lim: new Float32Array(size), rre: new Float32Array(size), rim: new Float32Array(size) };
  for (let f = 0; f < frames; f++) {
    for (let k = 0; k < BINS; k++) {
      const i = f * BINS + k;
      const ml = Math.hypot(a.re[i], a.im[i]), mr = Math.hypot(b.re[i], b.im[i]);
      const centre = ml + mr > 1e-12 ? (2 * Math.min(ml, mr)) / (ml + mr) : 0;        // 1 when both channels carry the same level (dead centre), 0 when only one does
      const mb = bm[k], rest = 1 - mb, perc = mp[i];
      const w = { bass: mb, drums: rest * perc, centre: rest * (1 - perc) * centre, other: rest * (1 - perc) * (1 - centre) };
      for (const key of keys) { const s = sp[key], g = w[key]; s.lre[i] = a.re[i] * g; s.lim[i] = a.im[i] * g; s.rre[i] = b.re[i] * g; s.rim[i] = b.im[i] * g; }
    }
    if (f % 400 === 399) await tick();
  }
  const out = {};
  for (const key of keys) { const s = sp[key]; out[key] = [istft(s.lre, s.lim, frames, L.length), istft(s.rre, s.rim, frames, R.length)]; }
  return out;
}

/** Split a stereo (or mono) buffer's channels into the four stems. `onProgress(0..1)` is called between stretches.
 *  Returns { stems: {key: [Float32Array L, Float32Array R]}, seconds } or throws a plain sentence when the input cannot be split. */
export async function splitStems(channels, rate, { onProgress } = {}) {
  if (!channels?.length || !channels[0]?.length) throw new Error("There is no sound to split.");
  if (channels[0].length / rate > MAX_SECONDS) throw new Error(`That is longer than ${MAX_SECONDS / 60} minutes. Cut it shorter first (split the clip, then pick one piece).`);
  const L = channels[0], R = channels[1] || channels[0], len = L.length;
  const seg = Math.round(SEG_SEC * rate), ov = Math.round(OVERLAP_SEC * rate);
  const out = {}; for (const { key } of STEMS) out[key] = [new Float32Array(len), new Float32Array(len)];
  const starts = []; for (let s = 0; s < len; s += seg) starts.push(s);
  for (let n = 0; n < starts.length; n++) {
    const from = Math.max(0, starts[n] - ov), to = Math.min(len, starts[n] + seg + ov);
    const part = await splitSegment(L.subarray(from, to), R.subarray(from, to), rate);
    for (let i = from; i < to; i++) {
      // each stretch is weighted so the overlaps cross-fade (weights of neighbours add to 1), and the stems still add to the input
      const lo = from > 0 ? Math.min(1, (i - from) / Math.max(1, 2 * ov)) : 1, hi = to < len ? Math.min(1, (to - i) / Math.max(1, 2 * ov)) : 1;
      const wgt = Math.min(lo, hi) >= 1 ? 1 : (from > 0 && i - from < 2 * ov ? (i - from) / (2 * ov) : (to < len && to - i < 2 * ov ? (to - i) / (2 * ov) : 1));
      for (const { key } of STEMS) { out[key][0][i] += part[key][0][i - from] * wgt; out[key][1][i] += part[key][1][i - from] * wgt; }
    }
    onProgress?.((n + 1) / starts.length);
    await tick();
  }
  return { stems: out, seconds: len / rate, mono: channels.length === 1 };
}
