import test from "node:test";
import assert from "node:assert/strict";
import {
  addMaskStroke, scaleDoc, rotateDoc, boxOf, effective, groupLayers, ungroup, updateGroup, snap, hasStyle, moveLayerTo, gradeOpacity, replaceLayer, fromProject, shapeFromDrag, toProject,
  ADJ0, MAX_SIDE, canAdd, cleanFont, fontsFor, addLayer, addStroke, below, crop, cropRect, duplicateLayer, filterOf, fitImage,
  moveLayer, newDoc, pick, removeLayer, resizeCanvas, ANCHORS, snapToGrid, updateLayer, clipBase,
} from "./layers.js";

test("a clipped layer sits on the first unclipped layer below it, and a run of clips shares that base", () => {
  // Listed top first: two clipped layers above a base, then the bottom layer.
  const L = [{ clip: true }, { clip: true }, { clip: false }, { clip: false }];
  assert.equal(clipBase(L, 0), 2);
  assert.equal(clipBase(L, 1), 2);
  assert.equal(clipBase(L, 2), -1, "a layer that isn't clipped has no base");
  assert.equal(clipBase(L, 3), -1);
});

test("a clipped layer with nothing below it to clip to has no base", () => {
  assert.equal(clipBase([{ clip: false }, { clip: true }], 1), -1);
  assert.equal(clipBase([{ clip: true }, { clip: true }], 0), -1);
});

test("a new layer is not clipped, and only a real true turns the clip on", () => {
  const d = addLayer(newDoc(50, 50), { kind: "paint", name: "A" });
  assert.equal(d.layers[0].clip, false);
  assert.equal(addLayer(newDoc(50, 50), { kind: "paint", clip: "yes" }).layers[0].clip, false);
  assert.equal(addLayer(newDoc(50, 50), { kind: "paint", clip: true }).layers[0].clip, true);
});

test("clipping survives a project file, and a hand-edited value that isn't true is read as off", async () => {
  const doc = addLayer(newDoc(40, 40), { kind: "paint", name: "Shade", clip: true });
  const back = fromProject(await toProject(doc, async (s) => s));
  assert.equal(back.layers[0].clip, true);
  const junk = JSON.stringify({ imagez: 1, w: 40, h: 40, layers: [{ kind: "paint", name: "x", clip: "yes" }], groups: {} });
  assert.equal(fromProject(junk).layers[0].clip, false);
});

test("a new document has a background fill at the bottom", () => {
  const d = newDoc(800, 600);
  assert.equal(d.w, 800);
  assert.equal(d.layers.length, 1);
  assert.equal(d.layers[0].kind, "fill");
});

test("sizes are clamped to what a tab can hold", () => {
  assert.equal(newDoc(99999, 0).w, MAX_SIDE);
  assert.equal(newDoc(99999, 0).h, 1);
});

test("a new layer goes on top, or directly above the one named", () => {
  let d = newDoc();
  d = addLayer(d, { kind: "paint", id: "a" });
  d = addLayer(d, { kind: "text", id: "b" });
  assert.deepEqual(d.layers.map((l) => l.id).slice(0, 2), ["b", "a"]);
  d = addLayer(d, { kind: "paint", id: "c" }, "a");
  assert.deepEqual(d.layers.map((l) => l.id).slice(0, 3), ["b", "c", "a"]);
});

test("the tier sets the ceiling, and null (StatZ) is unlimited", () => {
  let d = newDoc(10, 10, null);
  for (let i = 0; i < 80; i++) d = addLayer(d, { kind: "paint" });
  assert.equal(d.layers.length, 80);
  assert.equal(canAdd(d, 5), false);
  assert.equal(canAdd(d, null), true);
  assert.equal(canAdd(newDoc(), 5), true);
});

test("text options are cleaned: an unknown font falls back, sizes are bounded", () => {
  assert.equal(fontsFor(6).length, 6);
  assert.ok(fontsFor(null).length > 6);
  assert.equal(cleanFont("Papyrus"), "Papyrus, Inter, system-ui, sans-serif");
  assert.equal(cleanFont(cleanFont("Papyrus")), "Papyrus, Inter, system-ui, sans-serif");
  assert.equal(cleanFont("x; } body { color: red"), "Inter, system-ui, sans-serif");
  const l = addLayer(newDoc(), { kind: "text", font: "evil()", align: "middle", outlineW: 999, italic: 1 }).layers[0];
  assert.equal(l.font, "Inter, system-ui, sans-serif");
  assert.equal(l.align, "left");
  assert.equal(l.outlineW, 100);
  assert.equal(l.italic, true);
});

test("move up and down swap neighbours and stop at the ends", () => {
  let d = addLayer(addLayer(newDoc(10, 10, null), { id: "a" }), { id: "b" });
  assert.deepEqual(moveLayer(d, "a", -1).layers.map((l) => l.id), ["a", "b"]);
  assert.equal(moveLayer(d, "b", -1), d);
  assert.equal(below(d, "b").id, "a");
  assert.equal(below(d, "a"), null);
});

test("update keeps the id and kind and cleans what it is given", () => {
  let d = addLayer(newDoc(), { kind: "text", id: "t" });
  d = updateLayer(d, "t", { id: "x", kind: "image", opacity: 400, blend: "nonsense", adj: { blur: 999 } });
  const l = d.layers[0];
  assert.equal(l.id, "t");
  assert.equal(l.kind, "text");
  assert.equal(l.opacity, 100);
  assert.equal(l.blend, "source-over");
  assert.equal(l.adj.blur, 40);
});

test("duplicate sits directly above the original, offset, and remove drops it", () => {
  let d = addLayer(newDoc(), { kind: "text", id: "t", x: 5 });
  d = duplicateLayer(d, "t");
  assert.equal(d.layers.length, 3);
  assert.equal(d.layers[1].id, "t");
  assert.equal(d.layers[0].x, 25);
  assert.equal(removeLayer(d, "t").layers.length, 2);
});

test("filterOf is empty at rest and names only what moved", () => {
  assert.equal(filterOf(ADJ0), "");
  assert.equal(filterOf({ ...ADJ0, contrast: 120, hue: -10 }), "contrast(120%) hue-rotate(-10deg)");
});

test("strokes are stored relative to the layer, so moving the layer moves the paint", () => {
  let d = addLayer(newDoc(), { kind: "paint", id: "p", x: 100, y: 50 });
  d = addStroke(d, "p", { color: "#f00", size: 10, points: [[110, 60], [120, 70]] });
  assert.deepEqual(d.layers[0].strokes[0].points, [[10, 10], [20, 20]]);
  assert.equal(addStroke(d, "missing", { points: [[1, 1]] }), d);
});

test("crop shifts layers and never touches a fill", () => {
  let d = addLayer(newDoc(1000, 1000), { kind: "text", id: "t", x: 300, y: 400 });
  const r = cropRect(d, [500, 600], [200, 100]);
  assert.deepEqual(r, { x: 200, y: 100, w: 300, h: 500 });
  d = crop(d, r);
  assert.equal(d.w, 300);
  assert.equal(d.layers[0].x, 100);
  assert.equal(d.layers[1].x, 0);
  assert.equal(cropRect(d, [5, 5], [6, 6]), null);
});

test("resizing the canvas from the centre keeps content centred", () => {
  const d = resizeCanvas(addLayer(newDoc(100, 100), { kind: "text", id: "t", x: 10 }), 200, 100);
  assert.equal(d.layers[0].x, 60);
});

test("a big image is fitted down, a small one is never enlarged", () => {
  const d = newDoc(1000, 500);
  assert.deepEqual(fitImage(d, 2000, 500), { scale: 0.5, x: 0, y: 125 });
  assert.equal(fitImage(d, 100, 100).scale, 1);
});

test("pick grabs the topmost visible, unlocked layer under the point", () => {
  let d = newDoc(1000, 1000);
  d = addLayer(d, { kind: "image", id: "low", x: 0, y: 0, w: 500, h: 500 });
  d = addLayer(d, { kind: "image", id: "high", x: 100, y: 100, w: 100, h: 100 });
  assert.equal(pick(d, 150, 150), "high");
  assert.equal(pick(updateLayer(d, "high", { visible: false }), 150, 150), "low");
  assert.equal(pick(updateLayer(d, "high", { locked: true }), 150, 150), "low");
  assert.equal(pick(d, 900, 900), null);
});

test("pen pressure is kept per point, clamped, and a mouse stroke carries none", () => {
  let d = addLayer(newDoc(), { kind: "paint", id: "p" });
  d = addStroke(d, "p", { points: [[1, 1, 0.333], [2, 2, 5]] });
  assert.deepEqual(d.layers[0].strokes[0].points, [[1, 1, 0.33], [2, 2, 1]]);
});

test("a mask stroke needs a mask, and crop moves the mask with the canvas", () => {
  let d = addLayer(newDoc(1000, 1000), { kind: "paint", id: "p" });
  assert.equal(addMaskStroke(d, "p", { hide: true, points: [[10, 10]] }), d);
  d = updateLayer(d, "p", { mask: { strokes: [] } });
  d = addMaskStroke(d, "p", { hide: true, size: 30, points: [[110, 120]] });
  assert.deepEqual(d.layers[0].mask.strokes[0], { hide: true, size: 30, points: [[110, 120]] });
  d = crop(d, { x: 100, y: 100, w: 500, h: 500 });
  assert.deepEqual(d.layers[0].mask.strokes[0].points, [[10, 20]]);
});

test("shapes from a drag: boxes normalise, a line keeps its direction", () => {
  assert.deepEqual(shapeFromDrag([50, 60], [10, 20], "rect"), { x: 10, y: 20, w: 40, h: 40 });
  assert.deepEqual(shapeFromDrag([50, 60], [10, 20], "line"), { x: 50, y: 60, w: -40, h: -40 });
  const d = addLayer(newDoc(), { kind: "shape", shape: "nonsense" });
  assert.equal(d.layers[0].shape, "rect");
});

test("a project round-trips, and a file with an outside image address drops that layer", async () => {
  let d = addLayer(newDoc(300, 200), { kind: "text", text: "hi", flipX: true });
  d = addLayer(d, { kind: "image", src: "blob:x", w: 10, h: 10 });
  const text = await toProject(d, async () => "data:image/png;base64,AAAA");
  const back = fromProject(text);
  assert.equal(back.w, 300);
  assert.deepEqual(back.layers.map((l) => l.kind), ["image", "text", "fill"]);
  assert.equal(back.layers[1].flipX, true);
  const evil = text.replace("data:image/png;base64,AAAA", "https://example.com/x.png");
  assert.deepEqual(fromProject(evil).layers.map((l) => l.kind), ["text", "fill"]);
  assert.throws(() => fromProject("{}"));
});

test("graded opacity steps down the stack and leaves the background fill", () => {
  let d = newDoc();
  for (const id of ["a", "b", "c"]) d = addLayer(d, { kind: "paint", id });
  d = gradeOpacity(d, 100, 20);
  assert.deepEqual(d.layers.map((l) => l.opacity), [100, 60, 20, 100]);
});

test("a mask fade is cleaned, and replace keeps the slot and id", () => {
  let d = addLayer(newDoc(), { kind: "paint", id: "p", mask: { strokes: [], fade: { from: 500, style: "x" } } });
  assert.deepEqual(d.layers[0].mask.fade, { from: 100, to: 0, angle: 90, style: "linear" });
  d = replaceLayer(d, "p", { kind: "image", src: "blob:z", w: 5, h: 5, opacity: 40 });
  assert.equal(d.layers[0].id, "p");
  assert.equal(d.layers[0].kind, "image");
  assert.equal(d.layers[0].opacity, 40);
});

test("dragging a layer to a slot moves it there and clamps past the ends", () => {
  let d = newDoc(10, 10, null);
  for (const id of ["a", "b", "c"]) d = addLayer(d, { id });
  assert.deepEqual(moveLayerTo(d, "a", 0).layers.map((l) => l.id), ["a", "c", "b"]);
  assert.deepEqual(moveLayerTo(d, "c", 99).layers.map((l) => l.id), ["b", "a", "c"]);
  assert.equal(moveLayerTo(d, "c", 0), d);
});

test("grouping pulls layers together, and the group's switch and opacity apply to them", () => {
  let d = newDoc(100, 100);
  for (const id of ["a", "b", "c"]) d = addLayer(d, { kind: "paint", id, opacity: 80 });
  d = groupLayers(d, ["c", "a"], "Pair");
  const gid = d.layers.find((l) => l.id === "a").group;
  assert.deepEqual(d.layers.map((l) => l.id).slice(0, 3), ["c", "a", "b"]);
  d = updateGroup(d, gid, { opacity: 50 });
  assert.deepEqual(effective(d, d.layers[0]), { visible: true, opacity: 40 });
  d = updateGroup(d, gid, { visible: false });
  assert.equal(effective(d, d.layers[1]).visible, false);
  assert.equal(effective(d, d.layers[2]).visible, true);
  d = ungroup(d, gid);
  assert.equal(d.layers[0].group, null);
  assert.deepEqual(d.groups, {});
});

test("groups survive a project file; a layer naming a missing group is ungrouped", async () => {
  let d = groupLayers(addLayer(newDoc(10, 10), { kind: "text", id: "t" }), ["t"], "G");
  const back = fromProject(await toProject(d, async (x) => x));
  assert.equal(Object.values(back.groups)[0].name, "G");
  assert.ok(back.layers[0].group);
  const broken = JSON.parse(await toProject(d, async (x) => x)); broken.groups = {};
  assert.equal(fromProject(JSON.stringify(broken)).layers[0].group, null);
});

test("snapping lands on the canvas centre within the threshold and not beyond", () => {
  const d = newDoc(1000, 1000);
  const near = snap(d, "x", { x: 446, y: 10, w: 100, h: 100 }, 8);
  assert.equal(near.dx, 4);
  assert.deepEqual(near.guides.v, [500]);
  assert.equal(snap(d, "x", { x: 300, y: 300, w: 10, h: 10 }, 8).dx, 0);
});

test("styles are cleaned and only count when one is on", () => {
  const l = addLayer(newDoc(), { kind: "text", style: { shadow: { on: true, blur: 9999 } } }).layers[0];
  assert.equal(l.style.shadow.blur, 200);
  assert.equal(hasStyle(l), true);
  assert.equal(hasStyle(addLayer(newDoc(), { kind: "text", style: { shadow: { on: false } } }).layers[0]), false);
});

test("image size scales the canvas and every layer with it", () => {
  let d = addLayer(newDoc(1000, 500), { kind: "text", id: "t", x: 100, y: 50, scale: 1 });
  d = scaleDoc(d, 0.5);
  assert.deepEqual([d.w, d.h], [500, 250]);
  assert.equal(d.layers[0].x, 50);
  assert.equal(d.layers[0].scale, 0.5);
});

test("a quarter turn swaps the sides and moves a layer's centre to its turned place", () => {
  let d = addLayer(newDoc(1000, 500), { kind: "image", id: "i", src: "x", w: 100, h: 100, x: 0, y: 0 });
  d = rotateDoc(d, 1);
  assert.deepEqual([d.w, d.h], [500, 1000]);
  const b = boxOf(d.layers[0], d);
  assert.deepEqual([b.x + b.w / 2, b.y + b.h / 2], [450, 50]);
  assert.equal(d.layers[0].rotate, 90);
  const back = rotateDoc(d, -1);
  const b2 = boxOf(back.layers[0], back);
  assert.deepEqual([b2.x + b2.w / 2, b2.y + b2.h / 2], [50, 50]);
  assert.equal(back.layers[0].rotate, 0);
});

// ── Text & shadow ──────────────────────────────────────────────────────────────
import { SHADOW_PRESETS, makeLayer, rgbaOf, textLinesLayers } from "./layers.js";

test("a text layer's shadow has its own opacity, defaulting to the colour as picked and held to 0–100", () => {
  const base = { kind: "text", text: "Hi" };
  assert.equal(makeLayer(base).shadowAlpha, 100);
  assert.equal(makeLayer({ ...base, shadowAlpha: 150 }).shadowAlpha, 100);
  assert.equal(makeLayer({ ...base, shadowAlpha: -5 }).shadowAlpha, 0);
  assert.equal(makeLayer({ ...base, shadowAlpha: 40 }).shadowAlpha, 40);
});

test("a shadow preset sets the shape of the shadow and never its colour", () => {
  for (const [name, p] of Object.entries(SHADOW_PRESETS)) {
    assert.ok(!("shadow" in p), `${name} must not set the shadow colour`);
    assert.ok(p.shadowAlpha >= 0 && p.shadowAlpha <= 100);
  }
  assert.equal(SHADOW_PRESETS.None.shadowBlur + Math.abs(SHADOW_PRESETS.None.shadowX) + Math.abs(SHADOW_PRESETS.None.shadowY), 0);
});

test("rgbaOf turns a picked colour and a strength into a CSS colour, and junk becomes black", () => {
  assert.equal(rgbaOf("#ff0000", 50), "rgba(255, 0, 0, 0.5)");
  assert.equal(rgbaOf("#abc", 100), "rgba(170, 187, 204, 1)");
  assert.equal(rgbaOf("not a colour", 100), "rgba(0, 0, 0, 1)");
  assert.equal(rgbaOf("#ffffff", 250), "rgba(255, 255, 255, 1)", "strength is clamped to 100");
});

test("handed-over lines become centred text layers in the lower part of the picture, shadowed to read", () => {
  const doc = { w: 1000, h: 1500 };
  const specs = textLinesLayers(["Ruby: Let's go.", "", "  Kai: Wait!  "], doc);
  assert.equal(specs.length, 2, "empty lines are skipped");
  for (const s of specs) {
    assert.equal(s.kind, "text");
    assert.equal(s.align, "center");
    assert.equal(s.x, 500);
    assert.ok(s.y >= doc.h * 0.5, "lines sit in the lower half");
    assert.ok(s.size >= 20 && s.size <= 160);
    assert.equal(s.shadowBlur, SHADOW_PRESETS.Soft.shadowBlur, "the default shadow is the soft preset");
  }
  assert.equal(specs[0].text, "Ruby: Let's go.");
});

test("a newline inside a line splits it, and no more than twelve lines are made", () => {
  const many = Array.from({ length: 30 }, (_, i) => `line ${i}`);
  assert.equal(textLinesLayers(many, { w: 1080, h: 1080 }).length, 12);
  assert.equal(textLinesLayers(["one\ntwo"], { w: 1080, h: 1080 }).length, 2);
  assert.deepEqual(textLinesLayers([], { w: 1080, h: 1080 }), []);
});

test("the nine anchors pin the picture where Photoshop's grid does", () => {
  const base = addLayer(newDoc(100, 100, null), { kind: "text", id: "t", x: 10, y: 20 });
  const at = (a) => { const d = resizeCanvas(base, 200, 300, a); return [d.layers[0].x, d.layers[0].y]; };
  assert.deepEqual(at("tl"), [10, 20]);          // pinned top-left: new room opens right and below
  assert.deepEqual(at("c"), [60, 120]);
  assert.deepEqual(at("br"), [110, 220]);        // pinned bottom-right: new room opens left and above
  assert.deepEqual(at("t"), [60, 20]);
  assert.deepEqual(at("l"), [10, 120]);
  assert.equal(ANCHORS.length, 9);
});
test("the old anchor names still work, and an unknown one centres", () => {
  const base = addLayer(newDoc(100, 100, null), { kind: "text", id: "t", x: 10 });
  assert.equal(resizeCanvas(base, 200, 100, "topleft").layers[0].x, 10);
  assert.equal(resizeCanvas(base, 200, 100, "center").layers[0].x, 60);
  assert.equal(resizeCanvas(base, 200, 100, "nonsense").layers[0].x, 60);
});
test("shrinking from an anchor cuts from the far side, and a background fill follows the canvas", () => {
  const d = resizeCanvas(addLayer(newDoc(100, 100, "#fff"), { kind: "text", id: "t", x: 40, y: 40 }), 50, 50, "br");
  assert.deepEqual([d.w, d.h], [50, 50]);
  assert.deepEqual([d.layers[0].x, d.layers[0].y], [-10, -10]);   // text moved with the kept bottom-right corner
  assert.equal(d.layers[1].kind, "fill");
});
test("a canvas is never made bigger than the engine's bound or smaller than a pixel", () => {
  const d = resizeCanvas(newDoc(100, 100), 99999, 0, "c");
  assert.deepEqual([d.w, d.h], [4096, 1]);
});
test("snap to grid pulls the nearest edge onto a line, only within the threshold", () => {
  const s = snapToGrid({ x: 61, y: 10, w: 40, h: 30 }, 32, 4);
  assert.equal(s.dx, 3);                       // left edge 61 → 64
  assert.deepEqual(s.guides.v, [64]);
  assert.equal(s.dy, 0);                       // nothing within 4px vertically, so no nudge and no guide
  assert.deepEqual(s.guides.h, []);
  const r = snapToGrid({ x: 50, y: 50, w: 10, h: 10 }, 32, 4);
  assert.deepEqual([r.dx, r.dy], [4, 4]);      // the RIGHT and BOTTOM edges (60) reach the 64 line
  assert.equal(snapToGrid({ x: 1, y: 1, w: 2, h: 2 }, 0, 4).dx, 0);   // a junk step is 1px, not a crash
});

test("skew and perspective are kept only when set, only where they make sense, and clamped", () => {
  const plain = makeLayer({ kind: "image", w: 10, h: 10 });
  assert.ok(!("skewX" in plain) && !("perspH" in plain), "a plain layer carries no new keys");
  const img = makeLayer({ kind: "image", w: 10, h: 10, skewX: 99, skewY: -12.34, perspH: 500, perspV: -30 });
  assert.deepEqual([img.skewX, img.skewY, img.perspH, img.perspV], [60, -12.3, 80, -30]);
  const text = makeLayer({ kind: "text", skewX: 20, perspH: 40 });
  assert.equal(text.skewX, 20);
  assert.ok(!("perspH" in text), "perspective belongs to a picture, whose box is exact");
  assert.ok(!("skewX" in makeLayer({ kind: "image", w: 1, h: 1, skewX: "junk" })));
});
test("setting skew back to zero takes the key away through updateLayer, and the rest of the layer is untouched", () => {
  let d = newDoc(100, 100, null);
  d = addLayer(d, { id: "a", kind: "image", w: 40, h: 30, x: 5, y: 6, rotate: 10 });
  d = updateLayer(d, "a", { skewX: 25, perspV: 40 });
  assert.equal(d.layers[0].skewX, 25);
  d = updateLayer(d, "a", { skewX: 0, skewY: 0, perspH: 0, perspV: 0 });
  const l = d.layers[0];
  assert.ok(!("skewX" in l) && !("perspV" in l));
  assert.deepEqual([l.x, l.y, l.rotate], [5, 6, 10]);
});
test("a project file keeps them and a hand-edited one cannot smuggle junk", () => {
  let d = addLayer(newDoc(50, 50, null), { id: "a", kind: "image", w: 10, h: 10, skewY: 15, perspH: 20, src: "data:image/png;base64,AAAA" });
  const back = fromProject(JSON.stringify({ imagez: 1, w: 50, h: 50, layers: [{ ...d.layers[0], skewY: 9000, perspH: "x" }], groups: {} }));
  assert.equal(back.layers[0].skewY, 60);
  assert.ok(!("perspH" in back.layers[0]));
});
