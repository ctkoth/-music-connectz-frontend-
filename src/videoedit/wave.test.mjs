import test from "node:test";
import assert from "node:assert/strict";
import { BANDS, bandEdges, bandsAt, cleanWave, readAll, soundsFor } from "./wave.js";
import { CROP_MAX, activeAt, addClips, cleanClip, cleanCrop, cleanProject, newProject, splitClip, trimClip } from "./project.js";
import { filesOf, pack, unpack, unused } from "./store.js";

const RATE = 32000, tone = (hz, secs, gain = 0.5) => Float32Array.from({ length: RATE * secs }, (_, i) => gain * Math.sin((2 * Math.PI * hz * i) / RATE));
const bandOf = (hz) => bandEdges(RATE).findIndex(([a, z]) => hz >= (a * RATE) / 2048 && hz < (z * RATE) / 2048);

test("a tone lights its own band and leaves the far ones dark, and silence moves nothing", () => {
  for (const hz of [80, 440, 3000, 9000]) {
    const s = readAll(tone(hz, 1), RATE), row = [...s.table.slice(15 * BANDS, 16 * BANDS)], b = bandOf(hz);
    assert.ok(row[b] > 240, `${hz}: ${row[b]}`); assert.ok(row.every((v, k) => Math.abs(k - b) < 12 || v < 20), `${hz} spills`);
  }
  assert.ok(readAll(new Float32Array(RATE), RATE).table.every((v) => v === 0));
});
test("it jumps up with a hit and comes down gently after it", () => {
  const x = new Float32Array(RATE * 2); x.set(tone(200, 0.1), RATE); const s = readAll(x, RATE), b = bandOf(200), at = (f) => s.table[f * BANDS + b];
  assert.ok(at(26) < 5); assert.ok(at(31) > 200); assert.ok(at(36) > 20 && at(36) < at(33)); assert.ok(at(50) < 5);
});
test("a visualizer hears what is audible at that moment, or only the clip it is told to", () => {
  const sounds = new Map([["a", { sound: readAll(tone(440, 2), RATE) }], ["b", { sound: readAll(tone(80, 2), RATE) }]]), a = { clip: { id: "1", src: "a" }, media: 1, gain: 1 }, b = { clip: { id: "2", src: "b" }, media: 1, gain: 0.5 };
  const mix = bandsAt("mix", [a, b], sounds), one = bandsAt("2", [a, b], sounds); assert.ok(mix[bandOf(440)] > 0.9 && mix[bandOf(80)] > 0.4 && mix[bandOf(80)] < 0.55); assert.ok(one[bandOf(440)] < 0.1);
  assert.ok(bandsAt("mix", [], sounds).every((v) => v === 0)); assert.ok(bandsAt("mix", [{ clip: { id: "3", src: "not read yet" }, media: 0, gain: 1 }], sounds).every((v) => v === 0));
});
test("a visualizer is a clip like any other: as long as a song, cut and drawn over what is under it", () => {
  let p = addClips(newProject(), [{ id: "w", kind: "wave", seconds: 200, wave: { look: "ring", color2: "nonsense" } }, { id: "s", kind: "audio", src: "song", duration: 200 }]);
  const w = p.clips[0]; assert.equal(w.seconds, 200); assert.equal(w.track, "v1"); assert.deepEqual(w.wave, { look: "ring", source: "mix", color2: "#a855f7" });
  assert.equal(activeAt(p, 5).video[0].clip.id, "w"); assert.deepEqual(soundsFor(p), ["song"]); assert.deepEqual(soundsFor({ clips: p.clips.slice(1) }), []);
  p = trimClip(p, "w", "end", 150); assert.equal(p.clips[0].seconds, 150); assert.deepEqual(splitClip(p, "w", 50).clips.filter((c) => c.kind === "wave").map((c) => c.seconds), [50, 100]);
  assert.equal(cleanClip({ kind: "image", seconds: 200 }).seconds, 60); assert.equal(cleanWave(null).look, "bars");
});
test("a crop always leaves some picture, and a clip without one carries nothing", () => {
  assert.equal(cleanCrop({ l: 0, r: "" }), null); assert.deepEqual(cleanCrop({ l: 80, r: 80, t: -5, b: 10 }), { l: 80, r: CROP_MAX - 80, t: 0, b: 10 });
  assert.ok(!("crop" in cleanClip({ kind: "video" }))); assert.ok(!("crop" in cleanClip({ kind: "audio", crop: { l: 10 } }))); assert.deepEqual(cleanClip({ kind: "image", crop: { l: 10 } }).crop, { l: 10, r: 0, t: 0, b: 0 });
});
test("a project goes to the device and back with nothing changed, its files by name", () => {
  const p = addClips(newProject(), [{ id: "a", kind: "video", src: "blob:1", name: "one", duration: 5, crop: { l: 5 }, keys: [] }, { id: "t", kind: "text", text: "Hi" }]), row = JSON.parse(JSON.stringify(pack(p, (s) => ({ "blob:1": "f1" })[s])));
  assert.ok(!JSON.stringify(row).includes("blob:")); assert.deepEqual(filesOf(row), ["f1"]);
  const back = unpack(row, () => "blob:1"); assert.deepEqual(back.lost, []); assert.deepEqual(cleanProject(back.project).clips, p.clips);
});
test("a file that is gone is said, its clip stays, and it is found again if it comes back", () => {
  const p = addClips(newProject(), [{ id: "a", kind: "video", src: "blob:1", name: "one", duration: 5 }]), row = pack(p, () => "f1"), gone = unpack(row, () => ""), open = cleanProject(gone.project);
  assert.deepEqual(gone.lost, ["one"]); assert.equal(open.clips[0].lost, "f1"); assert.equal(open.clips[0].src, ""); const again = pack(open, () => ""); assert.deepEqual(filesOf(again), ["f1"]); assert.equal(unpack(again, () => "blob:9").project.clips[0].src, "blob:9");
});
test("only files nothing uses are cleared, and never one just put away", () => {
  const now = 1e12, old = now - 2 * 86400000; assert.deepEqual(unused([{ id: "a", at: old }, { id: "b", at: old }, { id: "c", at: now - 1000 }], [{ project: { clips: [{ file: "a" }] } }], now), ["b"]);
});
test("junk from storage opens as an empty video rather than a broken one", () => {
  assert.equal(cleanProject(null).clips.length, 0); assert.equal(cleanProject({ aspect: "7:3", tracks: "x", clips: [{ kind: "video", track: "nowhere" }] }).aspect, "16:9");
});
