import test from "node:test";
import assert from "node:assert/strict";
import { addArtist, artistsField, firstPart, strengthWeighted, whatIfPart } from "./songReport.js";

const SERVER = [[[5, 2], 4.4], [[7, 8, 3, 2, 2, 1], 5.9], [[9, 5, 1, 4], 6.9], [[9, 6, 5, 3, 2], 6.9], [[4, 1, 5], 4.4], [[4, 3, 5], 4.6], [[6, 2, 10], 8.3], [[7, 9, 4], 8.1], [[4, 8], 7.2], [[2, 9, 5], 7.4], [[5], 5.0], [[5, 9, 4, 7, 7], 7.7], [[5, 7, 8, 3, 4], 6.8], [[5, 1, 2], 3.9], [[8], 8.0], [[5, 9, 9, 8, 6, 3], 8.3], [[4, 2, 7, 4, 8, 5], 6.6], [[6, 7], 6.8], [[10, 6, 9, 4, 6, 2], 8.3], [[4], 4.0], [[10, 10, 4], 9.6], [[6], 6.0], [[5, 8], 7.4], [[1], 1.0], [[2, 5, 6], 5.4], [[6], 6.0], [[6, 3, 7], 6.4], [[2, 5, 10, 4, 8], 8.0], [[3, 5, 7], 6.1], [[3, 6, 10, 1, 6], 7.5], [[8], 8.0], [[6, 6], 6.0], [[10, 2, 8], 8.9], [[7, 4], 6.4], [[1], 1.0], [[1], 1.0], [[3, 10, 3, 10, 1, 9], 8.7], [[10, 4, 6, 1], 7.7], [[9], 9.0], [[7, 4, 8], 7.4]];

test("the overall is the server's own number", () => {
  // Made by vocalcoach.strength_weighted_exact.
  for (const [vals, want] of SERVER) assert.equal(strengthWeighted(Object.fromEntries(vals.map((v, i) => [i, v]))), want, String(vals));
  assert.equal(strengthWeighted({}), null);
  assert.equal(strengthWeighted({ a: null }), null);
});

const PART = { id: "p1", exact: 8.4, dims: [{ key: "flow", value: 9 }, { key: "timing", value: 8 }, { key: "breath", value: 6 }] };

test("nothing moved shows the coach's number, a move shows the new one", () => {
  assert.deepEqual([whatIfPart(PART).exact, whatIfPart(PART).gain, whatIfPart(PART).changed.length], [8.4, 0, 0]);
  const w = whatIfPart(PART, { breath: 9 });
  assert.equal(w.exact, strengthWeighted({ a: 9, b: 8, c: 9 }));
  assert.deepEqual(w.changed.map((d) => [d.key, d.now, d.value]), [["breath", 6, 9]]);
  assert.equal(whatIfPart(PART, { breath: 6 }).changed.length, 0);
});

test("the report opens on the strongest part", () => {
  assert.equal(firstPart([{ id: "a", exact: 6 }, { id: "b", exact: 8 }, { id: "c", exact: 8 }]), "b");
  assert.equal(firstPart([]), null);
});

test("the line-up list only takes a name and a real coach", () => {
  const offer = { apps: [{ key: "rapz" }], max_artists: 2, name_max: 5 };
  const one = addArtist([], { name: "  K-Oth  the ", app_key: "rapz", where: "Verse 1" }, offer);
  assert.deepEqual(one, [{ name: "K-Oth", app_key: "rapz", where: ["Verse 1"] }]);
  assert.equal(addArtist(one, { name: " ", app_key: "rapz" }, offer), one);
  assert.equal(addArtist(one, { name: "x", app_key: "songz" }, offer), one);
  const two = addArtist(one, { name: "x", app_key: "rapz" }, offer);
  assert.equal(addArtist(two, { name: "y", app_key: "rapz" }, offer), two);
  assert.equal(artistsField([]), "");
  assert.deepEqual(JSON.parse(artistsField(one)), one);
});
