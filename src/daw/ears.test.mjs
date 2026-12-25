import test from "node:test";
import assert from "node:assert/strict";
import { EAR_HOP, earsOf, lineHits, lineLoudness, loudnessOf, needle } from "./ears.js";

const RATE = 8000;
const buffer = (secs, f) => { const x = Float32Array.from({ length: secs * RATE }, (_, i) => f(i / RATE)); return { numberOfChannels: 1, sampleRate: RATE, length: x.length, duration: secs, getChannelData: () => x }; };
const tone = buffer(2, (t) => 0.5 * Math.sin(2 * Math.PI * 200 * t));
const drum = buffer(2, (t) => { const s = t % 0.5; return s < 0.1 && t > 0.2 ? Math.sin(2 * Math.PI * 180 * s) * Math.exp(-s * 40) : 0; });
const clip = (more) => ({ id: "r1", src: "a", at: 1, in: 0, out: 2, gain: 0, fadeIn: 0, fadeOut: 0, ...more });
const near = (a, b, by = 0.02) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

test("loudness along the timeline is the clips as they are set", () => {
  const own = loudnessOf([tone.getChannelData()], RATE), of = () => own, at = (line, t) => line[Math.round(t / EAR_HOP)] || 0;
  near(own[100], 0.354);
  const line = lineLoudness([clip()], "mix", of);
  assert.equal(at(line, 0.9), 0);
  near(at(line, 2), 0.354);
  near(at(lineLoudness([clip({ gain: -6 })], "mix", of), 2), 0.177);
  near(at(lineLoudness([clip({ fadeIn: 1 })], "mix", of), 1.5), 0.177);
  assert.equal(at(lineLoudness([clip({ mute: true })], "mix", of), 2), 0);
  // A quieter clip on top hides the loud one only where the session says it does.
  const both = [clip(), clip({ id: "r2", at: 1.5, out: 0.5, gain: -20 })];
  near(at(lineLoudness(both, "mix", of), 1.8), 0.354);
  near(at(lineLoudness(both, "top", of), 1.8), 0.035);
});

test("the needle goes up as fast as it is told and falls back as slowly", () => {
  const line = Float32Array.from({ length: 400 }, (_, i) => (i >= 100 && i < 200 ? 0.6 : 0)), n = needle(line, 0.01, 0.2);
  assert.equal(n[99], 0);
  assert.ok(n[110] > 0.95 && n[199] > 0.99);
  assert.ok(n[240] > 0.3 && n[240] < 0.45);
  assert.equal(needle(Float32Array.of(0.003), 0.001, 0.001)[0], 0);                              // −50 dB is under the floor
});

test("hits are where the recording is struck, or where the notes are", () => {
  const found = lineHits([clip({ src: "d" })], "mix", () => [0.5, 1, 1.5]);
  assert.deepEqual(found, [1.5, 2, 2.5]);
  assert.deepEqual(lineHits([clip({ src: "d", in: 0.8, at: 4, out: 1.2 })], "mix", () => [0.5, 1, 1.5]).map((t) => Math.round(t * 10) / 10), [4.2]);
  const notes = clip({ midi: { bpm: 120, notes: [[60, 0, 1, 100], [64, 0, 1, 100], [67, 2, 1, 100]] } });
  assert.deepEqual(lineHits([notes], "mix", () => [9]), [1, 2]);                                  // a chord is one hit
});

test("a session's ears hear its tracks by name, a muted one too, and nothing where there is nothing", () => {
  const buffers = { a: tone, d: drum }, track = (id, src, more) => ({ id, name: id, active: 0, playlists: [{ id: "p" + id, regions: [clip({ src, at: 0 })] }], ...more });
  const on = earsOf({ bpm: 120, meter: 4, overlap: "mix", tracks: [track("pad", "a"), track("kick", "d", { mute: true })] }, (id) => buffers[id])("pad");
  assert.equal(on.beat(1), 2);
  near(on.level("", 1, 0.005, 0.05), 0.93, 0.03);
  assert.equal(on.level("", 30, 0.005, 0.05), 0);
  near(on.since("kick", 0.6), 0.1, 0.07);
  assert.equal(on.since("kick", 0.1), null);
  assert.equal(on.since("gone", 1), null);
  assert.equal(on.level("gone", 1, 0.01, 0.1), 0);
  // A recording that arrives later is heard once it has.
  const late = {}, s = { bpm: 120, meter: 4, overlap: "mix", tracks: [track("x", "a")] };
  assert.equal(earsOf(s, (id) => late[id])("x").level("", 1, 0.005, 0.05), 0);
  late.a = tone;
  assert.ok(earsOf(s, (id) => late[id])("x").level("", 1, 0.005, 0.05) > 0.8);
});
