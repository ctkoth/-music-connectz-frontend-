// The plate calculator and the %-of-max table, on the device. Pure, so it runs and is tested under node.
// The estimated one-rep max itself is the SERVER's (bodiez_lifts.e1rm): this only takes percentages of the number it sent.

export const BARS = {
  kg: [{ w: 20, label: "Olympic bar 20 kg" }, { w: 15, label: "Women's bar 15 kg" }, { w: 10, label: "Technique bar 10 kg" }, { w: 0, label: "No bar (machine or dumbbell)" }],
  lb: [{ w: 45, label: "Olympic bar 45 lb" }, { w: 35, label: "Women's bar 35 lb" }, { w: 15, label: "Technique bar 15 lb" }, { w: 0, label: "No bar (machine or dumbbell)" }],
};
export const PLATES = { kg: [25, 20, 15, 10, 5, 2.5, 1.25], lb: [45, 35, 25, 10, 5, 2.5] };
export const STEP = { kg: 2.5, lb: 5 };            // the smallest jump a standard set of plates makes (two of the smallest)

const r2 = (n) => Math.round(n * 100) / 100;

/**
 * Plates for each side to load `target` on a bar of `bar`, heaviest first, from the plates the member has (`plates`, each
 * size available in pairs, `pairs` of each; default as many as needed). Standard plate sets make heaviest-first exact.
 * { perSide: [{ w, n }], loaded, short } — `short` is how far under the target the nearest loadable weight is (0 = exact).
 */
export function platesFor(target, bar, plates, pairs = Infinity) {
  const t = Number(target), b = Number(bar) || 0;
  if (!(t > 0)) return { perSide: [], loaded: b, short: 0, under: false };
  if (t < b) return { perSide: [], loaded: b, short: 0, under: true };
  let side = r2((t - b) / 2);
  const perSide = [];
  for (const w of [...plates].sort((x, y) => y - x)) {
    const n = Math.min(Math.floor((side + 1e-9) / w), pairs);
    if (n > 0) { perSide.push({ w, n }); side = r2(side - n * w); }
  }
  const loaded = r2(b + 2 * perSide.reduce((a, p) => a + p.w * p.n, 0));
  return { perSide, loaded, short: r2(t - loaded), under: false };
}

/** "2 × 20, 1 × 2.5" */
export const platesLine = (perSide) => perSide.map((p) => `${p.n} × ${p.w}`).join(", ");

/** Rounded DOWN to a loadable step, so a % never asks for more than the member can put on the bar. */
export const roundDownTo = (v, step) => Math.floor(v / step + 1e-9) * step;

/** Percentages of an estimated max, each rounded down to `step`. */
export function pctTable(max, step, pcts = [95, 90, 85, 80, 75, 70, 65, 60, 50]) {
  if (!(max > 0)) return [];
  return pcts.map((p) => ({ pct: p, w: r2(roundDownTo((max * p) / 100, step)) }));
}

/** Tape lengths: centimetres stored, inches shown to a member who uses pounds. */
export const CM_PER_IN = 2.54;
export const lenUnit = (weightUnit) => (weightUnit === "lb" ? "in" : "cm");
export const fromCm = (cm, u) => (cm == null ? null : Math.round((u === "in" ? cm / CM_PER_IN : cm) * 10) / 10);
export const toCm = (v, u) => (v === "" || v == null || !Number.isFinite(Number(v)) ? null : Math.round((u === "in" ? Number(v) * CM_PER_IN : Number(v)) * 10) / 10);
