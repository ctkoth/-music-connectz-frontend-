// Where the beats fall in a recording, to a hundredth of a BPM. A whole-number tempo a third of a BPM off is a sixteenth late by the end
// of a verse, so the tempo and the start are fitted to every hit in the file at once. Pure, so it runs under node.
//
// It listens below 150 Hz and above 4 kHz, where the kick and the hats are and a voice mostly is not, so it reads a finished song as well
// as a bare beat. It counts in four, so a waltz comes out wrong. It says nothing (null) when no pulse holds, which is the truth about a
// rubato piano or a pad.
import { biquadInto, highPass, lowPass } from "./mastering/dsp.js";

const HOP = 0.005;
const MIN_BPM = 60, MAX_BPM = 180;
const PACE = 108;             // half and double both fit, so between those the one nearer a walking pace is taken

const soften = (x) => Float32Array.from(x, (v, i) => 0.25 * (x[i - 1] || 0) + 0.5 * v + 0.25 * (x[i + 1] || 0));

/** The kick's band, the hats' and snares' band, and everything: for each, how much every moment is a hit (1 is average) and how loud it is.
 *  One value every HOP seconds. A band with nothing in it is left out. */
function bandsOf(mono, rate) {
  const hop = HOP * rate, half = Math.round(hop), n = Math.max(0, Math.floor(mono.length / hop) - 2), out = [];
  const twice = (f) => biquadInto(biquadInto(mono, f), f);
  for (const [x, weight] of [[twice(lowPass(rate, 150)), 1], [twice(highPass(rate, Math.min(4000, rate * 0.3))), 1], [mono, 0.5]]) {
    const loud = new Float32Array(n), rise = new Float32Array(n);
    let peak = 0, sum = 0;
    for (let f = 0; f < n; f++) {
      const at = Math.round(f * hop);
      let s = 0;
      for (let i = Math.max(0, at - half); i < at + half; i++) s += x[i] * x[i];
      loud[f] = Math.sqrt(s / (2 * half));
      if (loud[f] > peak) peak = loud[f];
    }
    if (peak < 1e-5) continue;
    for (let f = 2; f < n; f++) {
      const d = Math.log1p((200 * loud[f]) / peak) - Math.log1p((200 * loud[f - 2]) / peak);
      if (d > 0.15) { rise[f] = d; sum += d; }
    }
    if (sum > 0) out.push({ weight, loud, hits: soften(rise.map((v) => (v * n) / sum)) });
  }
  return out;
}

/** The pulse is good to a few milliseconds, and hats that swing pull it further than that. So this looks at the beats themselves, a
 *  millisecond at a time, in the two bands where drums are: where each hit climbs fastest. The sharper the climb the more it counts, so
 *  a singer easing into the beat does not drag it. */
function onTheHit(mono, rate, first, period) {
  const ms = rate / 1000, reach = Math.round(Math.min(45, period * 120)), beats = Math.floor((mono.length / rate - first - 0.2) / period), skip = Math.max(1, Math.floor(beats / 400)), found = [];
  for (const [filter, late] of [[highPass(rate, Math.min(4000, rate * 0.3)), 0], [lowPass(rate, 150), 3]]) {       // the low filter answers about 3 ms late
    const x = biquadInto(biquadInto(mono, filter), filter), rows = [];
    let loudest = 0;
    for (let k = 0; k < beats; k += skip) {
      const at = (first + k * period) * rate - reach * ms, e = new Float32Array(2 * reach);
      if (at < 0) continue;
      for (let i = 0; i < e.length; i++) {
        let s = 0;
        const a = Math.round(at + i * ms), z = Math.round(at + (i + 1) * ms);
        for (let j = a; j < z; j++) s += (x[j] || 0) ** 2;
        e[i] = Math.sqrt(s / (z - a));
        if (e[i] > loudest) loudest = e[i];
      }
      rows.push(e);
    }
    const quiet = loudest * 0.02;
    for (const e of rows) {
      let best = 0, where = 0;
      for (let i = 0; i + 3 < e.length; i++) { const d = Math.log((e[i + 3] + quiet) / (e[i] + quiet)); if (d > best) { best = d; where = i; } }
      if (best > 0.7) found.push([where + 2 - reach - late, best]);
    }
  }
  if (found.length < 12) return first;
  let half = found.reduce((s, [, w]) => s + w, 0) / 2;
  return first + found.sort((a, b) => a[0] - b[0]).find(([, w]) => (half -= w) <= 0)[0] / 1000;
}

const near = (b, pace, width) => Math.exp(-0.5 * (Math.log2(b / pace) / width) ** 2);

/** -> { bpm, first (seconds of the first beat), alt (the half or double-time reading), sure 0..1 } or null. `bpm` given: only the start and the
 *  last decimals are looked for near it. */
export function beatGrid(mono, rate, bpm = null) {
  const bands = bandsOf(mono, rate), n = bands[0]?.hits.length || 0;
  if (n < 1600) return null;                                     // under 8 seconds, or silence
  // A minute from the middle settles the tempo to a tenth; the whole song then settles the hundredths.
  const part = Math.min(n, Math.round(60 / HOP)), from = Math.floor((n - part) / 2), to = from + part;

  let guess = bpm;
  if (!bpm) {
    // How alike each band is to itself `lag` later: 1 is the same again, 0 is what chance gives. Band by band, because a kick landing where
    // the snare was is not the song coming round.
    const chance = bands.map(({ hits }) => { let m = 0, q = 0; for (let f = from; f < to; f++) { m += hits[f]; q += hits[f] ** 2; } m /= part; return [m * m, q / part - m * m || 1]; });
    const all = bands.reduce((s, b) => s + b.weight, 0), known = new Map();
    const alike = (lag) => {
      if (!known.has(lag)) known.set(lag, bands.reduce((t, { hits, weight }, i) => { let s = 0; for (let f = from + lag; f < to; f++) s += hits[f] * hits[f - lag]; return t + (weight * (s / (part - lag) - chance[i][0])) / chance[i][1]; }, 0) / all);
      return known.get(lag);
    };
    // A real tempo comes round after a beat, two, a bar and two bars. Two thirds of it lines up with plenty of hits too, but its bars do not.
    const comesRound = (b) => {
      const lag = 60 / b / HOP;
      let s = 0, k = 0;
      for (const [beats, loose, weight] of [[1, 1, 1], [2, 1, 1], [4, 2, 2], [8, 3, 1]]) {
        const mid = Math.round(beats * lag);
        if (mid + loose > part * 0.6) continue;
        let best = -1;
        for (let l = mid - loose; l <= mid + loose; l++) best = Math.max(best, alike(l));
        s += weight * best;
        k += weight;
      }
      return k ? s / k : 0;
    };
    let top = 0;
    for (let lag = Math.floor(60 / MAX_BPM / HOP); lag <= Math.ceil(60 / MIN_BPM / HOP); lag++) {
      if (!(alike(lag) > alike(lag - 1) && alike(lag) >= alike(lag + 1))) continue;
      const b = 60 / (lag * HOP), v = comesRound(b) * near(b, PACE, 1.6);
      if (v > top) { top = v; guess = b; }
    }
    if (!guess) return null;
    // The slower reading always looks a little more like itself, so between half and double the pace decides, where the evidence allows it.
    const found = comesRound(guess);
    guess = [guess, guess / 2, guess * 2].filter((b) => b >= MIN_BPM - 1 && b <= MAX_BPM + 1 && comesRound(b) > 0.6 * found).reduce((a, b) => (near(b, PACE, 1) > near(a, PACE, 1) ? b : a));
  }

  const hits = new Float32Array(n);
  for (const b of bands) for (let f = 0; f < n; f++) hits[f] += b.weight * b.hits[f];
  /** How much of the hits between two moments falls in step with `b`. */
  const inStep = (b, a = 0, z = n) => {
    const w = (2 * Math.PI * b * HOP) / 60;
    let c = 0, s = 0, sum = 0;
    for (let f = a; f < z; f++) if (hits[f]) { c += hits[f] * Math.cos(w * f); s += hits[f] * Math.sin(w * f); sum += hits[f]; }
    return sum ? Math.hypot(c, s) / sum : 0;
  };
  const GRID = [1, 2, 3, 4, 6];                                  // beats, eighths, a shuffle's thirds, sixteenths, sixths
  const closest = (g, reach, step, a, z) => {
    const fit = (b) => GRID.reduce((t, k) => t + inStep(k * b, a, z), 0);
    let best = g, top = fit(g);
    for (let b = g - reach; b <= g + reach; b += step) { const v = fit(b); if (v > top) { top = v; best = b; } }
    return best;
  };
  const best = Math.round(closest(closest(closest(guess, Math.max(1, guess * 0.012), 0.1, from, to), 0.08, 0.02, 0, n), 0.015, 0.005, 0, n) * 100) / 100;
  const sure = Math.max(...GRID.map((k) => inStep(k * best)));
  if (sure < 0.12) return null;

  // Every place in the beat is tried, so a shuffle does as well as straight sixteenths. The off-beat can be just as busy; what it lacks is the
  // snare and the "one", so the beat is where the bar's strongest place is, the kick's band and the snare's counted alike.
  const period = 60 / best, step = period / HOP, drums = bands.filter((b) => b.weight === 1);
  const struck = (drums.length ? drums : bands).map(({ loud, hits: h }) => {
    const s = new Float32Array(n);
    let sum = 0;
    for (let f = 0; f < n - 12; f++) if (h[f]) { let e = 0; for (let j = 0; j < 12; j++) e += loud[f + j] ** 2; s[f] = Math.sqrt(e / 12) * ((h[f - 1] || 0) + 2 * h[f] + h[f + 1]); sum += s[f]; }
    return s.map((v) => (v * n) / (sum || 1));
  });
  const strength = (o) => struck.reduce((t, s) => {
    const sums = [0, 0, 0, 0], count = [0, 0, 0, 0];
    for (let f = o, k = 0; f < n - 12; f += step, k++) { sums[k & 3] += s[Math.round(f)]; count[k & 3]++; }
    const each = sums.map((v, i) => v / Math.max(1, count[i]));
    return t + Math.max(...each) + (each[0] + each[1] + each[2] + each[3]) / 8;
  }, 0);
  let most = 0, place = 0;
  for (let o = 0; o < step; o++) { const v = strength(o); if (v > most) { most = v; place = o; } }
  let first = onTheHit(mono, rate, (place - 1) * HOP, period);                           // a rise is seen one step after it starts
  if (first < -0.02) first += period;
  return { bpm: best, first: Math.max(0, first), alt: Math.round((best >= 100 ? best / 2 : best * 2) * 100) / 100, sure: Math.round(sure * 100) / 100 };
}
