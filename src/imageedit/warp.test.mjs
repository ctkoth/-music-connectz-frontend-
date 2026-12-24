import test from "node:test";
import assert from "node:assert/strict";
import { perspectiveQuad, squareToQuad, meshTriangles, affineFor, cleanPersp, cleanSkew, hasWarp, PERSP_MAX, GRID } from "./warp.js";

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);
const apply = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

test("no perspective is the plain rectangle", () => {
  assert.deepEqual(perspectiveQuad(200, 100, 0, 0), [[0, 0], [200, 0], [200, 100], [0, 100]]);
  assert.equal(hasWarp({}), false);
  assert.equal(hasWarp({ perspH: 0, perspV: 0 }), false);
  assert.equal(hasWarp({ perspV: 5 }), true);
});

test("turning the right edge away shortens it about its centre and leaves the left edge whole", () => {
  const q = perspectiveQuad(200, 100, 40, 0);
  assert.deepEqual(q[0], [0, 0]);
  assert.deepEqual(q[3], [0, 100]);
  near(q[1][1], 20); near(q[2][1], 80);         // 40% shorter: 20 off the top and bottom
  assert.equal(q[1][0], 200);
});

test("a negative value turns the near edge the other way", () => {
  const q = perspectiveQuad(200, 100, -40, 0);
  near(q[0][1], 20); near(q[3][1], 80); assert.equal(q[1][1], 0);
  const v = perspectiveQuad(200, 100, 0, 50);
  near(v[3][0], 50); near(v[2][0], 150); assert.equal(v[0][0], 0);
  const t = perspectiveQuad(200, 100, 0, -50);
  near(t[0][0], 50); near(t[1][0], 150);
});

test("the picture never leaves its own box", () => {
  for (const [h, v] of [[80, 80], [-80, 80], [80, -80], [-80, -80], [33, -61]]) {
    for (const [x, y] of perspectiveQuad(300, 200, h, v)) { assert.ok(x >= -1e-9 && x <= 300 + 1e-9); assert.ok(y >= -1e-9 && y <= 200 + 1e-9); }
  }
});

test("values are clamped and junk is nothing", () => {
  assert.equal(cleanPersp(500), PERSP_MAX);
  assert.equal(cleanPersp(-500), -PERSP_MAX);
  assert.equal(cleanPersp("abc"), 0);
  assert.equal(cleanSkew(200), 60);
  assert.equal(cleanSkew(12.34), 12.3);
  assert.equal(cleanSkew(undefined), 0);
});

test("the projective map sends the unit square's corners to the quad's corners", () => {
  const q = perspectiveQuad(200, 100, 40, 25);
  const f = squareToQuad(q);
  [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, v], i) => { const [x, y] = f(u, v); near(x, q[i][0]); near(y, q[i][1]); });
});

test("a parallelogram is handled without dividing by zero", () => {
  const f = squareToQuad([[10, 0], [110, 0], [100, 50], [0, 50]]);   // a plain shear
  const [x, y] = f(0.5, 0.5);
  near(x, 55); near(y, 25);
});

test("the middle of the picture lands inside the shortened edge, not at the average of the corners' height", () => {
  const f = squareToQuad(perspectiveQuad(200, 100, 60, 0));
  const [, yMid] = f(1, 0.5);
  near(yMid, 50);                                   // the right edge's midpoint stays at the middle
  const [xq] = f(0.5, 0.5);
  assert.ok(xq > 100, "points are pushed toward the NEAR side's far end under perspective, not linear");
});

test("the mesh covers the picture exactly once: GRID x GRID cells, two triangles each, source areas add up", () => {
  const tris = meshTriangles(160, 80, perspectiveQuad(160, 80, 30, 30));
  assert.equal(tris.length, GRID * GRID * 2);
  const area = (t) => Math.abs((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1])) / 2;
  near(tris.reduce((s, t) => s + area(t.s), 0), 160 * 80, 1e-6);
});

test("each triangle's affine map carries its source corners onto its destination corners", () => {
  for (const t of meshTriangles(100, 60, perspectiveQuad(100, 60, 50, -35), 4)) {
    const m = affineFor(t.s, t.d);
    t.s.forEach((p, i) => { const [x, y] = apply(m, p); near(x, t.d[i][0], 1e-6); near(y, t.d[i][1], 1e-6); });
  }
  assert.equal(affineFor([[0, 0], [1, 1], [2, 2]], [[0, 0], [1, 0], [0, 1]]), null);   // a flat triangle has no map
});

test("destination triangles tile the quad: their areas add up to the quad's own area", () => {
  const w = 120, h = 90, q = perspectiveQuad(w, h, 45, 20);
  const shoelace = (p) => Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)) / 2;
  const area = (t) => Math.abs((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1])) / 2;
  near(meshTriangles(w, h, q).reduce((s, t) => s + area(t.d), 0), shoelace(q), 1e-4);
});
