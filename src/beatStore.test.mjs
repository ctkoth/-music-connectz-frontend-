import test from "node:test";
import assert from "node:assert/strict";
import { browseQuery, canMake, centsFrom, chime, filtersOn, lacks, layTag, listingProblem, optionsBody, priceLine, rowsFrom, tagTimes, trimTag, usd } from "./beatStore.js";

const L = [
  { kind: "free", label: "Free", needs: "preview", paid: false, fixed: true, terms: { streams: 0, shows: false, share: 50 }, max_cents: 50000 },
  { kind: "mp3", label: "MP3 lease", needs: "mp3", paid: true, fixed: false, terms: { streams: 50000, shows: true, share: 50 }, max_cents: 50000 },
  { kind: "wav", label: "WAV lease", needs: "wav", paid: true, fixed: false, terms: { streams: 250000, shows: true, share: 50 }, max_cents: 50000 },
  { kind: "exclusive", label: "Exclusive", needs: "wav", paid: true, fixed: true, terms: { streams: null, shows: true, share: 50 }, max_cents: 1000000 },
];
const rms = (x, a, b) => Math.sqrt(x.slice(a, b).reduce((s, v) => s + v * v, 0) / (b - a));

test("money typed any way", () => {
  for (const [t, c] of [["29.99", 2999], ["$1,000", 100000], [" 5 ", 500], ["19.9", 1990], ["", null], ["abc", null], ["1.999", null], ["-5", null]]) assert.equal(centsFrom(t), c, t);
  assert.equal(usd(123456), "$1,234.56");
});

test("the tag covers the whole beat, and the first one comes early", () => {
  const t = tagTimes(120, 2);
  assert.equal(t[0], 4);
  assert.ok(t.every((x, i) => !i || x - t[i - 1] === 15));
  assert.ok(120 - t.at(-1) <= 15 + 2);
  assert.equal(tagTimes(3, 2).length, 1);        // a loop still gets one
  assert.equal(tagTimes(0.4, 2).length, 1);
});

test("the beat drops under the tag, comes back after it, and never clips", () => {
  const rate = 8000, beat = [new Float32Array(rate * 40), new Float32Array(rate * 40)];
  for (const c of beat) for (let i = 0; i < c.length; i++) c[i] = 0.9 * Math.sin(i * 0.2);
  const quiet = new Float32Array(rate).fill(0).map((_, i) => 0.01 * Math.sin(i * 0.9));
  const out = layTag(beat, rate, quiet);
  assert.notEqual(out[0], beat[0]);
  assert.ok(Math.abs(rms(out[0], 0, rate * 3) - rms(beat[0], 0, rate * 3)) < 1e-6);                  // untouched before it
  assert.ok(Math.abs(rms(out[0], rate * 6, rate * 18) - rms(beat[0], rate * 6, rate * 18)) < 1e-6);  // and after
  const without = layTag(beat, rate, new Float32Array(rate));
  assert.ok(rms(without[0], rate * 4.2, rate * 4.8) < 0.5 * rms(beat[0], rate * 4.2, rate * 4.8));
  assert.ok(rms(out[0], rate * 4.2, rate * 4.8) > 1.2 * rms(without[0], rate * 4.2, rate * 4.8));    // a quiet tag is still heard
  assert.ok(out.every((c) => c.every((v) => Math.abs(v) <= 1)));
});

test("a recorded tag loses its silence, and silence is not a tag", () => {
  const rate = 8000, x = new Float32Array(rate * 4);
  for (let i = rate; i < rate * 2; i++) x[i] = 0.3 * Math.sin(i * 0.4);
  const t = trimTag(x, rate);
  assert.ok(Math.abs(t.length / rate - 1.06) < 0.03, String(t.length / rate));
  assert.equal(trimTag(new Float32Array(rate), rate), null);
  const long = new Float32Array(rate * 20).fill(0.4);
  assert.ok(trimTag(long, rate).length <= rate * 6);
  assert.ok(rms(chime(rate), 0, rate / 4) > 0.05);
});

test("an MP3 is never sold as a WAV", () => {
  assert.deepEqual(canMake(false), ["preview", "mp3"]);
  assert.match(lacks(L[2], canMake(false)), /WAV/);
  assert.equal(lacks(L[2], canMake(true)), "");
});

test("the form says the first thing missing", () => {
  const f = { title: "T", genre: "Trap", bpm: "140" }, have = canMake(true), rows = rowsFrom(null, L);
  assert.match(listingProblem(f, rows, L, []), /Pick the beat/);
  assert.match(listingProblem(f, rows, L, have), /at least one/);
  rows.mp3 = { ...rows.mp3, on: true, price: "" };
  assert.match(listingProblem(f, rows, L, have), /MP3 lease: say a price/);
  rows.mp3.price = "0.5";
  assert.match(listingProblem(f, rows, L, have), /\$1\.00 to \$500/);
  rows.mp3.price = "20";
  assert.equal(listingProblem(f, rows, L, have), "");
  rows.exclusive = { ...rows.exclusive, on: true, price: "15" };
  assert.match(listingProblem(f, rows, L, have), /cost more/);
  assert.match(listingProblem(f, rows, L, canMake(false)), /Exclusive: needs/);
  assert.match(listingProblem({ ...f, bpm: "9" }, rows, L, have), /BPM/);
});

test("what is sent is what was ticked, with fixed licenses sending only the share", () => {
  const rows = rowsFrom({ options: [{ kind: "mp3", price_cents: 2050, offers: true, terms: { streams: null, shows: false, share: null } }] }, L);
  assert.deepEqual([rows.mp3.price, rows.mp3.on, rows.wav.on], ["20.50", true, false]);
  rows.exclusive = { on: true, price: "300", terms: { share: 40, streams: 9 } };
  assert.deepEqual(optionsBody(rows, L), [
    { kind: "mp3", price_cents: 2050, offers: true, terms: { streams: null, shows: false, share: 50 } },
    { kind: "exclusive", price_cents: 30000, offers: false, terms: { share: 40 } }]);
});

test("the browse query and the price line", () => {
  assert.equal(browseQuery({ q: " dark ", genre: "", max: "30", saved: true, bpm_min: 90 }, 40), "?q=dark&bpm_min=90&max_cents=3000&saved=1&offset=40");
  assert.equal(browseQuery({ max: "abc" }), "");
  assert.equal(filtersOn({ q: "x", sort: "cheap" }), false);
  assert.equal(filtersOn({ key: "Am" }), true);
  const o = (...c) => c.map((price_cents) => ({ price_cents }));
  assert.deepEqual([priceLine(o(0)), priceLine(o(2000)), priceLine(o(9000, 2000)), priceLine(o(0, 2000))], ["Free", "$20.00", "From $20.00", "Free, or from $20.00"]);
});
