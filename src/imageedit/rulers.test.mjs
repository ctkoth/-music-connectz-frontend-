import test from "node:test";
import assert from "node:assert/strict";
import { niceStep, rulerTicks, canvasPos } from "./rulers.js";
import {
  addGuide, moveGuide, removeGuide, clearGuides, cleanGuides, guidesOf, guideCount, MAX_GUIDES,
  newDoc, addLayer, crop, resizeCanvas, scaleDoc, rotateDoc, snap, toProject, fromProject, boxOf,
} from "./layers.js";

test("the step is the smallest round one whose labels clear the gap", () => {
  assert.equal(niceStep(1), 100);          // 1 px per pixel: labels every 100 are 100 apart
  assert.equal(niceStep(0.5), 200);        // fit-zoomed out
  assert.equal(niceStep(4), 20);           // zoomed in
  assert.equal(niceStep(0), 100);          // junk scale falls back to 1
  assert.ok(niceStep(0.001) >= 5000);
});

test("ticks: majors carry the number, minors only appear when they are not a comb", () => {
  const near = rulerTicks(200, 4);          // step 20, minor 4 -> 16 px apart: shown
  assert.ok(near.some((t) => !t.major));
  assert.deepEqual(near.filter((t) => t.major).map((t) => t.label), ["0", "20", "40", "60", "80", "100", "120", "140", "160", "180", "200"]);
  const tiny = rulerTicks(10, 60);          // step 1: a fifth of a pixel is not a tick
  assert.ok(tiny.every((t) => t.major));
  const far = rulerTicks(2000, 0.25);       // step 250, minors every 50 screen-12px apart
  assert.ok(far.filter((t) => !t.major).length > 0);
  assert.ok(far.every((t, i) => i === 0 || (t.pos - far[i - 1].pos) * 0.25 >= 11));
});

test("a screen coordinate becomes a whole canvas pixel, or null off the canvas", () => {
  assert.equal(canvasPos(150, 100, 0.5, 1000), 100);
  assert.equal(canvasPos(50, 100, 0.5, 1000), null);
  assert.equal(canvasPos(100 + 1000 * 0.5 + 10, 100, 0.5, 1000), null);
  assert.equal(canvasPos(100, 100, 0.5, 1000), 0);
});

test("guides: add, move, remove and clear; outside, repeats and the limit change nothing", () => {
  let d = newDoc(400, 300);
  d = addGuide(d, "v", 100); d = addGuide(d, "h", 50);
  assert.deepEqual(guidesOf(d), { v: [100], h: [50] });
  assert.equal(addGuide(d, "v", 100), d, "a repeat is nothing");
  assert.equal(addGuide(d, "v", 401), d, "outside the canvas");
  assert.equal(addGuide(d, "v", -1), d);
  assert.equal(addGuide(d, "x", 5), d, "a bad axis");
  d = moveGuide(d, "v", 100, 200);
  assert.deepEqual(guidesOf(d).v, [200]);
  assert.equal(moveGuide(d, "v", 999, 5), d, "no such guide");
  d = removeGuide(d, "h", 50);
  assert.deepEqual(guidesOf(d), { v: [200], h: [] });
  d = clearGuides(d);
  assert.equal(guideCount(d), 0);
  assert.equal("guides" in d, false, "a doc with none carries no key");
  let many = newDoc(1000, 1000);
  for (let i = 0; i < MAX_GUIDES + 5; i++) many = addGuide(many, "v", i * 10);
  assert.equal(guideCount(many), MAX_GUIDES);
});

test("a hand-written guides object is cleaned", () => {
  const g = cleanGuides({ v: [5, 5, "7", -3, 9999, NaN, 12.4], h: "no" }, 100, 100);
  assert.deepEqual(g, { v: [5, 7, 12], h: [] });
});

test("guides move with the picture: crop, canvas size and image size", () => {
  let d = addGuide(addGuide(newDoc(400, 300), "v", 100), "h", 200);
  const c = crop(d, { x: 40, y: 50, w: 200, h: 200 });
  assert.deepEqual(guidesOf(c), { v: [60], h: [150] });
  const off = crop(addGuide(newDoc(400, 300), "v", 10), { x: 40, y: 0, w: 200, h: 300 });
  assert.equal(guideCount(off), 0, "a guide cropped away is gone");
  const r = resizeCanvas(d, 500, 400, "br");        // pinned bottom right: the picture shifts by 100,100
  assert.deepEqual(guidesOf(r), { v: [200], h: [300] });
  const s = scaleDoc(d, 2);
  assert.deepEqual(guidesOf(s), { v: [200], h: [400] });
});

test("a quarter turn swaps the axes", () => {
  const d = addGuide(addGuide(newDoc(400, 300), "v", 100), "h", 50);
  const cw = rotateDoc(d, 1);                       // 300 wide, 400 tall
  assert.equal(cw.w, 300);
  assert.deepEqual(guidesOf(cw), { v: [250], h: [100] });   // the horizontal at y=50 -> vertical at x = 300-50; the vertical at x=100 -> horizontal at y=100
  const ccw = rotateDoc(d, -1);
  assert.deepEqual(guidesOf(ccw), { v: [50], h: [300] });   // h at y=50 -> vertical x=50; v at x=100 -> horizontal y = 400-100
  assert.deepEqual(guidesOf(rotateDoc(cw, -1)), guidesOf(d), "turning back returns every line");
});

test("a moving layer snaps onto a guide", () => {
  let d = addGuide(newDoc(400, 300, null), "v", 130);
  d = addLayer(d, { kind: "shape", shape: "rect", x: 100, y: 100, w: 60, h: 40, color: "#ff0000" });
  const l = d.layers[0];
  const b = boxOf(l, d);
  const s = snap(d, l.id, { ...b, x: 127 }, 8);       // left edge 127, 3 from the guide at 130
  assert.equal(s.dx, 3);
  assert.deepEqual(s.guides.v, [130]);
});

test("guides survive a saved project and a hand-edited one is cleaned", async () => {
  const d = addGuide(addGuide(newDoc(400, 300), "v", 100), "h", 50);
  const text = await toProject(d, async (src) => src);
  assert.deepEqual(guidesOf(fromProject(text)), { v: [100], h: [50] });
  const hacked = JSON.parse(text); hacked.guides = { v: [1e9, 20], h: ["x"] };
  assert.deepEqual(guidesOf(fromProject(JSON.stringify(hacked))), { v: [20], h: [] });
  const none = JSON.parse(text); delete none.guides;
  assert.equal(guideCount(fromProject(JSON.stringify(none))), 0, "an older project has none");
});
