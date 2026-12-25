// Ride the beat: where each syllable of a rap landed against the beat it was rapped over.
//
// It is a MEASUREMENT OF ONE RUN, never a rating. A rapper decides where their flow sits, so nothing here says a syllable was
// "wrong": the run's own pocket (how far ahead of or behind the beat it sits on the whole) is found first, and what is counted is
// how many syllables landed in it. Pure (numbers and Float32Arrays in, plain objects out), so it runs under node.

// ---- Syllables -----------------------------------------------------------------------------------------------------------
//
// A syllable is a peak in the loudness of the band the vowels live in: an "s" or a breath is above it and a thump is below it,
// so neither is counted. Checked against 2,355 synthesised syllables at 150 to 280 words a minute (their vowel times are known):
// 98% found, 2 to 3% extra, half of them within 8 ms and four in five within 25 ms. Its TIME is where that loudness reaches half of the peak, which is close to where a listener hears the
// syllable fall (its "P-centre"), rather than where its first consonant began.

const BAND = [300, 2500];
const HOP = 0.004;            // seconds between loudness readings
const WINDOW = 0.036;         // each one looks this wide, so one deep voice's pulses don't read as syllables
const DIP_DB = 3;             // how far the loudness has to fall between two syllables
const RANGE_DB = 22;          // quieter than this under the loud part of the take is not a syllable
const MIN_GAP = 0.065;        // the fastest rap there is stays under 15 a second

function biquad(x, rate, hz, kind) {
  const w = (2 * Math.PI * hz) / rate, c = Math.cos(w), a = Math.sin(w) / Math.SQRT2, n = 1 + a;
  const b1 = kind === "low" ? (1 - c) / n : -(1 + c) / n, b0 = kind === "low" ? b1 / 2 : -b1 / 2, a1 = (-2 * c) / n, a2 = (1 - a) / n;
  const out = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const y = b0 * (x[i] + x2) + b1 * x1 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = y; out[i] = y;
  }
  return out;
}

/** Loudness of the voice band in dB, one reading every HOP seconds. Reading f is centred on f * HOP. */
export function voiceLoudness(mono, rate) {
  let x = mono;
  for (const [hz, kind] of [[BAND[0], "high"], [BAND[0], "high"], [BAND[1], "low"], [BAND[1], "low"]]) x = biquad(x, rate, hz, kind);
  const half = Math.round((WINDOW * rate) / 2), frames = Math.max(0, Math.floor(x.length / rate / HOP));
  const shape = Float64Array.from({ length: half * 2 + 1 }, (_, i) => 0.5 + 0.5 * Math.cos((Math.PI * (i - half)) / (half + 1)));
  const sum = shape.reduce((s, v) => s + v, 0), db = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    const mid = Math.round(f * HOP * rate);
    let e = 0;
    for (let i = -half; i <= half; i++) { const v = x[mid + i] || 0; e += v * v * shape[i + half]; }
    db[f] = Math.max(-100, 10 * Math.log10(e / sum + 1e-12));
  }
  return db;
}

const pick = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(q * sorted.length)))];

/** The syllables in a recording of one voice: [{ t, db }], t in seconds from its start. */
export function syllablesIn(mono, rate, db = voiceLoudness(mono, rate)) {
  if (db.length < 10) return [];
  const sorted = Float32Array.from(db).sort(), loud = pick(sorted, 0.97), quiet = pick(sorted, 0.05);
  if (loud < -60 || loud - quiet < 8) return [];               // silence, or a steady noise with nothing said over it
  const need = Math.max(loud - RANGE_DB, quiet + 7), out = [];
  let low = 0, top = -1;                                       // the last quiet point, and the peak being climbed
  const keep = () => {
    if (top < 0 || db[top] < need) return;
    const goal = db[low] > db[top] - 6 ? (db[low] + db[top]) / 2 : db[top] - 6;
    let f = top;
    while (f > low && db[f - 1] >= goal) f--;
    const t = f > low ? (f - 1 + (goal - db[f - 1]) / Math.max(1e-6, db[f] - db[f - 1])) * HOP : f * HOP;
    const last = out.at(-1);
    if (last && t - last.t < MIN_GAP) { if (db[top] > last.db) last.db = db[top]; return; }
    out.push({ t, db: db[top] });
  };
  for (let f = 1; f < db.length; f++) {
    if (top < 0) {
      if (db[f] < db[low]) low = f;
      else if (db[f] - db[low] >= DIP_DB) top = f;
    } else if (db[f] > db[top]) top = f;
    else if (db[top] - db[f] >= DIP_DB) { keep(); low = f; top = -1; }
  }
  keep();
  return out;
}

/** Where the voice stops for long enough to take a breath: [{ from, to }] in seconds. A "p" or a "t" closes the mouth for far less. */
export const BREATH_GAP = 0.24;
export function gapsIn(db) {
  if (db.length < 10) return [];
  const sorted = Float32Array.from(db).sort(), need = Math.max(pick(sorted, 0.97) - RANGE_DB, pick(sorted, 0.05) + 7), out = [];
  let from = 0;
  for (let f = 0; f <= db.length; f++) {
    if (f < db.length && db[f] < need) continue;
    if ((f - from) * HOP >= BREATH_GAP) out.push({ from: from * HOP, to: f * HOP });
    from = f + 1;
  }
  return out;
}

/** The longest stretch with no room to breathe between `start` and `end`: { from, to, secs } or null when nothing was said. */
export function longestStretch(gaps, start, end) {
  let at = start, best = null;
  for (const g of [...gaps, { from: end, to: end }]) {
    const a = Math.max(start, at), b = Math.min(end, g.from);
    if (b - a > (best?.secs || 0)) best = { from: a, to: b, secs: b - a };
    at = Math.max(at, g.to);
  }
  return best && best.secs > 0.2 ? best : null;
}

// ---- Where they landed ---------------------------------------------------------------------------------------------------

/** Ways of cutting a beat. A flow is read as sixteenths unless another cut clearly fits it better. */
export const CUTS = { 4: "sixteenths", 3: "triplets", 6: "fast triplets", 8: "double time" };
const MIN_CELL = 75;          // ms: a cut finer than this at the tempo is finer than anybody raps
export const MIN_SYLLABLES = 12;
const SURE = 9;               // how far from chance (Rayleigh's n·r²) a run has to be before it is said to have a pocket at all

/** Positions counted in cells -> `z`, how far from chance their sameness is (Rayleigh's n·r²: 1 is what chance gives, over 9 is one in
 *  thousands), `tight` 0..1 the same with chance taken off, and `at`, where in the cell they sit (-0.5..0.5). */
function circle(cells) {
  let c = 0, s = 0;
  for (const p of cells) { c += Math.cos(2 * Math.PI * p); s += Math.sin(2 * Math.PI * p); }
  const n = cells.length, z = n ? (c * c + s * s) / n : 0;
  return { z, tight: n > 1 ? Math.max(0, (z - 1) / (n - 1)) : 0, at: Math.atan2(s, c) / (2 * Math.PI) };
}
const wrap = (v) => v - Math.round(v);
/** Sixteenth positions with the in-between ones (odd steps) moved back by `swing`, so a swung flow is read as sixteenths with a feel. */
const unswing = (p, at, swing) => { const x = p * 4 - at, k = [Math.floor(x) - 1, Math.floor(x), Math.floor(x) + 1, Math.floor(x) + 2].reduce((best, j) => (Math.abs(x - j - (j % 2 ? swing : 0)) < Math.abs(x - best - (best % 2 ? swing : 0)) ? j : best)); return { step: k, off: x - k - (k % 2 ? swing : 0) }; };

/** Sixteenths, straight or swung, whichever fits. Swing is only claimed when the on and the in-between syllables are each steady. */
function sixteenths(ps) {
  const flat = circle(ps.map((p) => p * 4));
  let best = { ...flat, swing: 0 };
  for (const lean of [flat.at, flat.at - 0.17, flat.at + 0.17]) {
    const even = [], odd = [];
    for (const p of ps) (Math.abs(Math.round(p * 4 - lean)) % 2 ? odd : even).push(p * 4);
    const e = circle(even), o = circle(odd), swing = wrap(o.at - e.at);
    if (e.z < 5 || o.z < 5 || swing < 0.06) continue;
    const both = circle(ps.map((p) => unswing(p, e.at, swing).off));
    if (both.tight > best.tight + 0.1) best = { ...both, at: e.at, swing };
  }
  return best;
}

/**
 * Syllable times (seconds from beat one, the device's own delay already taken off) against `bars` bars at `bpm`.
 * -> null when too little was said, else { n, cut, pocketMs, swingMs, windowMs, inPocket, byChance, avgMs, steady, bars: [{ n, cut, inPocket,
 *    avgMs, syllables: [{ t, beat, ms, in }] }], busiest: { bar, n, perSecond }, loosest }.
 * `beat` is where in its bar a syllable sat (0..4), `ms` how far it was from the pocket (minus: early).
 */
export function judgeFlow(times, { bpm, bars }) {
  const beat = 60000 / bpm, all = times.map((t) => (t * 1000) / beat).filter((p) => p > -0.4 && p < bars * 4 + 0.4);
  if (all.length < MIN_SYLLABLES) return null;
  const cuts = Object.keys(CUTS).map(Number).filter((d) => d === 4 || beat / d >= MIN_CELL);

  // How the beat is cut, and the pocket: where the run as a whole sits. A finer cut has to fit clearly better to be believed.
  const straight = sixteenths(all);
  let main = 4, fit = straight;
  for (const d of cuts) if (d !== 4) { const c = circle(all.map((p) => p * d)); if (c.tight > fit.tight + 0.15) { main = d; fit = { ...c, swing: 0 }; } }
  const swing = fit.swing, pocketMs = (fit.at * beat) / main, swingMs = (swing * beat) / main;

  const cell = (d) => beat / d, windowOf = (d) => Math.max(25, cell(d) * 0.2);
  const place = (p, d) => {
    if (d === 4) { const { step, off } = unswing(p, pocketMs / cell(4), swing); return { step, ms: off * cell(4) }; }
    const x = p * d - pocketMs / cell(d), step = Math.round(x);
    return { step, ms: (x - step) * cell(d) };
  };
  const tight = (ps, d) => circle(ps.map((p) => place(p, d).ms / cell(d))).tight;
  // Which bar each belongs to is decided on the main cut, so a syllable a hair early on "one" is the new bar's.
  const rows = Array.from({ length: bars }, () => []);
  for (const p of all) {
    const b = Math.floor(place(p, main).step / (main * 4));
    if (b >= 0 && b < bars) rows[b].push(p);
  }
  let n = 0, inPocket = 0, byChance = 0, sum = 0;
  const out = rows.map((ps, b) => {
    const base = tight(ps, main);
    const cut = ps.length < 5 ? main : cuts.reduce((best, d) => (tight(ps, d) > (best === main ? base : tight(ps, best)) + 0.35 ? d : best), main);
    const w = windowOf(cut), syllables = ps.map((p) => { const { ms } = place(p, cut); return { t: (p * beat) / 1000, beat: p - b * 4, ms: Math.round(ms), in: Math.abs(ms) <= w }; });
    const good = syllables.filter((x) => x.in).length, off = syllables.reduce((a, x) => a + Math.abs(x.ms), 0);
    n += ps.length; inPocket += good; sum += off; byChance += ps.length * Math.min(1, (2 * w) / cell(cut));
    return { n: ps.length, cut, inPocket: good, avgMs: ps.length ? Math.round(off / ps.length) : 0, syllables };
  });
  if (n < MIN_SYLLABLES) return null;
  const most = out.reduce((best, r, i) => (r.n > out[best].n ? i : best), 0);
  const loose = out.map((r, i) => ({ i, r })).filter(({ r }) => r.n >= 4 && r.inPocket < r.n).sort((a, b) => a.r.inPocket / a.r.n - b.r.inPocket / b.r.n || b.r.avgMs - a.r.avgMs)[0];
  return {
    n, cut: main, pocketMs: Math.round(pocketMs), swingMs: Math.round(swingMs), windowMs: Math.round(windowOf(main)), inPocket, byChance: Math.round(byChance),
    avgMs: Math.round(sum / n), steady: fit.z >= SURE && inPocket > byChance, bars: out,
    busiest: { bar: most, n: out[most].n, perSecond: Math.round((out[most].n / ((beat * 4) / 1000)) * 10) / 10 },
    loosest: loose ? loose.i : null,
  };
}

const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** The headline. Says "no steady pocket" when the run was no closer to one than talking over the beat would be. */
export function flowLine(r) {
  if (!r.steady) return `${plural(r.n, "syllable")}, spread across the beat with no steady pocket yet. A slower beat or shorter lines usually brings one out.`;
  return `${r.inPocket} of ${r.n} syllables in your pocket, on average ${r.avgMs} ms from the middle of it.`;
}
/** What the count would be with no aim at all, because a number means nothing without its floor. */
export const chanceLine = (r) => `Talking over the beat without aiming at it would put about ${r.byChance} of ${r.n} there.`;

/** Where the pocket sits. `measured`: the member measured this device's delay, so the number stands on its own. */
export function pocketLine(r, measured) {
  if (!r.steady) return "";
  // Read to the nearest 5 ms, because that is all it can promise: checked against speech of known timing it is 4 to 12 ms early.
  const ms = Math.round(Math.abs(r.pocketMs) / 5) * 5;
  const where = Math.abs(r.pocketMs) < 12 ? "Your pocket sits right on the beat." : `Your pocket sits about ${ms} ms ${r.pocketMs > 0 ? "behind" : "ahead of"} the beat.`;
  const swing = r.swingMs >= 12 ? ` You swing the in-between sixteenths about ${Math.round(r.swingMs / 5) * 5} ms late.` : "";
  return `${where}${swing}${measured ? "" : " That goes by the delay this device reports; measure it below for an exact number."}`;
}
export const cutLine = (r) => (r.cut === 4 ? "" : `You rapped in ${CUTS[r.cut]}.`);
export const busyLine = (r) => `Busiest bar: ${r.busiest.bar + 1}, ${plural(r.busiest.n, "syllable")}, ${r.busiest.perSecond} a second.`;
export function breathLine(stretch, bpm) {
  if (!stretch) return "";
  const bar = 240 / bpm, a = Math.floor(stretch.from / bar + 0.05) + 1, b = Math.max(a, Math.ceil(stretch.to / bar - 0.05));
  return `Longest stretch with no gap to breathe: ${stretch.secs.toFixed(1)} s, ${a === b ? `bar ${a}` : `bars ${a} to ${b}`}.`;
}

/** This run beside the last one on the same beat, tempo and length. Shares, because the two runs rarely have the same number of syllables. */
export function againstLast(last, r) {
  if (!last?.n || !r.steady) return "";
  const now = Math.round((100 * r.inPocket) / r.n), was = Math.round((100 * last.inPocket) / last.n);
  return now === was ? `The same share as last time (${was}%).` : now > was ? `Up from ${was}% to ${now}% since last time.` : `${was}% last time, ${now}% now.`;
}

// ---- The device's delay, and a beat that leaked into the microphone ------------------------------------------------------

export const TICK_HZ = 1800;
const TICK_WAIT = 0.45;       // Bluetooth headphones can take a third of a second

/** How long after each tick was played the microphone heard it. -> { delay, heard } or null when it did not, or not steadily. */
export function tickDelay(mono, rate, ticks, { wait = TICK_WAIT, need = 0.7 } = {}) {
  const hop = Math.max(1, Math.round(rate * 0.001)), half = Math.round(rate * 0.0025), frames = Math.floor(mono.length / hop), e = new Float32Array(frames);
  const cos = Float64Array.from({ length: half * 2 + 1 }, (_, i) => Math.cos((2 * Math.PI * TICK_HZ * i) / rate)), sin = Float64Array.from({ length: half * 2 + 1 }, (_, i) => Math.sin((2 * Math.PI * TICK_HZ * i) / rate));
  for (let f = 0; f < frames; f++) {
    let c = 0, s = 0;
    for (let i = -half; i <= half; i++) { const v = mono[f * hop + i] || 0; c += v * cos[i + half]; s += v * sin[i + half]; }
    e[f] = c * c + s * s;
  }
  const usual = pick(Float32Array.from(e).sort(), 0.5), found = [];
  for (const t of ticks) {
    const a = Math.max(0, Math.round((t * rate) / hop)), b = Math.min(frames, Math.round(((t + wait) * rate) / hop));
    let top = -1;
    for (let f = a; f < b; f++) if (top < 0 || e[f] > e[top]) top = f;
    if (top < 0 || e[top] < Math.max(1e-7, usual * 20)) continue;
    let f = top;
    while (f > a && e[f - 1] >= e[top] / 2) f--;
    found.push((f * hop) / rate - t);
  }
  if (!found.length) return null;
  const mid = pick([...found].sort((x, y) => x - y), 0.5), close = found.filter((d) => Math.abs(d - mid) <= 0.008);
  return close.length >= Math.max(3, Math.ceil(ticks.length * need)) ? { delay: close.reduce((x, d) => x + d, 0) / close.length, heard: close.length } : null;
}

/** Did the count-in come back through the microphone loudly enough for its drums to be counted as syllables? `db` is voiceLoudness of the take. */
export function beatLeaked(mono, rate, ticks, db) {
  const got = tickDelay(mono, rate, ticks);
  if (!got) return false;
  const loud = pick(Float32Array.from(db).sort(), 0.97);
  const levels = ticks.map((t) => { let m = -100; for (let f = Math.floor((t + got.delay) / HOP), end = f + Math.ceil(0.06 / HOP); f < end; f++) m = Math.max(m, db[f] ?? -100); return m; });
  return pick(levels.sort((a, b) => a - b), 0.5) >= loud - RANGE_DB;
}

// ---- The take ------------------------------------------------------------------------------------------------------------

/** The voice laid on the beat, the voice a little above it, peaking at -1 dBFS. `beat` is { left, right }; both start together. */
export function mixTake(voice, beat) {
  const n = Math.max(voice.length, beat.left.length), rms = (x, floor) => { let s = 0, c = 0; for (let i = 0; i < x.length; i += 3) if (Math.abs(x[i]) > floor) { s += x[i] * x[i]; c++; } return c ? Math.sqrt(s / c) : 0; };
  const v = rms(voice, 0.01), b = rms(beat.left, 0.01), up = v ? Math.min(20, (b || 0.1) / v) * 1.4 : 1;
  const left = new Float32Array(n), right = new Float32Array(n);
  let top = 0;
  for (let i = 0; i < n; i++) {
    const x = (voice[i] || 0) * up;
    left[i] = x + (beat.left[i] || 0); right[i] = x + (beat.right[i] || 0);
    top = Math.max(top, Math.abs(left[i]), Math.abs(right[i]));
  }
  const g = top > 0 ? 0.89 / top : 1;
  for (let i = 0; i < n; i++) { left[i] *= g; right[i] *= g; }
  return { left, right };
}
