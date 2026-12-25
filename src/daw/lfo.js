// Modulators: things that move an effect's settings by themselves. Four kinds: an LFO, a pattern of steps you draw, the loudness of a track,
// and a push on every hit or note. None of it is written anywhere: it is worked out from the playhead at each step, so it goes on moving while
// the song plays and the bounce comes out the same. Pure and tested. What it hears is ears.js; the engine steps it with the automation lanes,
// and adds it to what the lane or the slider says.
//
// A modulator can move another one instead of a setting: it opens and closes it, so an LFO can swell in with the voice.
export const MOD_KINDS = [["lfo", "LFO"], ["steps", "Steps you draw"], ["follow", "Loudness of a track"], ["hits", "Every hit or note"]];
export const MOD_SHAPES = [["sine", "Sine"], ["triangle", "Triangle"], ["square", "Square"], ["saw", "Saw (ramp up)"], ["random", "Random steps"]];
export const MOD_RATES = [[0.25, "1/16 note"], [0.5, "1/8 note"], [1, "1 beat"], [2, "2 beats"], [4, "1 bar"], [8, "2 bars"], [16, "4 bars"]];   // cycle length in beats
export const STEP_RATES = MOD_RATES.slice(0, 5);
export const STEP_COUNTS = [4, 8, 16];
export const MAX_MODS = 4;                        // per effect: the engine's bound, not a plan's
export const MOD_TIMES = { rise: [1, 500], fall: [10, 3000] };     // ms

const rnd = (k) => { let x = (k + 1) * 374761393; x = (x ^ (x >>> 13)) * 1274126177; x ^= x >>> 16; return ((x >>> 0) % 100000) / 100000; };
const num = (v, d) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : d);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const oneOf = (list, v, d) => (list.some(([k]) => k === v) ? v : d);

/** -1..1 for a shape at a phase (cycles, any real number). "random" holds a value for each whole cycle. */
export function lfoWave(shape, phase) {
  const ph = ((phase % 1) + 1) % 1;
  if (shape === "triangle") return ph < 0.5 ? -1 + 4 * ph : 3 - 4 * ph;
  if (shape === "square") return ph < 0.5 ? 1 : -1;
  if (shape === "saw") return -1 + 2 * ph;
  if (shape === "random") return rnd(Math.floor(phase)) * 2 - 1;
  return Math.sin(2 * Math.PI * ph);
}

const kindOf = (m) => m?.kind || "lfo";
/** An LFO and steps swing either side of the setting; loudness and hits push it one way, whichever way the depth points. */
export const bothWays = (m) => kindOf(m) === "lfo" || kindOf(m) === "steps";
export const moverKey = (m) => `@${m.id}`;

/** A modulator as it starts out, on a setting (or on another modulator, by its `moverKey`). `hz` marks a setting that is a frequency. */
export function newMod(kind, p, { hz = false, taken = [] } = {}) {
  let n = 1;
  while (taken.includes(`m${n}`)) n++;
  const base = { id: `m${n}`, p, ...(kind === "lfo" ? {} : { kind }), ...(hz ? { oct: true } : {}) }, to = String(p).startsWith("@");
  if (kind === "steps") return { ...base, beats: 0.25, steps: [100, 0, 60, 0, 100, 0, 30, 60], depth: to ? 100 : 15 };
  if (kind === "follow") return { ...base, src: "", rise: 10, fall: 200, depth: to ? 100 : 30 };
  if (kind === "hits") return { ...base, src: "", rise: 2, fall: 200, depth: to ? 100 : 30 };
  return { ...base, shape: "sine", beats: 4, depth: to ? 100 : 10 };
}

/** The modulators as stored: each on a setting the effect has, or on another modulator that is itself on one. Anything else is dropped. */
export function cleanMods(raw, params) {
  const names = new Set(Object.keys(params || {})), used = new Set();
  const list = (Array.isArray(raw) ? raw : []).slice(0, 32).map((m) => {
    if (!m || typeof m !== "object") return null;
    let id = /^[a-z0-9]{1,12}$/i.test(m.id) ? m.id : "", n = 1;
    while (!id || used.has(id)) id = `m${n++}`;
    used.add(id);
    const kind = oneOf(MOD_KINDS, m.kind, "lfo"), both = kind === "lfo" || kind === "steps", to = String(m.p || "").startsWith("@"), most = to ? 100 : both ? 50 : 100;
    const out = { id, p: String(m.p || ""), ...(kind === "lfo" ? {} : { kind }), depth: clamp(Math.round(num(m.depth, 10)), both && !to ? 0 : -most, most) };       // percent
    if (m.oct && !to) out.oct = true;
    if (kind === "lfo") return { ...out, shape: oneOf(MOD_SHAPES, m.shape, "sine"), beats: oneOf(MOD_RATES, Number(m.beats), 4) };
    if (kind === "steps") {
      const steps = (Array.isArray(m.steps) ? m.steps : []).slice(0, 16).map((v) => clamp(Math.round(num(v, 0)), -100, 100));
      return { ...out, beats: oneOf(STEP_RATES, Number(m.beats), 0.25), steps: steps.length ? steps : [0], ...(m.glide ? { glide: true } : {}) };
    }
    const ms = (v, [lo, hi], d) => clamp(Math.round(num(v, d)), lo, hi);
    return { ...out, src: String(m.src || "").slice(0, 40), rise: ms(m.rise, MOD_TIMES.rise, 10), fall: ms(m.fall, MOD_TIMES.fall, 200) };
  }).filter(Boolean);
  // In the order they were made, so "LFO 1" stays LFO 1 whatever the others are put on.
  const placed = (all) => all.filter((m) => names.has(m.p) || all.some((x) => names.has(x.p) && moverKey(x) === m.p));
  return placed(placed(list).slice(0, MAX_MODS));
}

/** Where a modulator is at timeline second `t` (and beat `beat`): -1..1 for the kinds that swing, 0..1 for the ones that push. */
export function modAt(m, t, beat, ears) {
  const kind = kindOf(m);
  if (kind === "steps") {
    const x = beat / m.beats, i = Math.floor(x + 1e-9), n = m.steps.length, at = (k) => m.steps[((k % n) + n) % n] / 100;
    return m.glide ? at(i) + (at(i + 1) - at(i)) * clamp(x - i, 0, 1) : at(i);
  }
  if (kind === "follow") return ears ? ears.level(m.src, t, m.rise / 1000, m.fall / 1000) : 0;
  if (kind === "hits") {
    const since = ears ? ears.since(m.src, t) : null, rise = m.rise / 1000;
    return since === null ? 0 : since < rise ? since / rise : Math.exp((-4 * (since - rise)) / (m.fall / 1000));       // gone (2%) by the end of its fall
  }
  return lfoWave(m.shape, beat / m.beats);
}

/** The effect's settings with its modulators applied at timeline second `t`. A setting stays inside its own range. */
export function modulated(params, mods, specs, t, bpm = 120, ears = null) {
  if (!mods?.length) return params;
  const beat = ears ? ears.beat(t) : (t * bpm) / 60, q = { ...params }, now = mods.map((m) => modAt(m, t, beat, ears));
  const open = (m) => mods.reduce((k, d, i) => {
    if (d.p !== moverKey(m) || d === m) return k;
    const u = bothWays(d) ? (now[i] + 1) / 2 : now[i], a = Math.min(1, Math.abs(d.depth) / 100);
    return k * (1 - a + a * (d.depth < 0 ? 1 - u : u));
  }, 1);
  const moved = {};
  mods.forEach((m, i) => {
    const sp = specs?.[m.p];
    if (!sp) return;
    const to = (moved[m.p] ||= { by: 0, times: 1 }), push = (m.depth / 100) * now[i] * open(m);
    // A frequency is moved in octaves, so it goes as far down as it does up; everything else by a share of its range.
    if (m.oct && sp.min > 0) to.times *= (sp.max / sp.min) ** push; else to.by += (sp.max - sp.min) * push;
  });
  for (const [p, { by, times }] of Object.entries(moved)) { const at = num(q[p], specs[p].default); q[p] = clamp(at * times + by, specs[p].min, specs[p].max); }
  return q;
}

/** How far the modulators on one setting can take it together, from where its slider is: [lowest, highest]. */
export function spanOf(mods, p, value, spec) {
  let lo = 0, hi = 0, down = 1, up = 1;
  for (const m of mods) {
    if (m.p !== p) continue;
    const ends = kindOf(m) === "steps" ? [Math.min(...m.steps) / 100, Math.max(...m.steps) / 100] : bothWays(m) ? [-1, 1] : [0, 1], [a, b] = ends.map((e) => (e * m.depth) / 100).sort((x, y) => x - y);
    if (m.oct && spec.min > 0) { down *= (spec.max / spec.min) ** a; up *= (spec.max / spec.min) ** b; } else { lo += (spec.max - spec.min) * a; hi += (spec.max - spec.min) * b; }
  }
  return [clamp(value * down + lo, spec.min, spec.max), clamp(value * up + hi, spec.min, spec.max)];
}

// ---- in words, for the screen --------------------------------------------------------------------------
const SHORT = { lfo: "LFO", steps: "Steps", follow: "Loudness", hits: "Hits" };
/** What a modulator is called: its kind and its place in the list ("LFO 1"). */
export const modName = (mods, m) => `${SHORT[kindOf(m)]} ${mods.findIndex((x) => x.id === m.id) + 1}`;
export const listens = (m) => kindOf(m) === "follow" || kindOf(m) === "hits";

/** What a modulator may be put on: the effect's settings and, unless something already moves this one, another modulator that is on a setting. */
export function modTargets(mods, m, settings) {
  if (mods.some((x) => x.p === moverKey(m))) return settings;
  return [...settings, ...mods.filter((x) => x.id !== m.id && !x.p.startsWith("@")).map((x) => [moverKey(x), `How much ${modName(mods, x)} moves`])];
}

/** What it does. `say` words one of the setting's values ("1.2 kHz"). */
export function modSentence(m, mods, spec, value, say) {
  const kind = kindOf(m), every = (MOD_RATES.find(([k]) => k === m.beats) || [])[1], other = mods.find((x) => moverKey(x) === m.p);
  if (!m.depth) return "The amount is 0, so it moves nothing.";
  if (other) {
    const name = modName(mods, other), a = Math.min(100, Math.abs(m.depth)), least = a === 100 ? "stands still" : `moves ${100 - a}% as far`, up = m.depth > 0;
    if (kind === "follow") return up ? `${name} ${least} when it is quiet and moves fully when it is loud.` : `${name} moves fully when it is quiet and ${least} when it is loud.`;
    if (kind === "hits") return up ? `${name} moves fully on every hit and ${least} between them.` : `${name} ${least} on every hit and comes back after it.`;
    return kind === "steps" ? `${name} comes and goes as you draw it.` : `${name} comes and goes, once every ${every}.`;
  }
  if (!spec) return "";
  const [lo, hi] = spanOf([m], m.p, value, spec), to = say(m.depth > 0 ? hi : lo), from = say(value);
  if (kind === "follow") return `${spec.label} goes from ${from} when it is quiet to ${to} when it is loud.`;
  if (kind === "hits") return `Every hit takes ${spec.label.toLowerCase()} from ${from} to ${to}, and back over ${m.fall} ms.`;
  if (kind === "steps") return `${spec.label} moves between ${say(lo)} and ${say(hi)}, a new step every ${every}.`;
  return m.shape === "random" ? `${spec.label} jumps to a new place between ${say(lo)} and ${say(hi)} every ${every}.` : `${spec.label} goes between ${say(lo)} and ${say(hi)}, once every ${every}.`;
}
