// The stops on a filter slider, and distance in the unit the member thinks in. Pure, so plain node can test it.
//
// Dating apps settled this shape: tap a distance, drag two handles, and "Any" until you touch it. The two ends of
// every slider mean "no limit", so a full-width slider asks nothing of anybody. What is stored is still the
// server's own gate, [min, max] in its own units (cents, km).

export const STEPS = {
  exp: [0, 1, 2, 3, 5, 7, 10, 15, 20, 30, 40],
  skill: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  rating: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  attract: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  price: [0, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 300, 500, 1000].map((d) => d * 100),
  age: [13, ...Array.from({ length: 63 }, (_, i) => 18 + i), 85, 90, 99],
};

/** Where a stored value sits on the slider: its own stop, or the nearest one. An empty side is the slider's end. */
export function stopOf(steps, v, side) {
  if (v == null || Number.isNaN(Number(v))) return side ? steps.length - 1 : 0;
  return steps.reduce((best, s, i) => (Math.abs(s - v) < Math.abs(steps[best] - v) ? i : best), 0);
}

/** The pair after one handle moves. A handle at its own end is no limit; the handles may meet but never cross. */
export function movePair(steps, pair, side, index) {
  const next = [pair?.[0] ?? null, pair?.[1] ?? null];
  const other = stopOf(steps, next[1 - side], 1 - side);
  const i = side ? Math.max(index, other) : Math.min(index, other);
  next[side] = i === (side ? steps.length - 1 : 0) ? null : steps[i];
  return next[0] == null && next[1] == null ? null : next;
}

/** "Any", "5+ years", "Up to $50", "7 – 9". */
export function pairText(pair, say = String) {
  const [lo, hi] = pair || [];
  if (lo == null && hi == null) return "Any";
  if (hi == null) return `${say(lo)} or more`;
  if (lo == null) return `Up to ${say(hi)}`;
  return lo === hi ? say(lo) : `${say(lo)} – ${say(hi)}`;
}

const KM_PER_MILE = 1.609344;
/** Miles where people drive in miles, by the device's region. */
export function usesMiles(locale = typeof navigator === "undefined" ? "en-US" : navigator.language) {
  const region = /[-_]([A-Z]{2})\b/i.exec(String(locale || ""))?.[1]?.toUpperCase();
  return region ? ["US", "GB", "LR", "MM"].includes(region) : /^en\b/i.test(String(locale || ""));
}
export const DISTANCES = [5, 10, 25, 50, 100];
export const toKmStored = (n, miles) => (miles ? Math.round(n * KM_PER_MILE * 10) / 10 : n);
/** A stored distance as the member reads it: 16.1 → "10 mi". */
export function distanceText(km, miles = usesMiles()) {
  if (km == null || Number.isNaN(Number(km))) return "";
  const n = Number(km) / (miles ? KM_PER_MILE : 1);
  return `${n > 0 && n < 1 ? "under 1" : Math.round(n)} ${miles ? "mi" : "km"}`;
}
