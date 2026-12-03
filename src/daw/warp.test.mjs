import { test } from "node:test";
import assert from "node:assert/strict";
import { addMarker, cleanMarkers, isIdentity, moveMarker, playTime, quantizeMarkers, recordingTime, renderWarp, warpSegments } from "./warp.js";
import { findTransients } from "./transients.js";

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test("markers stay in order, inside the clip, and inside half-to-double", () => {
  const m = cleanMarkers([{ src: 2, at: 2.5 }, { src: 1, at: 1 }, { src: 3, at: 2.55 }, { src: 9.99, at: 9 }, { src: 5, at: 9 }], 10);
  assert.deepEqual(m, [{ src: 1, at: 1 }, { src: 2, at: 2.5 }]);          // 3→2.55 squeezes 1 s into 0.05; 5→9 leaves 5 s in 1
  const segs = warpSegments(m, 10);
  assert.deepEqual(segs.map((g) => [g.a0, g.a1]), [[0, 1], [1, 2.5], [2.5, 10]]);
  near(segs[1].ratio, 1.5);
});

test("play time and recording time are inverses, and the ends are pinned", () => {
  const m = [{ src: 2, at: 3 }, { src: 6, at: 6 }];
  near(playTime(m, 10, 1), 1.5); near(playTime(m, 10, 4), 4.5); near(playTime(m, 10, 10), 10);
  for (const t of [0.3, 2.9, 5.5, 8]) near(recordingTime(m, 10, playTime(m, 10, t)), t, 1e-9);
  assert.ok(isIdentity([{ src: 3, at: 3 }]));
});

test("a dragged marker stops where a neighbour's stretch would pass double or half", () => {
  const m = [{ src: 2, at: 2 }, { src: 4, at: 4 }];
  assert.equal(moveMarker(m, 10, 0, 9)[0].at, 3);         // 2→3 squeezes the 2 s after it into 1 s (half): no further
  assert.equal(moveMarker(m, 10, 0, 0)[0].at, 1);         // and the 2 s before it into 1 s
  near(moveMarker(m, 10, 1, 4.3)[1].at, 4.3);
  const a = addMarker(m, 10, 7);
  assert.equal(a.length, 3); near(a[2].src, 7);
});

test("elastic quantize pulls each hit toward the grid by the strength, and leaves hits already on it", () => {
  const grid = (t) => Math.round(t * 2) / 2;              // a line every half second
  const { markers, moved } = quantizeMarkers([1.04, 1.5, 2.43], 4, grid, { strength: 1 });
  assert.equal(moved, 2);
  assert.deepEqual(markers.map((m) => Math.round(m.at * 1000) / 1000), [1, 1.5, 2.5]);
  const half = quantizeMarkers([1.1], 4, grid, { strength: 0.5 });
  near(half.markers[0].at, 1.05);
});

test("a rendered warp is exactly as long as the clip and puts each hit where its marker says", () => {
  const rate = 8000, len = 4;
  const x = new Float32Array(rate * 6);
  const hitsAt = [1.0, 2.0, 3.0];                          // clicks at whole seconds, recorded 1 s into the source
  for (const h of hitsAt) for (let i = 0; i < 200; i++) x[Math.round((h + 1) * rate) + i] = (1 - i / 200) * (i % 2 ? 1 : -1);
  const markers = [{ src: 1, at: 1.2 }, { src: 2, at: 2 }, { src: 3, at: 2.8 }];
  const [y] = renderWarp([x], rate, 1, len, markers);
  assert.equal(y.length, len * rate);
  // the first sample of each click, read straight off the result (the hit detector is coarser than this needs)
  const onsets = [];
  for (let i = 0; i < y.length; i++) if (Math.abs(y[i]) > 0.05 && (!onsets.length || i / rate - onsets.at(-1) > 0.3)) onsets.push(i / rate);
  assert.equal(onsets.length, 3);
  [1.2, 2, 2.8].forEach((t, i) => assert.ok(Math.abs(onsets[i] - t) < 0.002, `hit ${i}: ${onsets[i]} vs ${t}`));
  assert.ok(findTransients([y], rate, { sensitivity: 0.5 }).length === 3);
  const [same] = renderWarp([x], rate, 1, len, []);
  assert.deepEqual(Array.from(same.subarray(0, 50)), Array.from(x.subarray(rate, rate + 50)));
});

test("a pin moved right up to a limit is kept, so every hit of a beat gets one", () => {
  const hits = [0.023, 0.522, 1.022, 1.521, 2.02, 2.519, 3.019, 3.529];       // a real click track, 20-30 ms late
  const { markers, moved } = quantizeMarkers(hits, 4, (t) => Math.round(t * 2) / 2);
  assert.equal(markers.length, 8);
  assert.equal(moved, 8);
  assert.equal(markers[0].at, 0.02);                       // the first one can only reach 20 ms from the clip's start
  assert.deepEqual(cleanMarkers(markers, 4), markers);     // and the cleaner keeps what the mover made
});
