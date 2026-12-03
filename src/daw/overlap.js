// Overlapping clips on one track: which one you hear.
//
// "top" (every new session): where two clips overlap, the one that STARTS LATER is on top and hides the one under it, the
// way a clip dropped into the middle of another replaces that stretch in Pro Tools, Logic and Studio One. Equal starts go to
// the one later in the list. The clip underneath keeps playing through the top clip's fade-in, so a crossfade, a comp join
// and a Conform edit still blend exactly as before, and goes quiet over MASK_RAMP once the top clip is fully up — a cut that
// short would click if the top clip were not already at full level over it. A muted clip hides nothing.
//
// "mix": every clip plays, overlaps add up. That is how this engine always worked, so a session saved before this setting
// existed opens in "mix" and sounds as it did; the setting is one switch on the Tracks window.
//
// The engine (live, bounce, freeze, stems — one graph) and the screen both read hiddenSpans, so what is dimmed is what is
// silent. Pure: runs and is tested under node.

export const OVERLAP_MODES = { top: "The clip on top hides the one under it", mix: "Overlapping clips both play" };
export const MASK_RAMP = 0.005;

const lenOf = (r) => r.out - r.in;
/** The stacking order, bottom first: the order the screen draws them and the order "on top" means. */
export function stackOrder(regions) {
  return regions.map((r, i) => ({ r, i })).sort((a, b) => a.r.at - b.r.at || a.i - b.i).map((x) => x.r);
}

/**
 * For each clip, the stretches of the timeline (seconds) where a clip above it is fully up: { [regionId]: [[from, to], …] },
 * merged and sorted. Empty in "mix" mode.
 */
export function hiddenSpans(regions, mode = "top") {
  const out = {};
  if (mode !== "top" || !Array.isArray(regions) || regions.length < 2) return out;
  const stack = stackOrder(regions);
  stack.forEach((a, ai) => {
    if (a.mute) return;
    const a0 = a.at, a1 = a.at + lenOf(a);
    const spans = [];
    for (const b of stack.slice(ai + 1)) {
      if (b.mute || b.at >= a1) continue;
      const lo = Math.max(a0, b.at + (b.fadeIn || 0)), hi = Math.min(a1, b.at + lenOf(b) - (b.fadeOut || 0));
      if (hi - lo > 1e-6) spans.push([lo, hi]);
    }
    if (!spans.length) return;
    spans.sort((x, y) => x[0] - y[0]);
    const merged = [spans[0].slice()];
    for (const [lo, hi] of spans.slice(1)) {
      const last = merged.at(-1);
      if (lo <= last[1] + 1e-9) last[1] = Math.max(last[1], hi); else merged.push([lo, hi]);
    }
    out[a.id] = merged;
  });
  return out;
}

/** The mask's level (0–1) at timeline second `t`: 1 outside every span, ramping to 0 over MASK_RAMP inside the edges. */
export function maskAt(spans, t) {
  let v = 1;
  for (const [lo, hi] of spans || []) {
    if (t <= lo || t >= hi) continue;
    const r = Math.min(MASK_RAMP, (hi - lo) / 2);
    v = Math.min(v, Math.max(0, 1 - Math.min(t - lo, hi - t) / r));
  }
  return v;
}

/**
 * The mask as automation from `from` on: { start, events: [{ t, v }] } where `start` is the level at `from` and each event is
 * a straight ramp to `v` arriving at timeline second `t`. The engine schedules these on the clip's mask gain.
 */
export function maskEvents(spans, from = 0) {
  const events = [];
  for (const [lo, hi] of spans || []) {
    if (hi <= from) continue;
    const r = Math.min(MASK_RAMP, (hi - lo) / 2);
    for (const e of [{ t: lo, v: 1 }, { t: lo + r, v: 0 }, { t: hi - r, v: 0 }, { t: hi, v: 1 }]) if (e.t > from + 1e-9) events.push(e);
  }
  return { start: maskAt(spans, from), events };
}
