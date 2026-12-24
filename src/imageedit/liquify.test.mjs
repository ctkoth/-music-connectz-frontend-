// ImageZ's Liquify: what moves, what stays, and that strokes never soften the picture.
import test from "node:test";
import assert from "node:assert/strict";
import { MODES, dab, mapAt, newMap, redraw, union } from "./liquify.js";
import { makeLayer, isPixelPicture, newDoc } from "./layers.js";

const W = 160, H = 120, close = (a, b, e = 0.01) => Math.abs(a - b) < e;
const image = (fn) => { const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d.set(fn(x, y), (y * W + x) * 4); return { width: W, height: H, data: d }; };
const copy = (i) => ({ ...i, data: new Uint8ClampedArray(i.data) });
const full = { x: 0, y: 0, w: W, h: H };

test("a map that moves nothing gives the picture back byte for byte", () => {
  const src = image((x, y) => [x, y, (x * y) % 256, 255 - (x % 90)]), out = copy(src);
  out.data.fill(7);
  redraw(out, src, newMap(W, H), full);
  assert.deepEqual(out.data, src.data);
});

test("Push carries what is under the brush the way the pointer went, and nothing outside it", () => {
  const m = newMap(W, H);
  for (let i = 0; i < 10; i++) dab(m, "push", 80 + i * 2, 60, 60, { move: [2, 0], k: 1 });
  const src = image((x) => (x >= 78 && x <= 82 ? [255, 0, 0, 255] : [0, 0, 0, 255])), out = copy(src);
  redraw(out, src, m, full);
  const redAt = (y) => { let n = 0, s = 0; for (let x = 0; x < W; x++) { const r = out.data[(y * W + x) * 4]; n += r; s += r * x; } return s / n; };
  assert.ok(redAt(60) > 90 && redAt(60) < 101, `the line's middle went ${redAt(60)}`);
  assert.ok(close(redAt(5), 80), "far above it did not move");
  assert.deepEqual(mapAt(m, 80, 5), [0, 0]);
});

test("Shrink looks further out, Grow looks further in, Twirl turns clockwise and Twirl back undoes it", () => {
  const one = (mode) => { const m = newMap(W, H); dab(m, mode, 80, 60, 80, { k: 1 }); return mapAt(m, 96, 60); };
  assert.ok(one("shrink")[0] > 0.3);
  assert.ok(one("grow")[0] < -0.3);
  // Clockwise on screen (y down): what is now on the right came from above it.
  assert.ok(one("twirl")[1] < -0.3);
  assert.ok(one("untwirl")[1] > 0.3);
});

test("forty strokes are as sharp as one, because the picture is always drawn from the original", () => {
  const m = newMap(W, H), src = image((x) => (x % 8 < 4 ? [255, 255, 255, 255] : [0, 0, 0, 255])), out = copy(src);
  for (let i = 0; i < 40; i++) redraw(out, src, m, dab(m, "push", 80, 60, 70, { move: [i % 2 ? -3 : 3, 0], k: 1 }));
  const v = [...Array(80)].map((_, i) => out.data[(60 * W + 40 + i) * 4]);
  assert.ok(Math.max(...v) > 240 && Math.min(...v) < 15, "still full black and full white after 40 strokes");
});

test("Restore takes it all the way back", () => {
  const m = newMap(W, H), src = image((x, y) => [x, y, 0, 255]), out = copy(src);
  dab(m, "push", 80, 60, 40, { move: [8, 4], k: 1 });
  for (let i = 0; i < 80; i++) dab(m, "restore", 80, 60, 120, { k: 1 });
  redraw(out, src, m, full);
  assert.deepEqual(out.data, src.data);
});

test("a selection freezes everything outside it", () => {
  const sel = { w: W, h: H, data: new Uint8ClampedArray(W * H) };
  for (let y = 0; y < H; y++) for (let x = 0; x < 80; x++) sel.data[y * W + x] = 255;
  const m = newMap(W, H);
  dab(m, "push", 80, 60, 80, { move: [0, 10], k: 1, sel });
  assert.ok(mapAt(m, 70, 60)[1] < -3);
  assert.deepEqual(mapAt(m, 90, 60), [0, 0]);
});

test("a drag never folds the picture over itself, however far one step goes", () => {
  const m = newMap(W, H);
  dab(m, "push", 80, 60, 100, { move: [500, 0], k: 1 });
  let last = -Infinity;
  for (let x = 0; x < W; x += 2) { const s = x + mapAt(m, x, 60)[0]; assert.ok(s >= last, `at ${x}`); last = s; }
});

test("edges: past the border it repeats the border, and a cut-out's edge picks up no black", () => {
  const src = image((x) => (x < 80 ? [200, 100, 50, 255] : [0, 0, 0, 0])), out = copy(src), m = newMap(W, H);
  redraw(out, src, m, dab(m, "push", 4, 60, 60, { move: [10, 0], k: 1 }));
  assert.equal(out.data[(60 * W) * 4 + 3], 255, "no hole opens at the border");
  redraw(out, src, m, dab(m, "push", 80, 60, 60, { move: [7.3, 0], k: 1 }));
  for (let x = 60; x < 110; x++) { const o = (60 * W + x) * 4; if (out.data[o + 3]) assert.ok(close(out.data[o], 200, 1.5), `x ${x}`); }
});

test("a dab off the picture, a tiny picture, and the redraw box", () => {
  const m = newMap(W, H);
  assert.equal(dab(m, "push", -200, 60, 40, { move: [3, 0] }), null);
  const b = dab(m, "grow", 2, 2, 60);
  assert.ok(b.x === 0 && b.y === 0 && b.w < 50);
  const t = newMap(1, 1); dab(t, "grow", 0, 0, 20); assert.deepEqual(mapAt(t, 0, 0).map(Math.abs), [0, 0]);
  assert.deepEqual(union({ x: 0, y: 5, w: 4, h: 4 }, { x: 10, y: 0, w: 5, h: 5 }), { x: 0, y: 0, w: 15, h: 9 });
  assert.equal(union(null, null), null);
  assert.ok(newMap(4096, 4096).dx.length < 1100 * 1100, "a big picture keeps a coarse map");
  assert.equal(new Set(MODES.map(([k]) => k)).size, MODES.length);
});

test("a layer still counts as its own pixels only while nothing was changed on it", () => {
  const doc = newDoc(100, 80), l = makeLayer({ kind: "image", src: "blob:a", w: 100, h: 80 });
  assert.equal(isPixelPicture(l, doc), true);
  assert.equal(isPixelPicture({ ...l, opacity: 40, name: "Face" }, doc), true, "opacity is not in the pixels");
  for (const p of [{ x: 3 }, { rotate: 5 }, { scale: 1.2 }, { flipX: true }, { skewX: 4 }, { perspH: 9 }, { w: 50 }, { adj: { brightness: 120 } }]) {
    assert.equal(isPixelPicture(makeLayer({ ...l, ...p }), doc), false, JSON.stringify(p));
  }
  assert.equal(isPixelPicture(makeLayer({ kind: "text" }), doc), false);
});
