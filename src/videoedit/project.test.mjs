// VideoZ: the multitrack model, the edits, and the look maths.
import test from "node:test";
import assert from "node:assert/strict";
import {
  activeAt, addClips, addTrack, blockedReason, cleanClip, closeGaps, clipsOn, duplicateClip, endOf,
  lengthOf, moveClip, moveTrack, newProject, orderByTaken, pickRecordType, removeTrack, setTrack, snap,
  splitClip, trackName, trimClip, kindOfFile, MAX_SECONDS, cleanDuck, duckGain, setDuck, DUCK_DB, DUCK_EASE,
} from "./project.js";
import { adjustPixels, cssFilter, fitRect, lookOf, placeRect, warmthTint, zoomAt } from "./look.js";

const vid = (name, duration, extra = {}) => ({ kind: "video", name, src: `blob:${name}`, duration, ...extra });
const pic = (name, extra = {}) => ({ kind: "image", name, src: `blob:${name}`, ...extra });
const close = (a, b, e = 1e-6) => Math.abs(a - b) < e;

test("clips added together land end to end, in order, on the bottom video track", () => {
  const p = addClips(newProject(), [vid("a", 4), pic("b", { seconds: 2 }), vid("c", 3)]);
  const bottom = p.tracks.filter((t) => t.kind === "video").at(-1).id;
  const on = clipsOn(p, bottom);
  assert.deepEqual(on.map((c) => c.name), ["a", "b", "c"]);
  assert.deepEqual(on.map((c) => c.at), [0, 4, 6]);
  assert.equal(lengthOf(p), 9);
});

test("a title goes on the TOP video track, audio on an audio track", () => {
  const p = addClips(addClips(newProject(), [{ kind: "text", text: "Hi" }]), [{ kind: "audio", name: "beat", src: "x", duration: 10 }]);
  const v = p.tracks.filter((t) => t.kind === "video");
  assert.equal(p.clips[0].track, v[0].id);
  assert.equal(p.tracks.find((t) => t.id === p.clips[1].track).kind, "audio");
});

test("an upper track plays OVER a lower one: layers come bottom first", () => {
  let p = addClips(newProject(), [vid("main", 10)]);
  const top = p.tracks[0].id;
  p = addClips(p, [pic("pip", { seconds: 5, scale: 30 })], { track: top, at: 2 });
  const { video } = activeAt(p, 3);
  assert.deepEqual(video.map((L) => L.clip.name), ["main", "pip"]);
  assert.deepEqual(activeAt(p, 8).video.map((L) => L.clip.name), ["main"]);
});

test("overlapping clips on one track crossfade: the incoming rises, the outgoing stays solid", () => {
  let p = addClips(newProject(), [vid("a", 4), vid("b", 4)]);
  const b = p.clips.find((c) => c.name === "b");
  p = moveClip(p, b.id, 3);                   // 1s overlap
  const mid = activeAt(p, 3.5).video;
  assert.equal(mid.find((L) => L.clip.name === "a").alpha, 1);
  assert.ok(close(mid.find((L) => L.clip.name === "b").alpha, 0.5));
  // The sound crossfades both ways.
  const au = activeAt(p, 3.5).audio;
  assert.ok(close(au.find((x) => x.clip.name === "a").gain, 0.5));
  assert.ok(close(au.find((x) => x.clip.name === "b").gain, 0.5));
});

test("a clip's speed changes how long it holds the screen and where in the file it is", () => {
  const p = addClips(newProject(), [vid("a", 10, { speed: 2 })]);
  assert.equal(lengthOf(p), 5);
  assert.ok(close(activeAt(p, 1).video[0].media, 2));
});

test("mute hides a track, solo plays only the soloed track of its kind", () => {
  let p = addClips(newProject(), [vid("main", 5)]);
  p = addClips(p, [pic("over", { seconds: 5 })], { track: p.tracks[0].id, at: 0 });
  assert.equal(activeAt(setTrack(p, p.tracks[0].id, { mute: true }), 1).video.length, 1);
  assert.deepEqual(activeAt(setTrack(p, p.tracks[0].id, { solo: true }), 1).video.map((L) => L.clip.name), ["over"]);
});

test("a whole-video fade from and to black", () => {
  const p = { ...addClips(newProject(), [vid("a", 10)]), fadeIn: 2, fadeOut: 2 };
  assert.ok(close(activeAt(p, 1).master, 0.5));
  assert.ok(close(activeAt(p, 9).master, 0.5));
  assert.equal(activeAt(p, 5).master, 1);
});

test("split cuts a clip in two at the playhead, each holding its half of the file", () => {
  let p = addClips(newProject(), [vid("a", 10, { in: 1, out: 9 })]);
  p = splitClip(p, p.clips[0].id, 3);
  const [a, b] = [...p.clips].sort((x, y) => x.at - y.at);
  assert.equal(p.clips.length, 2);
  assert.ok(close(a.out, 4) && close(b.in, 4) && close(b.at, 3) && close(endOf(b), 8));
  assert.equal(splitClip(p, a.id, 99), p);   // outside the clip: nothing
});

test("trimming can never stretch a video past what the file holds; a photo is as long as you make it", () => {
  let p = addClips(newProject(), [vid("a", 5)]);
  const id = p.clips[0].id;
  p = trimClip(p, id, "end", 20);
  assert.equal(endOf(p.clips[0]), 5);
  p = trimClip(p, id, "start", 2);
  assert.ok(close(p.clips[0].in, 2) && close(p.clips[0].at, 2));
  p = trimClip(p, id, "start", 0);           // give the start back
  assert.equal(p.clips[0].in, 0);
  let q = addClips(newProject(), [pic("p", { seconds: 3 })]);
  q = trimClip(q, q.clips[0].id, "end", 8);
  assert.equal(q.clips[0].seconds, 8);
});

test("close gaps and order-by-taken lay a track end to end from 0:00", () => {
  let p = addClips(newProject(), [pic("late", { taken: 300 }), pic("early", { taken: 100 }), pic("mid", { taken: 200 })]);
  const track = p.clips[0].track;
  p = moveClip(p, p.clips[1].id, 20);
  p = closeGaps(p, track);
  assert.equal(lengthOf(p), 9);
  p = orderByTaken(p, track);
  assert.deepEqual(clipsOn(p, track).map((c) => c.name), ["early", "mid", "late"]);
});

test("a clip only moves to a track of its own kind", () => {
  const p = addClips(newProject(), [vid("a", 3)]);
  const audio = p.tracks.find((t) => t.kind === "audio").id;
  assert.equal(moveClip(p, p.clips[0].id, 1, audio).clips[0].track, p.clips[0].track);
});

test("tracks: new video goes on top, names follow position, the last video track stays", () => {
  let p = addTrack(newProject(), "video");
  assert.equal(trackName(p, p.tracks[0].id), "Video 1");
  p = moveTrack(p, p.tracks[0].id, 1);
  assert.equal(p.tracks[0].kind, "video");
  let q = newProject();
  q = removeTrack(q, "v1");
  assert.equal(removeTrack(q, "v2"), q);
});

test("duplicate places the copy straight after the clip", () => {
  const p = duplicateClip(addClips(newProject(), [vid("a", 3)]), undefined);
  const q = addClips(newProject(), [vid("a", 3)]);
  const d = duplicateClip(q, q.clips[0].id);
  assert.equal(p.clips.length, 1);
  assert.equal(d.clips[1].at, 3);
});

test("snap finds the nearest edge within the tolerance, and nothing outside it", () => {
  const p = addClips(newProject(), [vid("a", 3)]);
  assert.equal(snap(p, 3.1), 3);
  assert.equal(snap(p, 3.5), 3.5);
  assert.equal(snap(p, 7.05, { playhead: 7 }), 7);
});

test("export says why it cannot run, before it is pressed", () => {
  assert.match(blockedReason(newProject()), /at least one/);
  assert.match(blockedReason(addClips(newProject(), [vid("a", 0)])), /loading/);
  assert.equal(blockedReason(addClips(newProject(), [vid("a", 3)])), "");
  const long = addClips(newProject(), [vid("a", MAX_SECONDS + 5)]);
  assert.match(blockedReason(long), /playback speed/);
  assert.match(blockedReason(long, { recorder: false }), /can't record/);
});

test("values are clamped, never trusted", () => {
  const c = cleanClip({ kind: "image", seconds: 999, opacity: 500, scale: -3, speed: 9, filter: "nope" });
  assert.equal(c.seconds, 60);
  assert.equal(c.opacity, 100);
  assert.equal(c.scale, 5);
  assert.equal(c.speed, 1);
  assert.equal(c.filter, "none");
  assert.equal(kindOfFile("application/pdf"), null);
});

test("MP4 is recorded when the browser can, WebM otherwise", () => {
  assert.match(pickRecordType((t) => t.startsWith("video/mp4")), /^video\/mp4/);
  assert.match(pickRecordType((t) => t === "video/webm"), /^video\/webm/);
  assert.equal(pickRecordType(() => false), "");
});

// ---- the look ----

test("a filter is a starting point and the member's sliders go on top", () => {
  assert.equal(lookOf({ filter: "bw" }).saturation, -100);
  assert.equal(lookOf({ filter: "bw", adj: { saturation: -40 } }).saturation, -40);
  assert.equal(cssFilter(lookOf({})), "none");
  assert.match(cssFilter(lookOf({ filter: "vintage" })), /sepia/);
});

test("the pixel fallback matches the CSS maths: B&W makes grey, brightness brightens", () => {
  const px = Uint8ClampedArray.from([200, 50, 50, 255]);
  adjustPixels(px, { saturation: -100 });
  assert.ok(Math.abs(px[0] - px[1]) <= 1 && Math.abs(px[1] - px[2]) <= 1);
  const b = Uint8ClampedArray.from([100, 100, 100, 255]);
  adjustPixels(b, { brightness: 20 });
  assert.equal(b[0], 120);
  assert.equal(b[3], 255);
});

test("framing: cover fills and crops, contain letterboxes, a picture-in-picture shrinks and moves", () => {
  const cover = fitRect(1920, 1080, 720, 1280, "cover");
  assert.ok(cover.h === 1280 && cover.w > 720);
  const contain = fitRect(1920, 1080, 720, 1280, "contain");
  assert.ok(contain.w === 720 && contain.h < 1280);
  const pip = placeRect({ x: 0, y: 0, w: 1280, h: 720 }, { scale: 25, x: 30, y: -30 }, 1280, 720);
  assert.equal(pip.w, 320);
  assert.ok(pip.x > 640 && pip.y < 360);
  assert.equal(zoomAt("in", 5, 10), 1.06);
  assert.equal(warmthTint(0), null);
});

// ---- lip-sync ----
import { cleanBox, cleanLip, mouthAt, mouthFor, voiceTrack } from "./lipsync.js";

const SR = 16000;
// Half a second of silence, then half a second of a voiced "ah", then silence again.
function speechLike() {
  const x = new Float32Array(SR * 1.5);
  for (let i = SR * 0.5; i < SR; i++) x[i] = 0.3 * Math.sin((2 * Math.PI * 700 * i) / SR) * Math.sin((2 * Math.PI * 4 * i) / SR) ** 2;
  return x;
}

test("the mouth opens while the voice sounds and closes in the silence around it", () => {
  const tr = voiceTrack(speechLike(), SR);
  assert.ok(mouthAt(tr, 0.25).open < 0.05, "closed before the voice");
  assert.ok(Math.max(...tr.open.slice(35, 58)) > 0.5, "open during it");
  assert.ok(mouthAt(tr, 1.4).open < 0.1, "closed again after");
  assert.equal(mouthAt(tr, 99).open, 0);
});

test("a dark vowel rounds the mouth and a bright one widens it", () => {
  // Sound with silence either side, so the mouth has a closed to open from.
  const tone = (hz) => Float32Array.from({ length: SR * 1.5 }, (_, i) => (i > SR * 0.5 && i < SR ? 0.3 * Math.sin((2 * Math.PI * hz * i) / SR) : 0));
  const dark = voiceTrack(tone(400), SR), bright = voiceTrack(tone(3000), SR);
  assert.ok(mouthAt(dark, 0.85).open > 0.3 && mouthAt(dark, 0.85).wide < 0, "oo is round");
  assert.ok(mouthAt(bright, 0.85).open > 0.3 && mouthAt(bright, 0.85).wide > 0, "ee is wide");
});

test("a quiet recording moves the mouth as much as a loud one", () => {
  const loud = voiceTrack(speechLike(), SR);
  const quiet = voiceTrack(speechLike().map((v) => v * 0.05), SR);
  assert.ok(Math.abs(Math.max(...loud.open) - Math.max(...quiet.open)) < 0.1);
});

test("the voice that drives a photo: the whole mix, or one named clip and closed when it is not playing", () => {
  const tr = { track: voiceTrack(speechLike(), SR) };
  const tracks = new Map([["a", tr], ["b", tr]]);
  const audible = [{ clip: { id: "A", src: "a" }, media: 0.75, gain: 1 }, { clip: { id: "B", src: "b" }, media: 0.1, gain: 1 }];
  assert.ok(mouthFor("mix", audible, tracks).open > 0.4);
  assert.ok(mouthFor("B", audible, tracks).open < 0.05);
  assert.equal(mouthFor("C", audible, tracks).open, 0);
});

test("the mouth box stays inside the photo, and lip-sync is off until switched on", () => {
  const b = cleanBox({ x: 0.95, y: -1, w: 0.2, h: 0.1 });
  assert.ok(b.x + b.w <= 1 && b.y === 0);
  assert.deepEqual(cleanLip(undefined).on, false);
  assert.equal(cleanLip({ on: true }).source, "mix");
  assert.equal(cleanClip({ kind: "video", lip: { on: true } }).lip.on, false);
});

import { TRANSITIONS, canAddTrack, MAX_TRACKS as MT } from "./project.js";

test("a shaped transition arrives at full strength and says how far through it is", async () => {
  const { newProject, addClips, activeAt } = await import("./project.js");
  let p = newProject();
  const track = p.tracks.find((t) => t.kind === "video").id;
  p = addClips(p, [{ id: "a", kind: "image", seconds: 4 }], { track, at: 0 });
  p = addClips(p, [{ id: "b", kind: "image", seconds: 4, transition: "wipe" }], { track, at: 3 });
  const b = p.clips.find((c) => c.id === "b");
  const mid = b.at + (4 - b.at) / 2;
  const L = activeAt(p, mid).video.find((x) => x.clip.id === "b");
  assert.equal(L.alpha, 1);
  assert.equal(L.trans.style, "wipe");
  assert.ok(L.trans.k > 0.4 && L.trans.k < 0.6);
  const cross = addClips(newProject(), [], {});
  void cross;
  assert.ok(TRANSITIONS.length > 6);
});

test("the tier decides how many tracks may be added; the tab bound still holds", () => {
  const p = { tracks: [{}, {}, {}] };
  assert.equal(canAddTrack(p, 3), false);
  assert.equal(canAddTrack(p, 6), true);
  assert.equal(canAddTrack({ tracks: Array(MT).fill({}) }, null), false);
});

// ---- wave: keyframes, ripple delete, markers, copy / paste, split all ----
import { animAt, cleanKeys, setKeyAt, splitKeys, rebaseKeys, staticOf, MAX_KEYS } from "./keys.js";
import { addMarker, pasteClip, removeMarker, renameMarker, rippleDelete, splitAll, stepMarker, updateClip } from "./project.js";

test("no keys: the picture is its own static size, place and opacity", () => {
  const c = cleanClip({ kind: "image", scale: 50, x: 10, y: -5, opacity: 80, seconds: 4 });
  assert.deepEqual(animAt(c, 2), { scale: 50, x: 10, y: -5, opacity: 80 });
});

test("keys move a value in a straight line, hold before the first and after the last", () => {
  const c = cleanClip({ kind: "image", seconds: 10, keys: [{ t: 2, scale: 100, x: 0, y: 0, opacity: 100 }, { t: 6, scale: 200, x: 40, y: 0, opacity: 0 }] });
  assert.equal(animAt(c, 0).scale, 100);
  assert.ok(close(animAt(c, 4).scale, 150));
  assert.ok(close(animAt(c, 4).x, 20));
  assert.ok(close(animAt(c, 4).opacity, 50));
  assert.equal(animAt(c, 9).scale, 200);
});

test("activeAt hands the renderer the animated values, and alpha follows the opacity key", () => {
  let p = addClips(newProject(), [pic("a", { seconds: 10 })]);
  const id = p.clips[0].id;
  p = updateClip(p, id, { keys: [{ t: 0, scale: 100, x: 0, y: 0, opacity: 100 }, { t: 10, scale: 100, x: 0, y: 0, opacity: 0 }] });
  const L = activeAt(p, 5).video[0];
  assert.ok(close(L.alpha, 0.5));
  assert.ok(close(L.anim.opacity, 50));
});

test("cleanKeys sorts, clamps, merges keys on the same spot and caps the count", () => {
  const k = cleanKeys([{ t: 3, scale: 9999 }, { t: 1, scale: 1 }, { t: 1.01, scale: 77 }]);
  assert.deepEqual(k.map((x) => x.t), [1.01, 3]);
  assert.equal(k[0].scale, 77);
  assert.equal(k[1].scale, 300);
  assert.equal(k[0].scale >= 5, true);
  assert.equal(cleanKeys(Array.from({ length: 100 }, (_, i) => ({ t: i }))).length, MAX_KEYS);
  assert.deepEqual(cleanKeys("junk"), []);
});

test("the first key plants one at the start with the static look, so nothing jumps", () => {
  const c = cleanClip({ kind: "image", seconds: 8, scale: 100 });
  const keys = setKeyAt(c, 4, { scale: 200 });
  assert.deepEqual(keys.map((k) => [k.t, k.scale]), [[0, 100], [4, 200]]);
  // An edit on a key that is there changes it and adds none.
  const again = setKeyAt({ ...c, keys }, 4.02, { x: 30 });
  assert.equal(again.length, 2);
  assert.equal(again[1].x, 30);
  assert.equal(again[1].scale, 200);
});

test("a key at the very start does not plant a second one", () => {
  const c = cleanClip({ kind: "image", seconds: 8 });
  assert.equal(setKeyAt(c, 0, { scale: 150 }).length, 1);
});

test("a cut carries the animation: both halves meet at the same value", () => {
  let p = addClips(newProject(), [pic("a", { seconds: 10, keys: [{ t: 0, scale: 100 }, { t: 10, scale: 200 }] })]);
  p = splitClip(p, p.clips[0].id, 4);
  const [a, b] = [...p.clips].sort((x, y) => x.at - y.at);
  assert.ok(close(animAt(a, lenOf2(a)).scale, 140));
  assert.ok(close(animAt(b, 0).scale, 140));
  assert.ok(close(animAt(b, lenOf2(b)).scale, 200));
});
const lenOf2 = (c) => c.seconds;

test("trimming the start in keeps the animation on the same frames", () => {
  let p = addClips(newProject(), [pic("a", { seconds: 10, keys: [{ t: 0, scale: 100 }, { t: 10, scale: 200 }] })]);
  const id = p.clips[0].id;
  p = trimClip(p, id, "start", 5);
  const c = p.clips[0];
  assert.ok(close(animAt(c, 0).scale, 150));     // what the picture showed at 5s is now its first frame
  assert.ok(close(animAt(c, 5).scale, 200));
});

test("giving the start back shifts the keys later, never earlier", () => {
  const c = cleanClip({ kind: "image", seconds: 5, keys: [{ t: 1, scale: 100 }, { t: 3, scale: 150 }] });
  assert.deepEqual(rebaseKeys(c, -2).map((k) => k.t), [3, 5]);
});

test("moving a clip moves its animation with it (keys are relative to the clip)", () => {
  let p = addClips(newProject(), [pic("a", { seconds: 10, keys: [{ t: 0, scale: 100 }, { t: 10, scale: 200 }] })]);
  p = moveClip(p, p.clips[0].id, 20);
  assert.ok(close(activeAt(p, 25).video[0].anim.scale, 150));
});

test("sound has no picture to animate", () => {
  assert.deepEqual(cleanClip({ kind: "audio", duration: 5, keys: [{ t: 1, scale: 50 }] }).keys, []);
});

test("ripple delete takes the clip out and slides later clips on THAT track earlier", () => {
  let p = addClips(newProject(), [pic("a", { seconds: 2 }), pic("b", { seconds: 3 }), pic("c", { seconds: 4 })]);
  const top = p.tracks[0].id;
  p = addClips(p, [pic("title", { seconds: 2 })], { track: top, at: 5 });
  const b = p.clips.find((c) => c.name === "b");
  p = rippleDelete(p, b.id);
  const bottom = p.tracks.filter((t) => t.kind === "video").at(-1).id;
  assert.deepEqual(clipsOn(p, bottom).map((c) => [c.name, c.at]), [["a", 0], ["c", 2]]);
  assert.equal(p.clips.find((c) => c.name === "title").at, 5);   // another track is left alone
});

test("ripple delete never moves a clip that started before the gap", () => {
  let p = addClips(newProject(), [pic("a", { seconds: 4 }), pic("b", { seconds: 2 })]);
  p = moveClip(p, p.clips[1].id, 3);               // b overlaps a's tail
  const before = p.clips.find((c) => c.name === "a").at;
  p = rippleDelete(p, p.clips.find((c) => c.name === "b").id);
  assert.equal(p.clips.find((c) => c.name === "a").at, before);
});

test("markers: one per spot, sorted, named, stepped between, snapped to, removed", () => {
  let p = newProject();
  p = addMarker(p, 8, "Chorus");
  p = addMarker(p, 2);
  p = addMarker(p, 2.01);                          // same spot — ignored
  assert.deepEqual(p.markers.map((m) => [m.t, m.name]), [[2, "Marker 2"], [8, "Chorus"]]);
  assert.equal(stepMarker(p, 0, 1).t, 2);
  assert.equal(stepMarker(p, 2, 1).t, 8);
  assert.equal(stepMarker(p, 8, 1), null);
  assert.equal(stepMarker(p, 8, -1).t, 2);
  assert.equal(snap(p, 7.9, { tol: 0.2 }), 8);
  p = renameMarker(p, p.markers[0].id, "Verse");
  assert.equal(p.markers[0].name, "Verse");
  p = removeMarker(p, p.markers[0].id);
  assert.equal(p.markers.length, 1);
});

test("copy and paste: a new clip at the playhead on the same track, keys and look kept", () => {
  let p = addClips(newProject(), [pic("a", { seconds: 3, filter: "noir", keys: [{ t: 0, scale: 100 }, { t: 3, scale: 150 }] })]);
  const src = p.clips[0];
  p = pasteClip(p, src, 10);
  const copy = p.clips.find((c) => c.id !== src.id);
  assert.equal(copy.at, 10);
  assert.equal(copy.track, src.track);
  assert.equal(copy.filter, "noir");
  assert.equal(copy.keys.length, 2);
  assert.notEqual(copy.id, src.id);
  // A track of the wrong kind falls back to the clip's own.
  const aud = p.tracks.find((t) => t.kind === "audio").id;
  assert.equal(pasteClip(p, src, 1, aud).clips.at(-1).track, src.track);
});

test("split all cuts every clip the playhead crosses and leaves the rest", () => {
  let p = addClips(newProject(), [vid("a", 10)]);
  p = addClips(p, [{ kind: "audio", name: "m", src: "x", duration: 10 }]);
  p = addClips(p, [pic("late", { seconds: 2 })], { at: 20 });
  p = splitAll(p, 4);
  assert.equal(p.clips.length, 5);
  assert.equal(p.clips.filter((c) => c.name === "late").length, 1);
});

test("old projects with no markers or keys still work", () => {
  const p = newProject();
  assert.equal(stepMarker(p, 0, 1), null);
  assert.equal(snap(p, 1), 1);
  assert.deepEqual(staticOf(null), { scale: 100, x: 0, y: 0, opacity: 100 });
});

import { detachAudio, detachProblem } from "./project.js";

test("detaching sound makes an audio clip over the same stretch and silences the picture", () => {
  let p = addClips(newProject(), [vid("talk", 10, { in: 2, out: 8, speed: 2, volume: 80, fadeIn: 0.5 })]);
  const v = p.clips[0];
  const q = detachAudio(p, v.id);
  const pic0 = q.clips.find((c) => c.id === v.id), snd = q.clips.find((c) => c.kind === "audio");
  assert.equal(pic0.volume, 0);
  assert.equal(q.tracks.find((t) => t.id === snd.track).kind, "audio");
  assert.deepEqual([snd.src, snd.at, snd.in, snd.out, snd.speed, snd.volume, snd.fadeIn], [v.src, v.at, v.in, v.out, v.speed, 80, 0.5]);
  assert.ok(close(endOf(snd), endOf(pic0)), "same length on the timeline");
  assert.match(snd.name, /talk \(sound\)/);
});

test("detaching uses a free audio track, makes a new one when it would overlap, and refuses what has no sound to split", () => {
  let p = addClips(newProject(), [vid("a", 4), vid("b", 4)]);
  const [a, b] = p.clips;
  p = detachAudio(p, a.id);
  const first = p.clips.find((c) => c.kind === "audio");
  p = detachAudio(p, b.id);
  const second = p.clips.filter((c) => c.kind === "audio")[1];
  assert.equal(second.track, first.track, "b starts after a ends, so the same audio track has room");
  assert.equal(detachProblem(newProject(), "nope"), "Pick a clip first.");
  const img = addClips(newProject(), [pic("pic")]);
  assert.match(detachProblem(img, img.clips[0].id), /Only a video clip/);
  const lone = addClips(newProject(), [vid("v", 3)]);
  assert.equal(detachAudio(lone, "nope"), lone, "an unknown clip changes nothing");
  // Two pictures at the same moment on two video tracks: the second one's sound cannot share the first's audio track.
  let two = addTrack(addClips(newProject(), [vid("p", 4)]), "video");
  const top = two.tracks.find((t) => t.kind === "video").id;
  two = addClips(two, [vid("q", 4)], { track: top, at: 0 });
  const [p1, p2] = [two.clips.find((c) => c.name === "p"), two.clips.find((c) => c.name === "q")];
  two = detachAudio(detachAudio(two, p1.id), p2.id);
  const sounds = two.clips.filter((c) => c.kind === "audio");
  assert.equal(sounds.length, 2);
  assert.notEqual(sounds[0].track, sounds[1].track, "overlapping sound goes on a new audio track");
  const muted = addClips(newProject(), [vid("m", 3, { volume: 0 })]);
  assert.match(detachProblem(muted, muted.clips[0].id), /already off/);
  assert.equal(detachAudio(muted, muted.clips[0].id), muted);
});

// ---- ducking ----
const duckProject = () => {
  // a voice (audio clip 4-8 s on a1), and a music clip 0-20 s on a second audio track
  let p = addClips(newProject(), [{ kind: "audio", name: "voice", src: "v", duration: 4 }], { track: "a1", at: 4 });
  p = addTrack(p, "audio");
  const music = p.tracks.filter((t) => t.kind === "audio").at(-1).id;
  p = addClips(p, [{ kind: "audio", name: "music", src: "m", duration: 20 }], { track: music, at: 0 });
  return { p, music };
};
const musicGain = (p, music, t) => activeAt(p, t).audio.find((a) => a.clip.name === "music").gain;

test("ducking lowers the music while the voice is on, eases in before it and out after, and is untouched without it", () => {
  const { p, music } = duckProject();
  assert.ok(close(musicGain(p, music, 5), 1), "no duck set: the music plays as it did");
  const d = setDuck(p, music, { by: ["a1"], db: 12, ease: 0.4 });
  const full = Math.pow(10, -12 / 20);
  assert.ok(close(musicGain(d, music, 1), 1), "far from the voice");
  assert.ok(close(musicGain(d, music, 5), full), "under the voice, down the whole 12 dB");
  const before = musicGain(d, music, 3.8);
  assert.ok(before < 1 && before > full, "already easing down just before the voice starts");
  assert.ok(close(musicGain(d, music, 8.5), 1), "back up after the ease");
  const mid = musicGain(d, music, 8.2);
  assert.ok(mid < 1 && mid > full, "coming back up after the voice");
  assert.ok(close(musicGain(d, music, 6), 10 ** (-12 / 20)), "level never overshoots below the stated dB");
});

test("a gap shorter than two eases does not let the music come back up", () => {
  let { p, music } = duckProject();
  p = addClips(p, [{ kind: "audio", name: "voice2", src: "v2", duration: 3 }], { track: "a1", at: 8.5 });
  const d = setDuck(p, music, { by: ["a1"], db: 12, ease: 0.4 });
  // gap 8 .. 8.5 is half a second: the deepest of the two dips holds the music partly down, never fully up
  assert.ok(musicGain(d, music, 8.25) < 0.9);
});

test("a muted source does not duck, a silent video does not duck, and a video with sound does", () => {
  const { p, music } = duckProject();
  const d = setDuck(p, music, { by: ["a1"], db: 12 });
  assert.ok(close(musicGain(setTrack(d, "a1", { mute: true }), music, 5), 1), "muted voice track: no duck");
  let v = addClips(setDuck(p, music, { by: ["v2"], db: 12 }), [vid("talk", 6)], { track: "v2", at: 0 });
  assert.ok(musicGain(v, music, 3) < 1, "a video clip with sound ducks the music");
  v = { ...v, clips: v.clips.map((c) => (c.name === "talk" ? { ...c, volume: 0 } : c)) };
  assert.ok(close(musicGain(v, music, 3), 1), "a video whose sound is off is not a voice");
});

test("a duck setting is cleaned: known tracks only, not itself, in range, and none means none", () => {
  const { p, music } = duckProject();
  assert.equal(cleanDuck(null, p, music), null);
  assert.equal(cleanDuck({ by: [] }, p, music), null);
  assert.equal(cleanDuck({ by: ["ghost", music] }, p, music), null, "unknown tracks and itself are dropped");
  const c = cleanDuck({ by: ["a1", "a1", "v1"], db: 99, ease: 0 }, p, music);
  assert.deepEqual(c.by, ["a1", "v1"]);
  assert.equal(c.db, DUCK_DB.max);
  assert.equal(c.ease, DUCK_EASE.min);
  assert.equal(cleanDuck({ by: ["a1"], db: "nonsense" }, p, music).db, DUCK_DB.default);
  assert.equal(setDuck(p, "v1", { by: ["a1"] }), p, "only an audio track ducks");
  assert.equal(setDuck(setDuck(p, music, { by: ["a1"] }), music, null).tracks.find((t) => t.id === music).duck, undefined);
});

test("a source track that is removed stops ducking and nothing breaks", () => {
  const { p, music } = duckProject();
  const gone = removeTrack(setDuck(p, music, { by: ["a1"] }), "a1");
  assert.ok(close(musicGain(gone, music, 5), 1));
});

// ---- freeze frame ----
import { freezeFrame, freezeProblem, cleanFreezeSeconds, FREEZE_SECONDS, lenOf, MAX_CLIPS } from "./project.js";
const STILL = { src: "blob:frame", width: 640, height: 360 };
function frozenFixture() {
  let p = addClips(newProject(), [vid("A", 10), vid("B", 6)]);          // A 0-10, B 10-16 on one track
  p = addClips(p, [{ kind: "text", text: "Title", seconds: 3 }], { at: 12 });
  return p;
}
test("a frame is held by cutting the clip, laying a still of the chosen length and moving the later clips on the track", () => {
  const p = frozenFixture();
  const a = p.clips.find((c) => c.name === "A");
  const q = freezeFrame(p, a.id, 4, STILL, 2);
  const onTrack = clipsOn(q, a.track);
  assert.deepEqual(onTrack.map((c) => [c.kind, c.name, +c.at.toFixed(3), +lenOf(c).toFixed(3)]),
    [["video", "A", 0, 4], ["image", "A (frozen)", 4, 2], ["video", "A", 6, 6], ["video", "B", 12, 6]]);
  const tail = onTrack[2];
  assert.equal(+tail.in.toFixed(3), 4, "the second half carries on from the frame the still was taken at");
  assert.equal(onTrack[1].src, "blob:frame");
  assert.equal(onTrack[1].width, 640);
});
test("the sum of the track's length grows by exactly the hold, and other tracks do not move", () => {
  const p = frozenFixture();
  const a = p.clips.find((c) => c.name === "A");
  const q = freezeFrame(p, a.id, 4, STILL, 3);
  assert.equal(+(lengthOf(q) - lengthOf(p)).toFixed(3), 3);
  const title = (x) => x.clips.find((c) => c.kind === "text");
  assert.equal(title(q).at, title(p).at);
});
test("the still takes the clip's look at that moment, animation included, and is silent", () => {
  let p = addClips(newProject(), [vid("A", 10, { filter: "warm", scale: 100, opacity: 100 })]);
  const id = p.clips[0].id;
  p = { ...p, clips: [cleanClip({ ...p.clips[0], keys: [{ t: 0, scale: 100, x: 0, y: 0, opacity: 100 }, { t: 10, scale: 200, x: 0, y: 0, opacity: 100 }] })] };
  const q = freezeFrame(p, id, 5, STILL, 1);
  const still = q.clips.find((c) => c.kind === "image");
  assert.equal(still.filter, "warm");
  assert.equal(Math.round(still.scale), 150);
  assert.deepEqual(still.keys, []);
});
test("it refuses, with the reason, outside a video clip, at its very edge, with no room, or past the length limit", () => {
  const p = frozenFixture();
  const a = p.clips.find((c) => c.name === "A"), title = p.clips.find((c) => c.kind === "text");
  assert.match(freezeProblem(p, "nope", 1), /Pick a clip/);
  assert.match(freezeProblem(p, title.id, 13), /Only a video clip/);
  assert.match(freezeProblem(p, a.id, 0), /inside this clip/);
  assert.match(freezeProblem(p, a.id, 10), /inside this clip/);
  assert.equal(freezeProblem(p, a.id, 5), null);
  assert.strictEqual(freezeFrame(p, a.id, 0, STILL), p);
  assert.strictEqual(freezeFrame(p, a.id, 5, null), p);
  const full = { ...p, clips: [...p.clips, ...Array.from({ length: MAX_CLIPS - p.clips.length - 1 }, (_, i) => cleanClip({ kind: "audio", src: `blob:x${i}`, duration: 1, track: p.tracks.find((t) => t.kind === "audio")?.id || "t", at: 100 + i }))] };
  assert.match(freezeProblem(full, a.id, 5), /room for two more/);
});
test("the hold is clamped to what a still can be, and junk becomes the default", () => {
  assert.equal(cleanFreezeSeconds(99), FREEZE_SECONDS.max);
  assert.equal(cleanFreezeSeconds(0), FREEZE_SECONDS.min);
  assert.equal(cleanFreezeSeconds("x"), FREEZE_SECONDS.default);
  assert.equal(cleanFreezeSeconds(2.26), 2.3);
});
test("freezing is exactly undone by the editor's own undo, because it is one pure project change", () => {
  const p = frozenFixture();
  const a = p.clips.find((c) => c.name === "A");
  freezeFrame(p, a.id, 4, STILL, 2);
  assert.equal(p.clips.length, 3, "the original project is untouched");
});
