// A live LFO on an effect's setting (Trump Toupee's modulators, the real kind): it is not written anywhere, it is worked out at each
// step from the playhead, so it keeps moving while the song plays and the bounce reproduces it exactly. Pure and tested.
// The engine already steps effect settings every FX_STEP seconds for automation lanes; a modulator is one more thing added to that value.
export const MOD_SHAPES = [["sine", "Sine"], ["triangle", "Triangle"], ["square", "Square"], ["saw", "Saw (ramp up)"], ["random", "Random steps"]];
export const MOD_RATES = [[0.25, "1/16 note"], [0.5, "1/8 note"], [1, "1 beat"], [2, "2 beats"], [4, "1 bar"], [8, "2 bars"], [16, "4 bars"]];   // cycle length in beats
export const MAX_MODS = 2;

const rnd = (k) => { let x = (k + 1) * 374761393; x = (x ^ (x >>> 13)) * 1274126177; x ^= x >>> 16; return ((x >>> 0) % 100000) / 100000; };

/** -1..1 for a shape at a phase (cycles, any real number). "random" holds a value for each whole cycle. */
export function lfoWave(shape, phase) {
  const ph = ((phase % 1) + 1) % 1;
  if (shape === "triangle") return ph < 0.5 ? -1 + 4 * ph : 3 - 4 * ph;
  if (shape === "square") return ph < 0.5 ? 1 : -1;
  if (shape === "saw") return -1 + 2 * ph;
  if (shape === "random") return rnd(Math.floor(phase)) * 2 - 1;
  return Math.sin(2 * Math.PI * ph);
}

/** One modulator as stored: a setting that exists on the effect, a shape, a cycle length and a depth (a share of the setting's own range). */
export function cleanMods(raw, params) {
  const names = new Set(Object.keys(params || {}));
  return (Array.isArray(raw) ? raw : []).map((m) => {
    if (!m || !names.has(m.p)) return null;
    const shape = MOD_SHAPES.some(([k]) => k === m.shape) ? m.shape : "sine";
    const beats = MOD_RATES.some(([k]) => k === Number(m.beats)) ? Number(m.beats) : 4;
    const depth = Math.max(0, Math.min(50, Number.isFinite(Number(m.depth)) ? Math.round(Number(m.depth)) : 10));   // percent of the range, either side
    return { p: m.p, shape, beats, depth };
  }).filter(Boolean).filter((m, i, a) => a.findIndex((x) => x.p === m.p) === i).slice(0, MAX_MODS);
}

/** The effect's settings with its modulators applied at timeline second `t`. A setting stays inside its own range. */
export function modulated(params, mods, specs, t, bpm = 120) {
  if (!mods?.length) return params;
  const q = { ...params };
  for (const m of mods) {
    const sp = specs?.[m.p]; if (!sp) continue;
    const cycle = (m.beats * 60) / bpm;
    const centre = Number.isFinite(Number(q[m.p])) ? Number(q[m.p]) : sp.default;
    q[m.p] = Math.min(sp.max, Math.max(sp.min, centre + ((sp.max - sp.min) * m.depth / 100) * lfoWave(m.shape, t / cycle)));
  }
  return q;
}
