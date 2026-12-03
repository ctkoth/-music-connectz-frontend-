// Warp markers inside a clip (Pro Tools' Elastic Audio, Logic's Flex Time, Ableton's warp): pin a moment of the recording and
// move it, and the audio either side stretches or squeezes to meet it, pitch kept. Pure, so it runs and is tested under node.
//
// A marker is { src, at } in seconds from the clip's start: `src` where the moment is in the recording, `at` where it plays now.
// The clip's two ends are pinned (an implied { 0, 0 } and { len, len }), so a warped clip is exactly as long as it was — its
// trims, fades and place on the timeline mean what they meant. Each stretch between neighbouring markers stays within
// tempoMatch's half-to-double, beyond which it sounds like a different recording.
//
// The warp is rendered, not run live: each stretch is pitch.js's WSOLA (the same one that transposes and matches tempo), the
// pieces are joined with a short crossfade, and the result is a new recording the clip plays. The unwarped recording is kept
// as `warp.base`, so a warp is always made again from the original and "Unwarp" gives it back exactly. Free, on the device.
import { wsola } from "./pitch.js";
import { STRETCH_MAX, STRETCH_MIN } from "./tempoMatch.js";

export const MAX_MARKERS = 128;
export const MIN_GAP = 0.02;        // two markers closer than 20 ms (in either the recording or the result) are one
export const JOIN_XF = 0.004;       // the crossfade where two rendered stretches meet

const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
const EPS = 1e-9;          // a marker moved exactly to a limit (moveMarker clamps there) is inside it, not past it

/** Markers as stored: inside the clip, in order in both the recording and the result, each stretch within range. A marker
 *  that would break that is dropped (it is never silently moved somewhere the member did not put it). */
export function cleanMarkers(raw, len) {
  const pts = (Array.isArray(raw) ? raw : [])
    .map((m) => ({ src: num(m?.src, NaN), at: num(m?.at, NaN) }))
    .filter((m) => m.src >= MIN_GAP - EPS && m.src <= len - MIN_GAP + EPS && m.at >= MIN_GAP - EPS && m.at <= len - MIN_GAP + EPS)
    .sort((a, b) => a.src - b.src);
  const out = [];
  let prev = { src: 0, at: 0 };
  for (const m of pts) {
    if (out.length >= MAX_MARKERS) break;
    if (m.src - prev.src < MIN_GAP - EPS || m.at - prev.at < MIN_GAP - EPS) continue;
    const r = (m.at - prev.at) / (m.src - prev.src);
    if (r < STRETCH_MIN - EPS || r > STRETCH_MAX + EPS) continue;
    out.push(m); prev = m;
  }
  // the last marker must also leave a legal stretch to the pinned end; drop from the back until it does
  while (out.length) {
    const last = out.at(-1), r = (len - last.at) / (len - last.src);
    if (len - last.at >= MIN_GAP - EPS && r >= STRETCH_MIN - EPS && r <= STRETCH_MAX + EPS) break;
    out.pop();
  }
  return out;
}

/** The stretches: [{ s0, s1, a0, a1, ratio }] from the clip's start to its end. */
export function warpSegments(markers, len) {
  const pts = [{ src: 0, at: 0 }, ...markers, { src: len, at: len }];
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    out.push({ s0: a.src, s1: b.src, a0: a.at, a1: b.at, ratio: (b.at - a.at) / (b.src - a.src) });
  }
  return out;
}
export const isIdentity = (markers) => markers.every((m) => Math.abs(m.src - m.at) < 1e-4);

/** Where a moment of the recording plays after the warp (`src` → `at`), and the reverse. */
export function playTime(markers, len, src) {
  for (const g of warpSegments(markers, len)) if (src <= g.s1 + 1e-12) return g.a0 + (src - g.s0) * g.ratio;
  return len;
}
export function recordingTime(markers, len, at) {
  for (const g of warpSegments(markers, len)) if (at <= g.a1 + 1e-12) return g.s0 + (at - g.a0) / g.ratio;
  return len;
}

/** Move one marker to `at`, kept between its neighbours and inside the stretch range. Returns the new list. */
export function moveMarker(markers, len, i, at) {
  if (i < 0 || i >= markers.length) return markers;
  const prev = i > 0 ? markers[i - 1] : { src: 0, at: 0 }, next = i < markers.length - 1 ? markers[i + 1] : { src: len, at: len };
  const m = markers[i];
  const lo = Math.max(prev.at + MIN_GAP, prev.at + (m.src - prev.src) * STRETCH_MIN, next.at - (next.src - m.src) * STRETCH_MAX);
  const hi = Math.min(next.at - MIN_GAP, prev.at + (m.src - prev.src) * STRETCH_MAX, next.at - (next.src - m.src) * STRETCH_MIN);
  if (!(hi >= lo)) return markers;
  const out = markers.slice();
  out[i] = { src: m.src, at: Math.min(hi, Math.max(lo, at)) };
  return out;
}
/** Add a marker at play time `at` (pinning whatever plays there now). */
export function addMarker(markers, len, at) {
  const src = recordingTime(markers, len, at);
  const next = cleanMarkers([...markers, { src, at }], len);
  return next.some((m) => Math.abs(m.src - src) < 1e-9) ? next : markers;
}

/**
 * Elastic quantize: a marker on each hit (`hits` as seconds from the clip's start in the RECORDING), each moved toward its grid
 * line by `strength`. `toGrid(sec)` gives the nearest grid line for a play time. A hit the stretch range cannot reach moves as
 * far as it can; one already on the line is left. Returns { markers, moved }.
 */
export function quantizeMarkers(hits, len, toGrid, { strength = 1 } = {}) {
  let markers = [];
  let moved = 0;
  for (const h of [...hits].sort((a, b) => a - b)) {
    if (!(h >= MIN_GAP && h <= len - MIN_GAP)) continue;
    const want = h + (toGrid(h) - h) * Math.max(0, Math.min(1, strength));
    const withIt = cleanMarkers([...markers, { src: h, at: h }], len);
    if (withIt.length === markers.length) continue;
    const i = withIt.findIndex((m) => Math.abs(m.src - h) < 1e-9);
    const next = moveMarker(withIt, len, i, want);
    if (Math.abs(next[i].at - h) > 1e-4) moved += 1;
    markers = next;
  }
  return { markers, moved };
}

/** Render the warp: channels of the clip's recording (from `from` seconds, `len` long) in, channels exactly `len` long out.
 *  Each stretch starts a few milliseconds BEFORE its marker and fades in over the end of the one before, so the moment a marker
 *  pins (usually a hit) lands on its marker at full level and never rings early in the stretch before it. */
export function renderWarp(channels, rate, from, len, markers) {
  const total = Math.round(len * rate);
  const xf = Math.max(1, Math.round(JOIN_XF * rate));
  const a0 = Math.round(from * rate);
  return channels.map((c) => {
    const out = new Float32Array(total);
    for (const g of warpSegments(markers, len)) {
      const o0 = Math.round(g.a0 * rate), o1 = Math.min(total, Math.round(g.a1 * rate));
      const pre = o0 > 0 ? Math.min(xf, o0) : 0;
      const s0 = Math.max(0, a0 + Math.round(g.s0 * rate) - pre), s1 = Math.min(c.length, a0 + Math.round(g.s1 * rate));
      const want = o1 - o0 + pre, input = c.subarray(s0, s1);
      if (want <= 0 || input.length === 0) continue;
      // stretched to exactly the length it has to fill, so no join is left short and padded with silence
      const piece = Math.abs(want - input.length) <= 1 ? input : wsola(input, want / input.length, rate);
      for (let i = 0; i < want && o0 - pre + i < total; i++) {
        const v = i < piece.length ? piece[i] : 0, at = o0 - pre + i;
        if (i < pre) { const f = i / pre; out[at] = out[at] * (1 - f) + v * f; } else out[at] = v;
      }
    }
    return out;
  });
}
