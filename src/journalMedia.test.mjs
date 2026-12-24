import test from "node:test";
import assert from "node:assert/strict";
import { albumExtras, albumLine, byKind, joinRows, monthsOf, roomFor, sendItems, shift, takeWhatFits } from "./journalMedia.js";

const img = (n) => ({ type: "image", url: `u${n}`, title: `${n}`, lyrics: "" });

test("every attachment lands under its kind, in order, and empties are dropped", () => {
  const g = byKind([img(1), { type: "text", url: "", lyrics: "la" }, img(2), { type: "image", url: "" }, null, { type: "constructor", url: "x" }]);
  assert.deepEqual(g.image.map((i) => i.url), ["u1", "u2"]);
  assert.equal(g.text.length, 1);
  assert.deepEqual(byKind(undefined).audio, []);
});

test("an album shows what the card did not, and the same picture attached twice still shows its second copy", () => {
  assert.deepEqual(albumExtras([img(1), img(2)], { image: "u1" }).map((i) => i.url), ["u2"]);
  assert.deepEqual(albumExtras([img(1)], { image: "u1" }), []);
  assert.equal(albumExtras([img(1), img(1)], { image: "u1" }).length, 1);
  assert.equal(albumExtras(null, null).length, 0);
});

test("room is the plan's number, or what the entry already held when that is more", () => {
  assert.equal(roomFor({ cap: 6, held: 2 }), 4);
  assert.equal(roomFor({ cap: 6, original: 9, held: 8 }), 1);
  assert.equal(roomFor({ cap: 6, original: 9, held: 9 }), 0);
  assert.equal(roomFor({ held: 3 }), null);
});

test("a pick over the room is cut and counted", () => {
  assert.deepEqual(takeWhatFits([1, 2, 3], 2), { fit: [1, 2], left: 1 });
  assert.deepEqual(takeWhatFits([1, 2], null), { fit: [1, 2], left: 0 });
});

test("moving swaps neighbours and an edge changes nothing", () => {
  const l = [1, 2, 3];
  assert.deepEqual(shift(l, 0, 1), [2, 1, 3]);
  assert.equal(shift(l, 0, -1), l);
  assert.equal(shift(l, 2, 1), l);
});

test("an edit sends everything the entry held, words included, unless it was taken off", () => {
  const held = [{ url: "/a.mp3", type: "audio", title: "t", lyrics: "" }, { url: "", type: "text", title: "s", lyrics: "la" }];
  assert.deepEqual(sendItems(held.map((h, i) => ({ ...h, key: i }))), held);
  assert.deepEqual(sendItems(undefined), []);
});

test("nothing local is sent", () => {
  assert.deepEqual(sendItems([{ key: "a", blob: {}, type: "image", url: "u" }]), [{ url: "u", type: "image", title: "", lyrics: "" }]);
});

test("rows group by month in the order they came, and a page never repeats", () => {
  const rows = [{ key: 1, day: "2026-12-02" }, { key: 2, day: "2026-12-01" }, { key: 3, day: "2026-11-30" }];
  assert.deepEqual(monthsOf(rows).map((m) => [m.label, m.rows.length]), [["December 2026", 2], ["November 2026", 1]]);
  assert.deepEqual(joinRows(rows, [rows[2], { key: 4 }]).map((r) => r.key), [1, 2, 3, 4]);
});

test("the album line is only there for an album", () => {
  assert.match(albumLine({ album: true, attachments: 3 }), /All 3/);
  assert.equal(albumLine({ album: false, attachments: 1 }), "");
});
