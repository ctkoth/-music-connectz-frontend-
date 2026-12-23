// ImageZ's rulers: where the ticks and numbers go. Pure, so it runs under plain node.
// A ruler lays the canvas's pixels along a strip of the screen; `scale` is screen pixels per canvas pixel.

const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000];

/** The smallest "round" step (in canvas pixels) whose labels sit at least `minGap` screen pixels apart. */
export function niceStep(scale, minGap = 56) {
  const s = Number(scale) > 0 ? Number(scale) : 1;
  return STEPS.find((n) => n * s >= minGap) || STEPS[STEPS.length - 1];
}

/**
 * Ticks for a ruler over `len` canvas pixels. Major ticks carry a number; minor ticks are a fifth of a step and
 * appear when that is a whole number of pixels (steps of 1 and 2 have none). A major step is at least `minGap`
 * screen pixels, so a fifth of it is never closer than minGap / 5: the ruler cannot turn into a comb.
 */
export function rulerTicks(len, scale, minGap = 56) {
  const step = niceStep(scale, minGap);
  const minor = step / 5, showMinor = Number.isInteger(minor);
  const out = [];
  const inc = showMinor ? minor : step;
  for (let p = 0; p <= len + 1e-9; p += inc) {
    const major = p % step === 0;
    out.push({ pos: p, major, label: major ? String(p) : "" });
  }
  return out;
}

/** The canvas position under a screen coordinate, clamped to a whole pixel; null when the pointer is off the canvas on that axis. */
export function canvasPos(screen, origin, scale, len) {
  const s = Number(scale) > 0 ? Number(scale) : 1;
  const p = Math.round((screen - origin) / s);
  return p < 0 || p > len ? null : p;
}
