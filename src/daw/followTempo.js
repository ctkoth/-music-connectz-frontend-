// Smart Tempo's "follow a live player": a clip played without a click drifts, so one BPM never fits it. From the times of its hits (transients.js) this tracks
// the beat like a tapping foot (it predicts the next beat, looks for a hit near it, and corrects period and position a little each time), then writes
// one tempo per bar into the session's tempo map so the grid follows the player. It is a beat tracker for clear, steady-feel playing: it does not know
// swing, rubato with no pulse, or a clip with few hits, and it says when it has too little to go on. Pure and tested.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const MIN_HITS = 8;

/** Beat times (seconds) following the hits, starting at the first hit, at about `bpm0`. */
export function trackBeats(hits, bpm0) {
  const h = [...hits].filter(Number.isFinite).sort((a, b) => a - b);
  if (h.length < MIN_HITS || !(bpm0 > 0)) return [];
  const p0 = 60 / bpm0; let period = p0, t = h[0];
  const beats = [t], end = h[h.length - 1] + p0 * 0.5;
  for (let guard = 0; guard < 20000 && t < end; guard++) {
    const pred = t + period;
    let best = null;
    for (const x of h) { if (x > pred + 0.3 * period) break; if (Math.abs(x - pred) <= 0.3 * period && (best == null || Math.abs(x - pred) < Math.abs(best - pred))) best = x; }
    if (best != null) { const err = best - pred; period = clamp(period + 0.35 * err, p0 * 0.6, p0 * 1.6); t = pred + 0.6 * err; } else t = pred;
    beats.push(t);
  }
  return beats;
}

/** One tempo per bar from the beat times: { bpm (the first bar's), tempos: [{ bar, bpm }] }. Changes under `minStep` BPM are left out so a steady player gets a steady map. */
export function tempoMapFrom(beats, { perBar = 4, minStep = 1.5, maxChanges = 60 } = {}) {
  const bars = [];
  for (let b = 0; b + perBar < beats.length; b += perBar) bars.push((60 * perBar) / (beats[b + perBar] - beats[b]));
  if (bars.length < 2) return null;
  const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const smooth = bars.map((_, i) => med(bars.slice(Math.max(0, i - 1), i + 2)));
  const q = smooth.map((v) => Math.round(clamp(v, 30, 300) * 2) / 2);
  const tempos = []; let last = q[0];
  for (let i = 1; i < q.length && tempos.length < maxChanges; i++) if (Math.abs(q[i] - last) >= minStep) { tempos.push({ bar: i + 1, bpm: q[i] }); last = q[i]; }
  return { bpm: q[0], tempos, bars: q.length };
}

/** The starting tempo from the player's own first hits: the middle gap between neighbouring hits, folded into 70-160 BPM. 0 when there is too little. */
export function startTempo(hits, { n = 12 } = {}) {
  const h = [...hits].filter(Number.isFinite).sort((a, b) => a - b).slice(0, n + 1);
  const gaps = h.slice(1).map((x, i) => x - h[i]).filter((g) => g > 0.12).sort((a, b) => a - b);
  if (gaps.length < 4) return 0;
  let bpm = 60 / gaps[Math.floor(gaps.length / 2)];
  while (bpm < 70) bpm *= 2;
  while (bpm > 160) bpm /= 2;
  return bpm;
}
