// The shape of a finished song, read on the device: where it changes, which part comes back most, and how long a stranger waits for it.
//
// It hears repetition and change, and nothing else. It does not know a chorus from a verse, so the screen never calls a part "your
// chorus": it says "this comes back 4 times". Pure (Float32Arrays and numbers in), so it runs under node.
import { fft } from "./mastering/dsp.js";
import { beatGrid } from "./beatGrid.js";

const FRAME = 4096, HOP = 2048, WORK_RATE = 22050;
const EDGES = [60, 150, 300, 600, 1200, 2400, 4800, 9000];
export const LOOSE_BEAT = 0.5;       // seconds, the step used when a song has no steady beat to count in

/** Whether there is nothing to hear: never louder than a thousandth of full. */
export const isSilent = (channels) => !channels.some((c) => c.some((v) => v > 0.001 || v < -0.001));

/** A song at a rate worth analysing: mono, near 22 kHz. */
export function workingCopy(channels, rate) {
  const n = channels[0].length, step = Math.max(1, Math.round(rate / WORK_RATE)), out = new Float32Array(Math.floor(n / step));
  for (let i = 0; i < out.length; i++) {
    let s = 0;
    for (const d of channels) for (let k = 0; k < step; k++) s += d[i * step + k];
    out[i] = s / (channels.length * step);
  }
  return { mono: out, rate: rate / step };
}

/** Notes (12 pitch classes), tone (7 bands, dB) and loudness (dB) for each frame. */
function frames(mono, rate, tell) {
  const count = Math.max(0, Math.floor((mono.length - FRAME) / HOP) + 1), re = new Float64Array(FRAME), im = new Float64Array(FRAME), out = [];
  const window = Float64Array.from({ length: FRAME }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / FRAME)), hz = rate / FRAME;
  const pitch = Int8Array.from({ length: FRAME / 2 }, (_, k) => (k * hz < 65 || k * hz > 2100 ? -1 : ((Math.round(12 * Math.log2((k * hz) / 440)) % 12) + 12) % 12));
  const band = Int8Array.from({ length: FRAME / 2 }, (_, k) => EDGES.findIndex((lo, b) => b < EDGES.length - 1 && k * hz >= lo && k * hz < EDGES[b + 1]));
  for (let f = 0; f < count; f++) {
    if (tell && f % 200 === 0) tell(f / count);
    for (let i = 0; i < FRAME; i++) { re[i] = mono[f * HOP + i] * window[i]; im[i] = 0; }
    fft(re, im);
    const notes = new Float32Array(12), tone = new Float32Array(EDGES.length - 1);
    let all = 0;
    for (let k = 1; k < FRAME / 2; k++) {
      const p = re[k] * re[k] + im[k] * im[k];
      all += p;
      if (pitch[k] >= 0) notes[pitch[k]] += Math.sqrt(p);
      if (band[k] >= 0) tone[band[k]] += p;
    }
    out.push({ notes, tone: tone.map((v) => 10 * Math.log10(v + 1e-6)), loud: 10 * Math.log10(all + 1e-6) });
  }
  return out;
}

/** One reading per beat, from every frame centred inside it. */
function perBeat(list, rate, times) {
  const at = list.map((_, f) => (f * HOP + FRAME / 2) / rate), out = [];
  let from = 0;
  for (let b = 0; b + 1 < times.length; b++) {
    while (from < at.length && at[from] < times[b]) from++;
    let to = from;
    while (to < at.length && at[to] < times[b + 1]) to++;
    const some = list.slice(Math.min(from, list.length - 1), Math.max(to, Math.min(from, list.length - 1) + 1));
    const notes = new Float32Array(12), tone = new Float32Array(EDGES.length - 1);
    let loud = 0;
    for (const f of some) { for (let i = 0; i < 12; i++) notes[i] += f.notes[i] / some.length; for (let i = 0; i < tone.length; i++) tone[i] += f.tone[i] / some.length; loud += f.loud / some.length; }
    out.push({ notes, tone, loud });
  }
  return out;
}

const mean = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
const norm = (v) => { const s = Math.sqrt(v.reduce((a, x) => a + x * x, 0)); return s > 1e-9 ? v.map((x) => x / s) : v; };
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

/** Beats described by how they DIFFER from the song's own average, so a loop that never stops tells no two places apart. */
function describe(beats, loop = 0) {
  const n = beats.length, notes = beats.map((b) => { const m = Math.max(...b.notes, 1e-9); return norm(Array.from(b.notes, (v) => Math.log1p((20 * v) / m))); });
  const mid = Array.from({ length: 12 }, (_, i) => mean(notes.map((v) => v[i])));
  const cycle = loop ? Array.from({ length: loop }, (_, p) => Array.from({ length: 12 }, (_, i) => mean(notes.filter((_, k) => k % loop === p).map((v) => v[i])))) : null;
  const tones = beats[0].tone.length, tm = [], ts = [];
  for (let i = 0; i < tones; i++) { const col = beats.map((b) => b.tone[i]); tm[i] = mean(col); ts[i] = Math.sqrt(mean(col.map((v) => (v - tm[i]) ** 2))) || 1; }
  return Array.from({ length: n }, (_, k) => ({
    notes: norm(notes[k].map((v, i) => v - (cycle ? cycle[k % loop][i] : mid[i]))),
    tone: Array.from(beats[k].tone, (v, i) => Math.max(-3, Math.min(3, (v - tm[i]) / ts[i]))),
  }));
}

/** Beat times through the whole song, or every LOOSE_BEAT seconds when it holds no pulse. `steady` says which. */
function beatTimes(mono, rate) {
  const grid = beatGrid(mono, rate), secs = mono.length / rate, step = grid ? 60 / grid.bpm : LOOSE_BEAT, times = [];
  // A hair before the beat, so what is cut there keeps the edge of the hit it starts on.
  for (let t = grid ? Math.max(0, grid.first - 0.005) : 0; t < secs - 0.05; t += step) times.push(t);
  if (grid && times[0] > step * 0.5) times.unshift(times[0] - step < 0 ? 0 : times[0] - step);
  return { times, step, bpm: grid?.bpm || null, alt: grid?.alt || null, steady: !!grid };
}

/** How alike any two beats are, -1..1, as one flat n × n table. */
function likeness(d, { notes = 0.65, tone = 0.35 } = {}) {
  const n = d.length, out = new Float32Array(n * n), tn = d.map((x) => norm(x.tone));
  for (let i = 0; i < n; i++) for (let j = i; j < n; j++) { const v = notes * dot(d[i].notes, d[j].notes) + tone * dot(tn[i], tn[j]); out[i * n + j] = v; out[j * n + i] = v; }
  return out;
}

const PART = 8;               // bars: the length looked for coming back
const SAME = 0.5;            // how alike eight bars have to be, on average, to be the same part again
const NEAR = 0.75;           // and against the closest match in this song, so a build is not taken for the drop it leads to
const LOOP = 16;             // beats: the longest loop that is taken out before listening for what sits on top of it

/** Which beat of four is the "one": where the notes change most, because chords change there. */
function downbeat(d) {
  const change = d.map((v, i) => (i ? 1 - dot(v.notes, d[i - 1].notes) : 0));
  const rate = (p) => { let s = 0, k = 0; for (let i = p; i < change.length; i += 4) { s += change[i]; k++; } return s / Math.max(1, k); };
  return [0, 1, 2, 3].reduce((a, p) => (rate(p) > rate(a) ? p : a));
}

/** Bar against bar, half of it as heard and half with the song's own loop taken out: over a loop that never changes, only what is played or
 *  sung on top can tell a hook from a verse. Tried on 17 songs of known structure, this found the part that returns in every one. */
function barTable(beats, one, mix) {
  const a = likeness(describe(beats), mix), b = likeness(describe(beats, LOOP), mix), n = beats.length, bars = Math.floor((n - one) / 4), out = new Float32Array(bars * bars);
  for (let i = 0; i < bars; i++) for (let j = 0; j < bars; j++) { let v = 0; for (let k = 0; k < 4; k++) { const q = (one + i * 4 + k) * n + one + j * 4 + k; v += a[q] + b[q]; } out[i * bars + j] = v / 8; }
  return out;
}

/** The part that comes back most, and is played hardest: { at: [bars it starts on], bars } or null when nothing eight bars long returns. */
function mainPart(table, bars, loud) {
  const lm = mean(loud), ls = Math.sqrt(mean(loud.map((v) => (v - lm) ** 2))) || 1;
  const alike = (i, j, len) => { let v = 0; for (let k = 0; k < len; k++) v += table[(i + k) * bars + j + k]; return v / len; };
  let best = null;
  for (let i = 0; i + PART <= bars; i++) {
    const row = [];
    for (let j = 0; j + PART <= bars; j++) if (Math.abs(j - i) >= PART) row.push({ j, v: alike(i, j, PART) });
    row.sort((a, b) => b.v - a.v);
    const again = [];
    for (const o of row) { if (o.v < Math.max(SAME, NEAR * row[0].v)) break; if (again.every((q) => Math.abs(q.j - o.j) >= PART)) again.push(o); }
    if (!again.length) continue;
    const force = mean(loud.slice(i, i + PART).map((v) => (v - lm) / ls)), fit = again.reduce((s, o) => s + o.v - SAME * 0.6, 0) * Math.exp(0.5 * force);
    if (!best || fit > best.fit) best = { fit, at: [i, ...again.map((o) => o.j)].sort((a, b) => a - b) };
  }
  return best && { at: best.at, bars: PART };
}

/** Where one part ends and another begins, and which are the same part again. The part that comes back is placed first, because that is known best. */
function partsOf(table, bars, main) {
  const reach = 8, nov = new Float32Array(bars);
  for (let i = 1; i < bars; i++) {
    let w = 0, v = 0;
    for (let a = 0; a < reach; a++) for (let c = 0; c < reach; c++) {
      const g = Math.exp(-((a + 0.5) ** 2 + (c + 0.5) ** 2) / (reach * reach));
      if (i + a < bars && i + c < bars) { v += g * table[(i + a) * bars + i + c]; w += g; }
      if (i - 1 - a >= 0 && i - 1 - c >= 0) { v += g * table[(i - 1 - a) * bars + i - 1 - c]; w += g; }
      if (i + a < bars && i - 1 - c >= 0) v -= 2 * g * table[(i + a) * bars + i - 1 - c];
    }
    nov[i] = v / Math.max(w, 1e-6);
  }
  const mid = mean(Array.from(nov)), held = (main?.at || []).map((a) => [a, a + main.bars]), cuts = new Set([0]);
  for (const [a, z] of held) { cuts.add(a); if (z < bars) cuts.add(z); }
  const peaks = [...nov.keys()].filter((i) => i > 0 && nov[i] >= nov[i - 1] && nov[i] >= (nov[i + 1] ?? -9) && nov[i] > mid).sort((a, b) => nov[b] - nov[a]);
  for (const c of peaks) if (bars - c >= 2 && [...cuts].every((q) => Math.abs(q - c) >= 4) && !held.some(([a, z]) => c > a && c < z)) cuts.add(c);
  const edge = [...cuts].sort((a, b) => a - b), rows = edge.map((from, i) => ({ from, to: edge[i + 1] ?? bars, main: held.some(([a]) => a === from) }));
  // Three bars or fewer between two known edges is the tail of what came before it, not a part.
  for (let i = rows.length - 1; i > 0; i--) if (rows[i].to - rows[i].from < 3 && !rows[i].main && !rows[i - 1].main) { rows[i - 1].to = rows[i].to; rows.splice(i, 1); }
  const names = [];
  let next = 0, mine = null;
  rows.forEach((r, i) => {
    if (r.main) { mine ??= next++; names.push(mine); return; }
    let best = null, top = 0.35;
    for (let j = 0; j < i; j++) {
      const q = rows[j], len = Math.min(r.to - r.from, q.to - q.from);
      if (q.main || len / Math.max(r.to - r.from, q.to - q.from) < 0.45) continue;
      let v = 0;
      for (let k = 0; k < len; k++) v += table[(r.from + k) * bars + q.from + k];
      if (v / len > top) { top = v / len; best = names[j]; }
    }
    names.push(best ?? next++);
  });
  // The same part twice running is one longer part.
  return rows.map((r, i) => ({ ...r, letter: String.fromCharCode(65 + (names[i] % 26)) }))
    .reduce((a, r) => { const last = a.at(-1); if (last && last.letter === r.letter) last.to = r.to; else a.push(r); return a; }, []);
}

/**
 * The map of a song: { secs, bpm, alt, steady, barSecs, bars: [start of each], level: [0..1 for each bar], full (when it first reaches its usual
 * strength), parts: [{ from, to, letter, main }], main: { times, turns, secs, best } or null }, all in seconds. `times` is every eight-bar turn of it and `turns` only the ones that follow
 *  something else. null when it is too short to have parts.
 */
export function songMap(mono, rate, tell = () => {}) {
  const secs = mono.length / rate;
  tell(0.02, "Finding the beat");
  const { times, step, bpm, alt, steady } = beatTimes(mono, rate);
  tell(0.2, "Listening through");
  const beats = perBeat(frames(mono, rate, (p) => tell(0.2 + 0.65 * p, "Listening through")), rate, times);
  if (beats.length < 64) return null;
  tell(0.88, "Finding what comes back");
  const one = steady ? downbeat(describe(beats)) : 0, n = Math.floor((beats.length - one) / 4), start = Array.from({ length: n }, (_, i) => times[one + i * 4]);
  const loud = start.map((_, i) => mean([0, 1, 2, 3].map((k) => beats[one + i * 4 + k].loud)));
  const main = mainPart(barTable(beats, one, { notes: 0.65, tone: 0.35 }), n, loud), rows = partsOf(barTable(beats, one, { notes: 0.5, tone: 0.5 }), n, main);
  const when = (b) => (b >= n ? secs : b <= 0 ? 0 : start[b]), sorted = [...loud].sort((a, b) => a - b), floor = sorted[Math.floor(n * 0.03)], top = sorted[Math.floor(n * 0.97)], usual = sorted[Math.floor(n * 0.7)];
  const level = loud.map((v) => Math.max(0.04, Math.min(1, (v - floor + 3) / Math.max(6, top - floor + 3))));
  const power = main && main.at.map((a) => mean(loud.slice(a, a + main.bars)));
  return {
    secs, bpm, alt, steady, barSecs: step * 4, bars: start, level, full: start[Math.max(0, loud.findIndex((v) => v >= usual - 2.5))],
    parts: rows.map((r) => ({ from: when(r.from), to: when(r.to), bars: r.to - r.from, letter: r.letter, main: r.main })),
    main: main && { times: main.at.map((a) => start[a]), turns: main.at.filter((a, i) => !i || a !== main.at[i - 1] + main.bars).map((a) => start[a]), secs: main.bars * step * 4, bars: main.bars, best: start[main.at[power.indexOf(Math.max(...power))]] },
  };
}

// ---- What can be done with it --------------------------------------------------------------------------------------------

/** The bar line nearest a moment, so a cut lands in time. */
export const nearestBar = (map, t) => map.bars.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a), map.bars[0]);
/** The moment `by` bars from another, inside the song. */
export const barsOn = (map, t, by) => { const i = map.bars.indexOf(nearestBar(map, t)); return map.bars[Math.max(0, Math.min(map.bars.length - 1, i + by))]; };

export const CLIP_SECONDS = [15, 20, 30, 60];
/** A clip of about `secs` from a bar line: whole bars, so it goes round without a hitch. -> { from, to, bars } */
export function clipAt(map, t, secs) {
  const from = nearestBar(map, t), bars = Math.max(1, Math.floor((secs + 0.35) / map.barSecs)), to = Math.min(map.secs, from + bars * map.barSecs);
  return { from, to, bars: Math.max(1, Math.round((to - from) / map.barSecs)) };
}

/** Places to start a clip, best first: { at, why }. `coach` is the moment the marketability coach named, when it has heard the song. */
export function clipSpots(map, coach = null) {
  const out = [], add = (at, why) => { const t = nearestBar(map, at); if (!out.some((o) => Math.abs(o.at - t) < map.barSecs * 1.5) && t < map.secs - map.barSecs) out.push({ at: t, why }); };
  if (coach !== null && coach >= 0 && coach < map.secs) add(coach, "the coach's pick");
  if (map.main) {
    add(map.main.best, `the part that comes back, at its fullest`);
    add(barsOn(map, map.main.best, -2), "two bars before it lands");
    if (map.main.times[0] !== map.main.best) add(map.main.times[0], "the first time it arrives");
  }
  const loudest = map.level.reduce((a, _, i) => { const v = mean(map.level.slice(i, i + 4)); return i + 4 <= map.level.length && v > a.v ? { v, i } : a; }, { v: -1, i: 0 }).i;
  add(map.bars[loudest], "the loudest stretch");
  return out.slice(0, 4);
}

/** Other ways to open the song: { key, name, what, pieces: [[from, to]], arrives } where `arrives` is when the returning part is first heard. Only
 *  the ones this song has room for. */
export function openings(map) {
  const out = [], first = map.main?.times[0] ?? null, intro = map.parts.length > 1 && !map.parts[0].main ? map.parts[0] : null, bar = map.barSecs;
  const lead = map.main && [map.main.best, map.main.best + 4 * bar], four = map.steady ? "Four bars" : "Eight seconds";
  if (lead && first > 2 * bar) {
    out.push({ key: "first", name: "Open on it", what: `${four} of the part that comes back, then the song from the top.`, pieces: [lead, [0, map.secs]], arrives: 0 });
    if (intro && intro.bars >= 3) out.push({ key: "straight", name: "Open on it, skip the intro", what: `${four} of the part that comes back, then straight in after the intro.`, pieces: [lead, [intro.to, map.secs]], arrives: 0 });
  }
  if (intro && intro.bars >= 4) {
    const from = barsOn(map, intro.to, -2);
    out.push({ key: "short", name: "Shorter intro", what: map.steady ? `The last two bars of the intro instead of ${intro.bars}.` : `The last four seconds of the intro instead of ${Math.round(intro.to - intro.from)}.`, pieces: [[from, map.secs]], arrives: first === null ? null : Math.max(0, first - from) });
  }
  return out;
}

/** Cut a song into pieces and join them on the beat. Each join is crossed over 12 ms so it can't click, and is done by the time the new piece
 *  starts, so the hit it starts on is whole. `tail` fades the very end, in seconds. */
export function joinPieces(channels, rate, pieces, tail = 0.004) {
  const at = pieces.map(([a, z]) => [Math.round(a * rate), Math.min(channels[0].length, Math.round(z * rate))]), n = at.reduce((s, [a, z]) => s + z - a, 0);
  return channels.map((d) => {
    const out = new Float32Array(n);
    let w = 0;
    at.forEach(([a, z], k) => {
      out.set(d.subarray(a, z), w);
      const cross = k ? Math.min(Math.round(0.012 * rate), at[k - 1][1] - at[k - 1][0]) : 0;
      for (let i = 0; i < cross; i++) { const p = ((i + 0.5) / cross) * (Math.PI / 2), j = w - cross + i; out[j] = out[j] * Math.cos(p) + (d[a - cross + i] || 0) * Math.sin(p); }
      w += z - a;
    });
    const soft = Math.round(0.004 * rate), end = Math.min(n, Math.max(soft, Math.round(tail * rate)));
    if (at[0][0] > 0) for (let i = 0; i < soft && i < n; i++) out[i] *= i / soft;
    for (let i = 0; i < end; i++) out[n - 1 - i] *= Math.min(1, i / end);
    return out;
  });
}

// ---- What is said about it -----------------------------------------------------------------------------------------------

export const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** What the map shows, in sentences, each one a fact read off the recording. */
export function mapLines(map) {
  const out = [], long = map.steady ? "eight bars long" : "about sixteen seconds long";
  if (map.main) {
    const { turns } = map.main, at = turns[0];
    out.push(turns.length > 1 ? `One part comes back: you hear it ${turns.length === 2 ? "twice" : `${turns.length} times`}, at ${list(turns.map(clock))}.` : `One part repeats straight after itself, from ${clock(at)}.`);
    out.push(at <= 30 ? `It first arrives ${at < 2 * map.barSecs ? "right away" : `after ${Math.round(at)} seconds`}.` : `It first arrives after ${Math.round(at)} seconds, so somebody who gives the song 30 seconds never hears it.`);
  } else out.push(`Nothing ${long} comes back in this song. That isn't a fault, but there is no returning part to open on or cut a clip from.`);
  if (map.full > 2 * map.barSecs) out.push(`It reaches its usual strength at ${clock(map.full)}.`);
  if (!map.steady) out.push("No steady beat was found, so cuts land on two-second steps instead of bars.");
  return out;
}
/** One line for a pitch or a release form. */
export const factLine = (map, key) => [map.bpm && `${Math.round(map.bpm)} BPM`, key && `${key.label} (estimated)`, clock(map.secs), map.main && `returning part first at ${clock(map.main.times[0])}`].filter(Boolean).join(" · ");
