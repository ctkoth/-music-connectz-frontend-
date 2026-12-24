// ImageZ wave 4: skew and perspective, the two transforms Free Transform has beyond move / scale / rotate.
//
// Skew is an AFFINE shear, so the canvas does it exactly (render.js). Perspective is not affine: the far edge is shorter than the near
// one, which a 2D canvas has no matrix for. It is done here the way every 2D editor without a 3D pipeline does it: the picture is cut
// into a grid of small triangles and each triangle is drawn with the affine map that carries it to where the true projective map puts
// it. Everything below the drawing is pure, so it is tested without a canvas.

export const PERSP_MAX = 80;      // percent; past this the far edge is a sliver and the picture is unreadable
export const SKEW_MAX = 60;       // degrees; a shear of 90 is a line
export const GROW = 1.25;         // each triangle's clip is scaled about its centre by this: antialiased edges of two neighbours do not add up to full cover, so they must overlap (a cell is ~25px, so every edge moves out about a pixel)
export const GRID = 16;           // cells a side: 512 triangles, smooth to the eye and cheap

const clamp = (v, a, b) => Math.min(b, Math.max(a, Number.isFinite(+v) ? +v : 0));
export const cleanPersp = (v) => Math.round(clamp(v, -PERSP_MAX, PERSP_MAX));
export const cleanSkew = (v) => Math.round(clamp(v, -SKEW_MAX, SKEW_MAX) * 10) / 10;
export const hasWarp = (l) => !!(l && (l.perspH || l.perspV));

/**
 * Where the four corners (top-left, top-right, bottom-right, bottom-left) of a w x h picture go.
 * perspH > 0 turns the RIGHT edge away: it gets shorter by that percent, kept centred; below 0 it is the left edge.
 * perspV > 0 turns the BOTTOM edge away (it gets narrower); below 0, the top. The near side always keeps its full size,
 * so the picture never grows beyond its own box and the box stays a fair guide to where it is.
 */
export function perspectiveQuad(w, h, perspH = 0, perspV = 0) {
  const ph = cleanPersp(perspH) / 100, pv = cleanPersp(perspV) / 100;
  const dyR = ph > 0 ? (h * ph) / 2 : 0, dyL = ph < 0 ? (h * -ph) / 2 : 0;
  const dxB = pv > 0 ? (w * pv) / 2 : 0, dxT = pv < 0 ? (w * -pv) / 2 : 0;
  return [[dxT, dyL], [w - dxT, dyR], [w - dxB, h - dyR], [dxB, h - dyL]];
}

/** The map from the unit square to a quad (Heckbert's square-to-quadrilateral), as a function (u, v) -> [x, y]. */
export function squareToQuad(q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  let a, b, c, d, e, f, g, h;
  if (Math.abs(dx3) < 1e-9 && Math.abs(dy3) < 1e-9) {          // a parallelogram: affine
    a = x1 - x0; b = x2 - x1; c = x0; d = y1 - y0; e = y2 - y1; f = y0; g = 0; h = 0;
  } else {
    const den = dx1 * dy2 - dx2 * dy1;
    g = (dx3 * dy2 - dx2 * dy3) / den;
    h = (dx1 * dy3 - dx3 * dy1) / den;
    a = x1 - x0 + g * x1; b = x3 - x0 + h * x3; c = x0;
    d = y1 - y0 + g * y1; e = y3 - y0 + h * y3; f = y0;
  }
  return (u, v) => { const k = g * u + h * v + 1; return [(a * u + b * v + c) / k, (d * u + e * v + f) / k]; };
}

/** The picture as triangles: where each corner is in the source (0..w, 0..h) and where it lands. */
export function meshTriangles(w, h, quad, n = GRID) {
  const map = squareToQuad(quad);
  const pt = (i, j) => ({ s: [(w * i) / n, (h * j) / n], d: map(i / n, j / n) });
  const out = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), e = pt(i, j + 1);
    out.push({ s: [a.s, b.s, c.s], d: [a.d, b.d, c.d] }, { s: [a.s, c.s, e.s], d: [a.d, c.d, e.d] });
  }
  return out;
}

/** The affine matrix [a, b, c, d, e, f] (canvas order) that carries triangle s onto triangle d. */
export function affineFor(s, d) {
  const [[sx0, sy0], [sx1, sy1], [sx2, sy2]] = s, [[dx0, dy0], [dx1, dy1], [dx2, dy2]] = d;
  const den = sx0 * (sy1 - sy2) + sx1 * (sy2 - sy0) + sx2 * (sy0 - sy1);
  if (Math.abs(den) < 1e-12) return null;
  const a = (dx0 * (sy1 - sy2) + dx1 * (sy2 - sy0) + dx2 * (sy0 - sy1)) / den;
  const b = (dy0 * (sy1 - sy2) + dy1 * (sy2 - sy0) + dy2 * (sy0 - sy1)) / den;
  const c = (dx0 * (sx2 - sx1) + dx1 * (sx0 - sx2) + dx2 * (sx1 - sx0)) / den;
  const dd = (dy0 * (sx2 - sx1) + dy1 * (sx0 - sx2) + dy2 * (sx1 - sx0)) / den;
  const e = (dx0 * (sx1 * sy2 - sx2 * sy1) + dx1 * (sx2 * sy0 - sx0 * sy2) + dx2 * (sx0 * sy1 - sx1 * sy0)) / den;
  const f = (dy0 * (sx1 * sy2 - sx2 * sy1) + dy1 * (sx2 * sy0 - sx0 * sy2) + dy2 * (sx0 * sy1 - sx1 * sy0)) / den;
  return [a, b, c, dd, e, f];
}

/**
 * Draw `img` (a canvas or image, pixel size sw x sh, standing for the local w x h box) warped into `quad`.
 * `ctx` is already in the layer's local space. Each triangle is clipped a hair larger than itself so the seams between
 * neighbours do not show as hairlines.
 */
export function drawWarped(ctx, img, w, h, quad, sw = w, sh = h, n = GRID) {
  const kx = sw / w, ky = sh / h;
  for (const t of meshTriangles(w, h, quad, n)) {
    const m = affineFor(t.s, t.d);
    if (!m) continue;
    const cx = (t.d[0][0] + t.d[1][0] + t.d[2][0]) / 3, cy = (t.d[0][1] + t.d[1][1] + t.d[2][1]) / 3;
    ctx.save();
    ctx.beginPath();
    t.d.forEach(([x, y], i) => {
      const px = cx + (x - cx) * GROW, py = cy + (y - cy) * GROW;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    });
    ctx.closePath();
    ctx.clip();
    ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
    ctx.scale(1 / kx, 1 / ky);          // the triangle's source coordinates are local; the picture's pixels are kx, ky times that
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }
}
