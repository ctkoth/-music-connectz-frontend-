// VideoZ's green screen: what goes, what stays, and that the setting survives every edit.
import test from "node:test";
import assert from "node:assert/strict";
import { CHROMA, DEFAULT_CHROMA, chromaProblem, cleanChroma, edgeColor, keyPixels, patchColor, rgbOf } from "./chroma.js";
import { addClips, cleanClip, detachAudio, duplicateClip, freezeFrame, newProject, somethingBehind, splitClip, trackAbove, updateClip } from "./project.js";

const px = (...cols) => new Uint8ClampedArray(cols.flatMap((c) => [...c, 255]));
const alpha = (rgb, ch = DEFAULT_CHROMA) => keyPixels(px(rgb), ch)[3];

test("the screen goes, lit or in shadow, and people, greys and clothes stay", () => {
  for (const g of [[0, 177, 64], [20, 190, 80], [0, 130, 47], [60, 210, 110]]) assert.equal(alpha(g), 0, `screen ${g}`);
  for (const p of [[224, 172, 140], [92, 60, 40], [255, 255, 255], [128, 128, 128], [0, 0, 0], [200, 30, 30], [30, 60, 200], [240, 220, 60]]) {
    assert.equal(alpha(p), 255, `kept ${p}`);
  }
});

test("a blue screen is the same rule with another colour", () => {
  const blue = { ...DEFAULT_CHROMA, color: "#0047bb" };
  assert.equal(alpha([10, 80, 190], blue), 0);
  assert.equal(alpha([0, 177, 64], blue), 255);
  assert.equal(alpha([224, 172, 140], blue), 255);
});

test("the edge fades in order, and Soft edge 0 is a hard cut", () => {
  const mix = (k) => [0 + 200 * k, 177 - 27 * k, 64 + 56 * k];
  const soft = [0, 0.2, 0.3, 0.35, 0.4, 0.6, 1].map((k) => alpha(mix(k), { ...DEFAULT_CHROMA, soft: 40, reach: 30 }));
  soft.reduce((a, b) => { assert.ok(b >= a, soft.join()); return b; });
  assert.ok(soft.some((a) => a > 0 && a < 255), soft.join());
  for (let k = 0; k <= 1; k += 0.02) assert.ok([0, 255].includes(alpha(mix(k), { ...DEFAULT_CHROMA, soft: 0 })));
});

test("a pixel already transparent never becomes more solid", () => {
  const d = new Uint8ClampedArray([224, 172, 140, 40]);
  assert.equal(keyPixels(d, DEFAULT_CHROMA)[3], 40);
});

test("the glow is cleaned off skin, and yellow and cyan keep their colour", () => {
  const skin = keyPixels(px([180, 200, 130]), { ...DEFAULT_CHROMA, spill: 100 });
  assert.deepEqual([...skin.slice(0, 3)], [180, 180, 130]);
  assert.deepEqual([...keyPixels(px([240, 230, 40]), DEFAULT_CHROMA).slice(0, 3)], [240, 230, 40]);
  assert.deepEqual([...keyPixels(px([180, 200, 130]), { ...DEFAULT_CHROMA, spill: 0 }).slice(0, 3)], [180, 200, 130]);
});

test("a grey pick takes out nothing and says why", () => {
  for (const color of ["#000000", "#ffffff", "#808080"]) {
    assert.match(chromaProblem({ ...DEFAULT_CHROMA, color }), /nearly grey/);
    assert.equal(alpha([128, 128, 128], { ...DEFAULT_CHROMA, color }), 255);
  }
  assert.equal(chromaProblem(DEFAULT_CHROMA), null);
  assert.equal(chromaProblem(null), null);
});

test("junk is a default or a limit, never kept", () => {
  assert.equal(cleanChroma(null), null);
  assert.equal(cleanChroma("green"), null);
  assert.deepEqual(cleanChroma({ color: "red;x", reach: "no", soft: 999, spill: -5 }), { color: "#00b140", reach: CHROMA.reach.default, soft: 40, spill: 0 });
});

test("the colour is read off the edges around a person, and an ordinary picture has none", () => {
  const w = 60, h = 40, green = new Uint8ClampedArray(w * h * 4), room = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, person = x > 20 && x < 40 && y > 8;
    green.set(person ? [224, 172, 140, 255] : [12, 170 + (x % 5), 70, 255], i);
    room.set([120 + (x % 9), 118, 116, 255], i);
  }
  const [r, g, b] = rgbOf(edgeColor(green, w, h));
  assert.ok(r < 30 && g > 160 && b < 90);
  assert.equal(edgeColor(room, w, h), null);
  assert.equal(patchColor(green, w, h, 30, 25), "#e0ac8c");
  assert.ok(patchColor(green, w, h, 0, 0));          // a corner tap still reads
});

const base = () => addClips(newProject(), [{ kind: "video", name: "me", src: "blob:me", duration: 10, chroma: { color: "#0047bb", reach: 30 } }]);

test("a clip without it carries no key, and turning it off takes the key away", () => {
  assert.ok(!("chroma" in cleanClip({ kind: "video", duration: 4 })));
  assert.ok(!("chroma" in cleanClip({ kind: "audio", duration: 4, chroma: DEFAULT_CHROMA })));
  assert.ok(!("chroma" in cleanClip({ kind: "text", chroma: DEFAULT_CHROMA })));
  const p = base();
  assert.ok(!("chroma" in updateClip(p, p.clips[0].id, { chroma: null }).clips[0]));
});

test("splitting, copying and freezing keep the green screen; the split-off sound has none", () => {
  const p = base(), id = p.clips[0].id;
  assert.deepEqual(splitClip(p, id, 4).clips.map((c) => c.chroma?.color), ["#0047bb", "#0047bb"]);
  assert.equal(duplicateClip(p, id).clips[1].chroma.reach, 30);
  const f = freezeFrame(p, id, 4, { src: "blob:still", width: 10, height: 10 }, 2);
  assert.ok(f.clips.every((c) => c.chroma?.color === "#0047bb"), "the frozen still is keyed too");
  assert.ok(!("chroma" in detachAudio(p, id).clips.find((c) => c.kind === "audio")));
});

test("somethingBehind sees a lower track at the same time, and nothing else", () => {
  let p = newProject();
  p = addClips(p, [{ kind: "video", name: "me", src: "a", duration: 4 }], { track: "v1", at: 0 });
  const id = p.clips[0].id;
  assert.equal(somethingBehind(p, id), false);
  assert.equal(somethingBehind(addClips(p, [{ kind: "image", src: "b", seconds: 2 }], { track: "v2", at: 6 }), id), false);
  const q = addClips(p, [{ kind: "image", src: "b", seconds: 2 }], { track: "v2", at: 1 });
  assert.equal(somethingBehind(q, id), true);
  assert.equal(somethingBehind(q, q.clips[1].id), false, "the clip on top is not behind");
});

test("trackAbove is the next video track up, and none above the top one", () => {
  const p = base();                                   // lands on the bottom video track
  const id = p.clips[0].id;
  assert.equal(trackAbove(p, id), "v1");
  assert.equal(trackAbove(updateClip(p, id, { track: "v1" }), id), null);
  assert.equal(trackAbove(p, "gone"), null);
});
