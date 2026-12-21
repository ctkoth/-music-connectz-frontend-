// Modulators (Trump Toupee): an LFO drawn as automation points. It is not a live modulator: it WRITES a shape
// into a track's volume or pan lane, over a stretch of time, where it can be seen, edited and bounced like any lane.
// Pure and tested.
import { MAX_POINTS, PARAMS } from "./automation.js";

export const SHAPES = [["sine", "Sine"], ["triangle", "Triangle"], ["square", "Square"], ["saw", "Saw (ramp up)"], ["random", "Random steps (sample & hold)"], ["envelope", "Envelope (hit and fade, each cycle)"]];
export const RATES = [[0.25, "1/16 note"], [0.5, "1/8 note"], [1, "1 beat"], [2, "2 beats"], [4, "1 bar"], [8, "2 bars"]];   // cycle length in beats
export const STEPS_PER_CYCLE = 16;
const STEP_EDGE = 0.012;                          // a square's two points sit this far apart (the lane keeps points 10 ms apart)

// A seeded hash, so the same request always writes the same "random" steps (what was seen is what is heard and bounced).
const rnd = (k) => { let x = (k + 1) * 374761393; x = (x ^ (x >>> 13)) * 1274126177; x ^= x >>> 16; return ((x >>> 0) % 100000) / 100000; };
const wave = (shape, ph) => {
  if (shape === "envelope") return -1 + 2 * Math.exp(-5 * ph);   // jumps to the top at each cycle's start, then fades toward the bottom                      // -1..1 for a phase 0..1
  if (shape === "triangle") return ph < 0.5 ? -1 + 4 * ph : 3 - 4 * ph;
  if (shape === "square") return ph < 0.5 ? 1 : -1;
  if (shape === "saw") return -1 + 2 * ph;
  return Math.sin(2 * Math.PI * ph);
};

/** Points for a lane. depth is in the param's own unit (dB for volume, 0..1 for pan) either side of `center`.
 *  Returns [] for a bad request instead of guessing. */
export function lfoPoints(param, { shape = "sine", beats = 1, depth = 3, center, from = 0, to = 8, bpm = 120 } = {}) {
  const sp = PARAMS[param];
  if (!sp || !(to > from) || !(beats > 0) || !(bpm > 0)) return [];
  const mid = Number.isFinite(center) ? center : sp.rest;
  const d = Math.max(0, Math.min(Math.abs(depth), (sp.max - sp.min) / 2));
  const cyc = (beats * 60) / bpm;                 // seconds per cycle
  const clampV = (v) => Math.max(sp.min, Math.min(sp.max, v));
  const out = [];
  if (shape === "random") {                       // one held value a cycle, a new one each time, within the depth
    for (let t = from, k = 0; t < to && out.length < MAX_POINTS - 4; k++, t = from + k * cyc) {
      const v = clampV(mid + d * (rnd(k) * 2 - 1));
      out.push({ t: +t.toFixed(4), v }, { t: +Math.min(to, t + cyc - STEP_EDGE).toFixed(4), v });
    }
    return out;
  }
  if (shape === "square") {
    for (let t = from, k = 0; t < to && out.length < MAX_POINTS - 4; k++, t = from + (k * cyc) / 2) {
      const v = clampV(mid + (k % 2 === 0 ? d : -d));
      out.push({ t: +t.toFixed(4), v }, { t: +Math.min(to, t + cyc / 2 - STEP_EDGE).toFixed(4), v });
    }
    return out;
  }
  const dt = cyc / STEPS_PER_CYCLE;
  for (let i = 0; from + i * dt <= to + 1e-9 && out.length < MAX_POINTS; i++) {
    const t = from + i * dt;
    out.push({ t: +t.toFixed(4), v: clampV(mid + d * wave(shape, ((i / STEPS_PER_CYCLE) % 1 + 1) % 1)) });
  }
  return out;
}

/** Replace a lane's points inside [from, to] with the new ones; points outside stay. */
export function writeInto(lane, points, from, to) {
  const keep = (lane?.points || []).filter((p) => p.t < from - 1e-9 || p.t > to + 1e-9);
  return { on: true, points: [...keep, ...points].sort((a, b) => a.t - b.t).slice(0, MAX_POINTS) };
}
