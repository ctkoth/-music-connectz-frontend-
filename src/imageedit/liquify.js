// Liquify as pure maths, so it runs under plain node and is tested there. ImageZ.jsx owns the pointer.
//
// Nothing here pushes pixels along. A brush edits a MAP that says, for each place on the picture, where in the untouched
// original to look: out(p) = original(p + map(p)). The picture is always redrawn from the original through that map, so
// thirty strokes are as sharp as one, and Restore is just taking the map back toward zero.
//
// The map is kept on a coarse grid (a node every 2 to 4 pixels) and read between nodes. The brush is smooth, so nothing
// is lost, and a 4096 px picture costs megabytes rather than hundreds of them.

export const MODES = [
  ["push", "Push", "Drag to move what is under the brush."],
  ["shrink", "Shrink", "Hold still or drag to pull things in toward the middle of the brush."],
  ["grow", "Grow", "Hold still or drag to swell things outward."],
  ["twirl", "Twirl", "Hold still to turn things clockwise."],
  ["untwirl", "Twirl back", "Hold still to turn things the other way."],
  ["restore", "Restore", "Paint to take the Liquify back, a little at a time."],
];
export const HOLDS = new Set(["shrink", "grow", "twirl", "untwirl", "restore"]);   // these keep working while held
export const MIN_BRUSH = 20;

/** A map that moves nothing, for a w×h picture. */
export function newMap(w, h) {
  const q = Math.max(2, Math.round(Math.max(w, h) / 1024));
  const nx = Math.ceil((w - 1) / q) + 1, ny = Math.ceil((h - 1) / q) + 1;
  return { w, h, q, nx, ny, dx: new Float32Array(nx * ny), dy: new Float32Array(nx * ny) };
}

/** Where the map points at (x, y), as an offset, read between its nodes and held at the edges. */
export function mapAt(m, x, y) {
  const gx = Math.min(m.nx - 1, Math.max(0, x / m.q)), gy = Math.min(m.ny - 1, Math.max(0, y / m.q));
  const i = Math.min(m.nx - 2, Math.floor(gx)), j = Math.min(m.ny - 2, Math.floor(gy));
  if (i < 0 || j < 0) return [m.dx[0], m.dy[0]];
  const u = gx - i, v = gy - j, a = j * m.nx + i, b = a + m.nx;
  const mix = (d) => (d[a] * (1 - u) + d[a + 1] * u) * (1 - v) + (d[b] * (1 - u) + d[b + 1] * u) * v;
  return [mix(m.dx), mix(m.dy)];
}

/**
 * One dab at (x, y). `move` is how far the pointer went (Push only), `k` the strength from 0 to 1, `sel` a selection the
 * effect stays inside. Returns the pixel box that has to be redrawn.
 */
export function dab(m, mode, x, y, size, { move = [0, 0], k = 0.6, sel = null } = {}) {
  const R = Math.max(MIN_BRUSH, size) / 2, { q, nx, ny } = m;
  const i0 = Math.max(0, Math.ceil((x - R) / q)), i1 = Math.min(nx - 1, Math.floor((x + R) / q));
  const j0 = Math.max(0, Math.ceil((y - R) / q)), j1 = Math.min(ny - 1, Math.floor((y + R) / q));
  if (i1 < i0 || j1 < j0) return null;
  // A push longer than this in one dab would fold the picture over itself; the caller walks long drags in short steps.
  const len = Math.hypot(...move), cap = R * 0.5, s = len > cap ? cap / len : 1;
  const mx = move[0] * s * k, my = move[1] * s * k;
  const out = [];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const px = i * q, py = j * q, ox = px - x, oy = py - y, d2 = (ox * ox + oy * oy) / (R * R);
    if (d2 >= 1) continue;
    let f = (1 - d2) * (1 - d2);
    if (sel) f *= sel.data[Math.min(m.h - 1, py) * sel.w + Math.min(m.w - 1, px)] / 255;
    if (!f) continue;
    const at = j * nx + i;
    if (mode === "restore") { const t = 1 - 0.2 * k * f; out.push(at, m.dx[at] * t, m.dy[at] * t); continue; }
    let vx = 0, vy = 0;                               // where this place now looks, before the map it already had
    if (mode === "push") { vx = -mx * f; vy = -my * f; }
    else if (mode === "shrink") { vx = ox * 0.08 * k * f; vy = oy * 0.08 * k * f; }
    else if (mode === "grow") { vx = -ox * 0.08 * k * f; vy = -oy * 0.08 * k * f; }
    else {
      const a = (mode === "twirl" ? -1 : 1) * 0.09 * k * f, c = Math.cos(a), n = Math.sin(a);
      vx = ox * c - oy * n - ox; vy = ox * n + oy * c - oy;
    }
    const [bx, by] = mapAt(m, px + vx, py + vy);
    out.push(at, vx + bx, vy + by);
  }
  // Written after every read, so a node never sees its neighbour's new value.
  for (let n = 0; n < out.length; n += 3) { m.dx[out[n]] = out[n + 1]; m.dy[out[n]] = out[n + 2]; }
  const L = Math.max(0, Math.floor(x - R - q)), T = Math.max(0, Math.floor(y - R - q));
  return { x: L, y: T, w: Math.min(m.w, Math.ceil(x + R + q)) - L, h: Math.min(m.h, Math.ceil(y + R + q)) - T };
}

/** Redraw `box` of `img` from `orig` through the map. A place that looks past the edge gets the edge, never a hole. */
export function redraw(img, orig, m, box) {
  if (!box) return;
  const { w, h } = m, S = orig.data, D = img.data;
  for (let y = box.y; y < box.y + box.h; y++) for (let x = box.x; x < box.x + box.w; x++) {
    const o = (y * w + x) * 4;
    const [dx, dy] = mapAt(m, x, y);
    if (Math.abs(dx) < 1e-3 && Math.abs(dy) < 1e-3) { for (let c = 0; c < 4; c++) D[o + c] = S[o + c]; continue; }
    const sx = Math.min(w - 1, Math.max(0, x + dx)), sy = Math.min(h - 1, Math.max(0, y + dy));
    const x0 = Math.floor(sx), y0 = Math.floor(sy), x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1);
    const u = sx - x0, v = sy - y0;
    const p = [(y0 * w + x0) * 4, (y0 * w + x1) * 4, (y1 * w + x0) * 4, (y1 * w + x1) * 4];
    const t = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v];
    // Colours are weighted by how solid they are, so a cut-out's edge does not pick up black from the empty side.
    let a = 0, r = 0, g = 0, b = 0;
    for (let n = 0; n < 4; n++) {
      const wa = t[n] * S[p[n] + 3];
      a += wa; r += S[p[n]] * wa; g += S[p[n] + 1] * wa; b += S[p[n] + 2] * wa;
    }
    D[o] = a ? Math.round(r / a) : 0; D[o + 1] = a ? Math.round(g / a) : 0; D[o + 2] = a ? Math.round(b / a) : 0; D[o + 3] = Math.round(a);
  }
}

/** The box that covers both. */
export function union(a, b) {
  if (!a || !b) return a || b;
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
}
