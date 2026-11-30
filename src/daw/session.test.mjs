import test from "node:test";
import assert from "node:assert/strict";
import {
  addRegion, addSource, addTrack, armTrack, armedTrack, audible, barsBeats, cleanSession, deletePlaylist, duplicateRegion,
  endOf, findRegion, recordInto, lengthOf, moveRegion, newPlaylist, newSession, nudgeRegion, regionsOf, removeRegion, removeTrack,
  setSession, setTrack, snapTime, splitRegion, switchPlaylist, trimRegion, updateRegion,
  healRegions, crossfadeRegions, rippleDelete, splitAtTimes, consolidateSpan, consolidateRegions, freezeTrack, unfreezeTrack, commitTrack, playlistOf,
} from "./session.js";
import { PLUGINS, cleanInsert, cleanInserts, delaySeconds, makeImpulse, newInsert } from "./plugins.js";

const withSource = (s, id = "s1", duration = 10) => addSource(s, { id, name: "Vox", duration });
const first = (s) => s.tracks[0];
const regions = (s, i = 0) => regionsOf(s.tracks[i]);

test("a new session has one track with one playlist and nothing on it", () => {
  const s = newSession();
  assert.equal(s.tracks.length, 1);
  assert.equal(first(s).playlists.length, 1);
  assert.equal(lengthOf(s), 0);
});

test("a region plays the whole source by default, and the session is as long as its last region", () => {
  let s = withSource(newSession());
  s = addRegion(s, first(s).id, { src: "s1", at: 2 });
  const [r] = regions(s);
  assert.deepEqual([r.at, r.in, r.out], [2, 0, 10]);
  assert.equal(lengthOf(s), 12);
});

test("a region needs a real source", () => {
  const s = addRegion(newSession(), "x", { src: "nope" });
  assert.equal(regions(s).length, 0);
});

test("grid mode lands a region on the nearest grid line; slip leaves it where it was put", () => {
  let s = setSession(withSource(newSession()), { editMode: "grid", grid: "1/4", bpm: 120 });   // beat = 0.5 s
  s = addRegion(s, first(s).id, { src: "s1", at: 1.26 });
  assert.equal(regions(s)[0].at, 1.5);
  s = setSession(s, { editMode: "slip" });
  s = moveRegion(s, regions(s)[0].id, 1.26);
  assert.equal(regions(s)[0].at, 1.26);
  assert.equal(snapTime(s, 1.74), 1.5);
});

test("shuffle mode packs a track end to end, and deleting closes the gap", () => {
  let s = setSession(withSource(withSource(newSession(), "a", 2), "b", 3), { editMode: "shuffle" });
  const t = first(s).id;
  s = addRegion(s, t, { src: "a", at: 0 });
  s = addRegion(s, t, { src: "b", at: 9 });
  assert.deepEqual(regions(s).map((r) => r.at), [0, 2]);
  s = addRegion(s, t, { src: "a", at: 20 });
  s = removeRegion(s, regions(s)[1].id);
  assert.deepEqual(regions(s).map((r) => r.at), [0, 2]);
});

test("a split plays exactly what the one region did", () => {
  let s = withSource(newSession());
  s = addRegion(s, first(s).id, { src: "s1", at: 1 });
  s = splitRegion(s, regions(s)[0].id, 4);
  const [a, b] = regions(s);
  assert.deepEqual([a.at, a.in, a.out], [1, 0, 3]);
  assert.deepEqual([b.at, b.in, b.out], [4, 3, 10]);
  assert.equal(endOf(b), 11);
});

test("splitting at an edge does nothing", () => {
  let s = withSource(newSession());
  s = addRegion(s, first(s).id, { src: "s1", at: 1 });
  assert.equal(regions(splitRegion(s, regions(s)[0].id, 1)).length, 1);
});

test("a trim can never play audio the source does not have", () => {
  let s = withSource(newSession());
  s = addRegion(s, first(s).id, { src: "s1", at: 5 });
  const id = regions(s)[0].id;
  s = trimRegion(s, id, "start", 0);            // earlier than the source starts
  assert.deepEqual([regions(s)[0].at, regions(s)[0].in], [5, 0]);
  s = trimRegion(s, id, "end", 100);
  assert.equal(regions(s)[0].out, 10);
  s = trimRegion(s, id, "start", 7);
  assert.deepEqual([regions(s)[0].at, regions(s)[0].in, regions(s)[0].out], [7, 2, 10]);
});

test("fades never overlap or outlast the region", () => {
  let s = withSource(newSession(), "s1", 4);
  s = addRegion(s, first(s).id, { src: "s1" });
  s = updateRegion(s, regions(s)[0].id, { fadeIn: 3, fadeOut: 3 });
  const r = regions(s)[0];
  assert.equal(r.fadeIn, 3);
  assert.equal(r.fadeOut, 1);
});

test("duplicate lands straight after the original, and nudge moves by grid steps", () => {
  let s = setSession(withSource(newSession(), "s1", 2), { bpm: 120, grid: "1/4" });
  s = addRegion(s, first(s).id, { src: "s1", at: 1 });
  s = duplicateRegion(s, regions(s)[0].id);
  assert.deepEqual(regions(s).map((r) => r.at), [1, 3]);
  s = nudgeRegion(s, regions(s)[0].id, -1);
  assert.equal(regions(s)[0].at, 0.5);
  assert.equal(s.editMode, "slip");
});

test("a region can move to another track", () => {
  let s = addTrack(withSource(newSession()));
  s = addRegion(s, first(s).id, { src: "s1" });
  s = moveRegion(s, regions(s)[0].id, 3, s.tracks[1].id);
  assert.equal(regions(s, 0).length, 0);
  assert.equal(regions(s, 1)[0].at, 3);
});

test("playlists: a new take starts empty, a copy starts from the current one, and switching keeps both", () => {
  let s = withSource(newSession());
  const t = first(s).id;
  s = addRegion(s, t, { src: "s1" });
  s = newPlaylist(s, t);
  assert.equal(regions(s).length, 0);
  assert.equal(first(s).active, 1);
  s = switchPlaylist(s, t, 0);
  assert.equal(regions(s).length, 1);
  s = newPlaylist(s, t, { copy: true });
  assert.equal(regions(s).length, 1);
  assert.notEqual(regions(s)[0].id, first(s).playlists[0].regions[0].id);
});

test("deleting a playlist keeps at least one, and drops audio nothing plays any more", () => {
  let s = withSource(newSession());
  const t = first(s).id;
  s = deletePlaylist(s, t);
  assert.equal(first(s).playlists.length, 1);
  s = newPlaylist(s, t);
  s = addRegion(s, t, { src: "s1" });
  s = deletePlaylist(s, t);
  assert.equal(first(s).playlists.length, 1);
  assert.deepEqual(Object.keys(s.sources), []);
});

test("solo wins over mute, and arming is per track", () => {
  let s = addTrack(addTrack(newSession()));
  const [a, b, c] = s.tracks.map((t) => t.id);
  s = setTrack(s, a, { mute: true });
  assert.deepEqual(audible(s).map((t) => t.id), [b, c]);
  s = setTrack(s, c, { solo: true });
  assert.deepEqual(audible(s).map((t) => t.id), [c]);
  s = armTrack(armTrack(s, a), b);
  assert.equal(armedTrack(s).id, a);
  assert.equal(s.tracks.filter((t) => t.armed).length, 2);
});

test("the last track cannot be removed", () => {
  const s = newSession();
  assert.equal(removeTrack(s, first(s).id).tracks.length, 1);
});

test("the counter reads bar | beat | tick", () => {
  const s = setSession(newSession(), { bpm: 120, meter: 4 });
  assert.equal(barsBeats(s, 0), "1|1|000");
  assert.equal(barsBeats(s, 2.25), "2|1|480");
});

test("values out of range are clamped, not refused", () => {
  const s = setSession(newSession(), { bpm: 999, editMode: "warp", grid: "1/3" });
  assert.deepEqual([s.bpm, s.editMode, s.grid], [300, "slip", "1/4"]);
  const t = setTrack(s, first(s).id, { gain: 40, pan: -9 });
  assert.deepEqual([first(t).gain, first(t).pan], [12, -1]);
});

test("a stored session is repaired: missing sources drop their regions, armed is never restored", () => {
  const raw = {
    name: "Old", bpm: "90", sources: { a: { name: "A", duration: 3 } },
    tracks: [{ id: "t", armed: true, playlists: [{ id: "p", regions: [{ id: "r1", src: "a", at: 1, in: 0, out: 3 }, { id: "r2", src: "gone", at: 0, in: 0, out: 1 }] }] }],
  };
  const s = cleanSession(raw);
  assert.equal(s.bpm, 90);
  assert.equal(regions(s).length, 1);
  assert.equal(first(s).armed, false);
  assert.ok(findRegion(s, "r1"));
  assert.equal(cleanSession(null).tracks.length, 1);
});

// ---- plugins ----

test("every plugin's defaults sit inside its own ranges", () => {
  for (const [type, spec] of Object.entries(PLUGINS)) {
    const ins = newInsert(type);
    for (const [k, p] of Object.entries(spec.params)) {
      assert.ok(p.min <= ins.params[k] && ins.params[k] <= p.max, `${type}.${k}`);
    }
  }
});

test("an insert is repaired on load: unknown types are dropped, params clamped", () => {
  assert.equal(cleanInsert({ type: "vst3" }), null);
  const c = cleanInsert({ type: "comp", params: { ratio: 99, threshold: "x" } });
  assert.equal(c.params.ratio, 20);
  assert.equal(c.params.threshold, PLUGINS.comp.params.threshold.default);
  assert.equal(cleanInserts([{ type: "eq" }, { type: "nope" }]).length, 1);
});

test("a synced delay follows the tempo", () => {
  assert.equal(delaySeconds({ sync: 1, time: 999 }, 120), 0.5);
  assert.equal(delaySeconds({ sync: 0, time: 250 }, 120), 0.25);
});

test("the reverb room is the same every time it is made", () => {
  const a = makeImpulse(8000, 0.5);
  const b = makeImpulse(8000, 0.5);
  assert.equal(a[0].length, 4000);
  assert.deepEqual(Array.from(a[1].slice(0, 20)), Array.from(b[1].slice(0, 20)));
});


test("recording over a take cuts it on a NEW playlist, so the old take is one switch away", () => {
  let s = withSource(withSource(newSession(), "old", 10), "new", 2);
  const t = first(s).id;
  s = addRegion(s, t, { src: "old", at: 0 });
  const { session, keptPrevious } = recordInto(s, t, { src: "new", at: 4 });
  assert.ok(keptPrevious);
  assert.equal(session.tracks[0].playlists.length, 2);
  const now = regionsOf(session.tracks[0]).map((r) => [r.src, r.at, r.in, r.out]);
  assert.deepEqual(now, [["old", 0, 0, 4], ["new", 4, 0, 2], ["old", 6, 6, 10]]);
  const before = session.tracks[0].playlists[0].regions;
  assert.deepEqual(before.map((r) => [r.src, r.at, r.out]), [["old", 0, 10]]);
});

test("recording into empty space just adds the take", () => {
  let s = withSource(newSession(), "new", 2);
  const { session, keptPrevious } = recordInto(s, first(s).id, { src: "new", at: 3 });
  assert.equal(keptPrevious, false);
  assert.equal(session.tracks[0].playlists.length, 1);
  assert.equal(regionsOf(session.tracks[0])[0].at, 3);
});

import { armTrack as armT, armedTracks as armedTs, inputClash as clash, newSession as newS, addTrack as addT, setTrack as setT } from "./session.js";

test("several tracks can be armed, and two on the same input are named as a clash", () => {
  let s = addT(addT(newS()));
  const [a, b, c] = s.tracks.map((t) => t.id);
  s = armT(armT(s, a), b);
  assert.deepEqual(armedTs(s).map((t) => t.id), [a, b]);
  assert.ok(clash(armedTs(s)), "both on the default mic");
  s = setT(setT(s, a, { input: { device: "", channel: "left" } }), b, { input: { device: "", channel: "right" } });
  assert.equal(clash(armedTs(s)), null, "left and right of one device are two inputs");
  s = setT(s, b, { input: { device: "usb", channel: "both" } });
  assert.equal(clash(armedTs(s)), null);
  s = armT(s, a);
  assert.deepEqual(armedTs(s).map((t) => t.id), [b]);
  void c;
});

test("tracks stop at the tier's count (3 / 6 / unlimited), and a session over it keeps every track", async () => {
  const { addTrack, newSession, cleanSession, MAX_TRACKS } = await import("./session.js");
  let s = newSession();
  for (let i = 0; i < 5; i++) s = addTrack(s, undefined, 3);
  assert.equal(s.tracks.length, 3);
  for (let i = 0; i < 5; i++) s = addTrack(s, undefined, 6);
  assert.equal(s.tracks.length, 6);
  for (let i = 0; i < 20; i++) s = addTrack(s, undefined, null);
  assert.equal(s.tracks.length, 26);
  assert.equal(cleanSession(JSON.parse(JSON.stringify(s))).tracks.length, 26);   // over a lower cap: nothing is dropped
  assert.equal(addTrack(s, undefined, 3), s);
  assert.ok(MAX_TRACKS >= 100);
});

import { addMarker, updateMarker, removeMarker, sortedMarkers, markerAfter, markerBefore, cleanSession as _clean, cleanColor, cleanEmoji, setTrack as _setTrack, newSession as _new, MAX_MARKERS } from "./session.js";

test("markers: add at the playhead with a default name and colour, edit name, emoji, colour and time, remove", () => {
  let s = _new();
  s = addMarker(s, 12.5);
  assert.equal(s.markers.length, 1);
  assert.equal(s.markers[0].name, "Marker 1");
  assert.match(s.markers[0].color, /^#[0-9a-f]{6}$/);
  const id = s.markers[0].id;
  s = updateMarker(s, id, { name: "Verse 2", emoji: "🎤", color: "#FF0000", t: 20 });
  assert.deepEqual([s.markers[0].name, s.markers[0].emoji, s.markers[0].color, s.markers[0].t], ["Verse 2", "🎤", "#ff0000", 20]);
  assert.equal(removeMarker(s, id).markers.length, 0);
});

test("markers: two at one moment are nudged apart, order is by time, and next/previous find the neighbours", () => {
  let s = _new();
  s = addMarker(s, 30, { name: "Chorus" }); s = addMarker(s, 10, { name: "Intro" }); s = addMarker(s, 10, { name: "Intro 2" });
  const ts = sortedMarkers(s).map((m) => m.t);
  assert.ok(ts[0] < ts[1] && ts[1] < ts[2]);
  assert.equal(markerAfter(s, 5).name, "Intro");
  assert.equal(markerAfter(s, 31), null);
  assert.equal(markerBefore(s, 29).name, "Intro 2");
  assert.equal(markerBefore(s, 1), null);
});

test("markers: junk is repaired on load, a bad colour or letters-as-emoji are not kept, and the count is bounded", () => {
  const raw = { ...(_new()), markers: [{ id: "a", t: "7", name: "x".repeat(100), emoji: "abc", color: "red" }, { t: "nope" }, null] };
  const s = _clean(raw);
  assert.equal(s.markers.length, 1);
  assert.equal(s.markers[0].name.length, 40);
  assert.equal(s.markers[0].emoji, "");
  assert.match(s.markers[0].color, /^#[0-9a-f]{6}$/);
  let big = _new(); for (let i = 0; i < MAX_MARKERS + 20; i++) big = addMarker(big, i * 2);
  assert.equal(big.markers.length, MAX_MARKERS);
});

test("tracks: a name with an emoji, a colour and an emoji mark can be set, and a bad colour is refused", () => {
  let s = _new();
  const id = s.tracks[0].id;
  s = _setTrack(s, id, { name: "🔥 Lead vox", emoji: "🎤", color: "#a78bfa" });
  assert.deepEqual([s.tracks[0].name, s.tracks[0].emoji, s.tracks[0].color], ["🔥 Lead vox", "🎤", "#a78bfa"]);
  const before = s.tracks[0].color;
  assert.equal(_setTrack(s, id, { color: "javascript:alert(1)" }).tracks[0].color, before);
  assert.equal(cleanEmoji("🎤🥁🎸"), "🎤🥁");
  assert.equal(cleanEmoji("🇺🇸"), "🇺🇸");
  assert.equal(cleanColor("#ABCDEF"), "#abcdef");
});

import { snapIf as _snapIf, setSession as _setSession, SESSION_KEYS } from "./session.js";

test("snap: a click lands on the grid while Snap is on and exactly where it was while it is off", () => {
  let s = _setSession(_new(), { bpm: 120, grid: "1/4" });       // a quarter note is 0.5 s
  assert.equal(_snapIf(s, 1.3), 1.5);
  assert.equal(_snapIf(s, 1.2), 1);
  s = _setSession(s, { snap: false });
  assert.equal(_snapIf(s, 1.3), 1.3);
  assert.equal(_setSession(_new(), {}).snap, true);
});

test("project: the key is one of the twenty-four names or empty, and the name is kept short", () => {
  assert.equal(SESSION_KEYS.length, 24);
  assert.equal(_setSession(_new(), { key: "A minor" }).key, "A minor");
  assert.equal(_setSession(_new(), { key: "H sharp" }).key, "");
  assert.equal(_setSession(_new(), { name: "x".repeat(200) }).name.length, 60);
  assert.equal(_clean({ ..._new(), key: "Eb major", snap: false }).key, "Eb major");
  assert.equal(_clean({ ..._new(), key: "Eb major", snap: false }).snap, false);
});

import { projectTitle } from "./session.js";

test("a project is titled Genre - Key - Name, leaving out what is not set, and keeps its genre and skills used", () => {
  const s = _setSession(_new("Late night"), { genre: "Trap", key: "F minor", skills: ["rapping", "mixing", "rapping"] });
  assert.equal(projectTitle(s), "Trap - F minor - Late night");
  assert.equal(projectTitle(_new("Late night")), "Late night");
  assert.deepEqual(s.skills, ["rapping", "mixing"]);
  assert.equal(_setSession(s, { skills: Array.from({ length: 30 }, (_, i) => `s${i}`) }).skills.length, 12);
  const back = _clean(JSON.parse(JSON.stringify(s)));
  assert.deepEqual([back.genre, back.key, back.skills], ["Trap", "F minor", ["rapping", "mixing"]]);
});

import { recordInto as _rec, addSource as _addSource, addRegion as _addRegion, setTrack as _st, playlistOf as _pl, REC_MODES } from "./session.js";

function withTake(mode) {
  let s = _addSource(_new(), { id: "old", name: "Old", duration: 10, channels: 1, rate: 48000 });
  const id = s.tracks[0].id;
  s = _addRegion(s, id, { src: "old", at: 0, name: "Old" });
  s = _st(s, id, { recMode: mode });
  s = _addSource(s, { id: "new", name: "New", duration: 2, channels: 1, rate: 48000 });
  return { ..._rec(s, id, { src: "new", at: 4, name: "New" }), id };
}

test("record modes: Takes keeps the old take on a new playlist, Replace cuts it out for good, Overdub layers over it", () => {
  const takes = withTake("takes"), replace = withTake("replace"), over = withTake("overdub");
  const t = (r) => r.session.tracks[0];
  assert.equal(takes.keptPrevious, true);
  assert.equal(t(takes).playlists.length, 2);
  assert.equal(replace.keptPrevious, false);
  assert.equal(t(replace).playlists.length, 1);
  assert.ok(_pl(t(replace)).regions.filter((r) => r.src === "old").every((r) => r.out - r.in + r.at <= 4 || r.at >= 6), "the old audio is gone from 4 to 6 s");
  assert.equal(over.keptPrevious, false);
  const regs = _pl(t(over)).regions;
  assert.equal(regs.length, 2);
  assert.equal(regs.find((r) => r.src === "old").out, 10, "overdub leaves the old region whole");
  assert.deepEqual(Object.keys(REC_MODES), ["takes", "replace", "overdub"]);
  assert.equal(_st(_new(), _new().tracks[0].id, {}).tracks[0].recMode, "takes");
});

import { rulerTicks, clockLabel } from "./session.js";
import test2 from "node:test";
import assert2 from "node:assert/strict";
test2("ruler: bars, beats and clock ticks", () => {
  const s = { bpm: 120, meter: 4 };           // beat 0.5s, bar 2s
  const r = rulerTicks(s, 40, 400);            // 10s wide
  assert2.equal(r.bars[1].t, 2); assert2.equal(r.bars[1].label, "2");
  assert2.ok(r.beats.length > 0 && r.beats.every((b) => b.t % 2 !== 0));
  assert2.equal(r.clock[1].t, 2);              // 60px / 40 = 1.5s -> first nice step is 2s
  assert2.equal(clockLabel(65), "1:05");
});

import { setLoop, toggleLoop, loopJump, cleanLoop } from "./session.js";
test2("loop region: set, order, too short, toggle, wrap", () => {
  let s = setLoop({ tracks: [] }, 8, 2);
  assert2.deepEqual(s.loop, { start: 2, end: 8, on: true });
  assert2.equal(loopJump(s, 7.9), null);
  assert2.equal(loopJump(s, 8), 2);
  s = toggleLoop(s); assert2.equal(loopJump(s, 9), null);
  assert2.equal(setLoop(s, 3, 3.01).loop, null);
  assert2.equal(setLoop(s, null).loop, null);
  assert2.equal(cleanLoop({ start: "x", end: 4 }), null);
  assert2.equal(cleanLoop({ start: -5, end: 4 }).start, 0);
});

import { emptyTakeCount, removeEmptyTakes, dropIfEmptied, countInPlan, punchPlan } from "./session.js";
test2("empty take lanes are removed, populated ones and the active take are kept", () => {
  let s = newSession("t"); const id = s.tracks[0].id;
  s = newPlaylist(s, id); s = newPlaylist(s, id);                 // 3 lanes, all empty
  assert2.equal(emptyTakeCount(s), 2);                            // a track keeps one
  const c = removeEmptyTakes(s);
  assert2.equal(c.tracks[0].playlists.length, 1);
  assert2.equal(emptyTakeCount(c), 0);
  assert2.equal(removeEmptyTakes(s, "nope").tracks[0].playlists.length, 3);
});

test2("dropIfEmptied removes only the lane just emptied, never a merely-new one", () => {
  let s = newSession("t"); const id = s.tracks[0].id;
  s = newPlaylist(s, id);                                          // lane 2 is new and empty (an overdub's)
  const lane1 = s.tracks[0].playlists[0].id; const lane2 = s.tracks[0].playlists[1].id;
  const dropped = dropIfEmptied(s, id, lane1);                     // lane 1 "emptied": goes
  assert2.deepEqual(dropped.tracks[0].playlists.map((p) => p.id), [lane2]);
  assert2.equal(dropIfEmptied(dropped, id, lane2).tracks[0].playlists.length, 1);   // never the last lane
  assert2.equal(dropIfEmptied(s, id, "nope"), s);
});

test2("count-in: a click per beat, the downbeat accented, the right length", () => {
  const p = countInPlan({ bpm: 120, meter: 4 }, 2);
  assert2.equal(p.beats.length, 8); assert2.equal(p.seconds, 4);
  assert2.deepEqual(p.beats.filter((b) => b.accent).map((b) => b.at), [0, 2]);
  assert2.equal(countInPlan({ bpm: 120, meter: 4 }, 0).beats.length, 0);
  assert2.equal(countInPlan({ bpm: 120, meter: 4 }, 9).seconds, 0);   // junk means off
});

test2("a ruler stays sane when zoomed far out over a long beat", () => {
  const r = rulerTicks({ bpm: 90, meter: 4 }, 0.2, 800);            // 4000 s across 800 px
  assert2.ok(r.bars.length > 1 && r.bars.length <= 2000);
  assert2.ok(r.clock.length > 1 && r.clock[1].t >= 300);             // clock ticks thin out to minutes, not a wall of marks
  assert2.equal(r.beats.length, 0);
});

test2("punch plan: the loop region, a bar of pre-roll, nothing without a region", () => {
  const s = { bpm: 120, meter: 4, loop: { start: 10, end: 14, on: false } };          // a bar is 2 s; the loop need not be ON to punch
  assert2.deepEqual(punchPlan(s, true), { from: 8, in: 10, out: 14 });
  assert2.equal(punchPlan(s, false), null);
  assert2.equal(punchPlan({ ...s, loop: null }, true), null);
  assert2.equal(punchPlan({ ...s, loop: { start: 1, end: 1.05, on: true } }, true), null);
  assert2.equal(punchPlan({ ...s, loop: { start: 0.5, end: 4, on: true } }, true).from, 0);   // never before the start of the song
  assert2.equal(punchPlan({ bpm: 300, meter: 1, loop: { start: 5, end: 9, on: true } }, true).from, 4);   // at least a second of pre-roll
});

import { addSource as addSrc, setTrack as setTr, newSession as newSes } from "./session.js";
test2("cycle passes: each lands in its own take lane, the last is active, and the track's own mode comes back", () => {
  let s = newSes("t"); const id = s.tracks[0].id;
  s = setTr(s, id, { recMode: "overdub" });                                   // the member's own mode, which a cycle must not keep
  for (let k = 1; k <= 3; k++) {
    s = addSrc(s, { id: `src${k}`, name: `t${k}`, duration: 4, channels: 2, rate: 48000 });
    s = setTr(s, id, { recMode: "takes" });
    s = recordInto(s, id, { src: `src${k}`, at: 8, name: `take ${k}` }).session;
    s = setTr(s, id, { recMode: "overdub" });
  }
  const t = s.tracks[0];
  assert2.equal(t.playlists.length, 3);
  assert2.deepEqual(t.playlists.map((p) => p.regions.map((r) => r.src)), [["src1"], ["src2"], ["src3"]]);   // one region per lane: nothing stacked
  assert2.equal(t.active, 2);
  assert2.equal(t.recMode, "overdub");
});

test("repeating a clip lays copies end to end", async () => {
  const { newSession, addTrack, addSource, addRegion, repeatRegion, regionsOf, endOf } = await import("./session.js");
  let x = addTrack(newSession(), "T");
  x = addSource(x, { id: "src1", name: "beat", duration: 2, channels: 1, rate: 48000 });
  const tid = x.tracks[x.tracks.length - 1].id;
  x = addRegion(x, tid, { src: "src1", at: 1, name: "beat" });
  const first = regionsOf(x.tracks.find((t) => t.id === tid))[0];
  const out = repeatRegion(x, first.id, 3);
  const rs = regionsOf(out.tracks.find((t) => t.id === tid)).sort((a, b) => a.at - b.at);
  assert.equal(rs.length, 4);
  assert.deepEqual(rs.map((r) => r.at), [1, 3, 5, 7]);
  assert.equal(endOf(rs[3]), 9);
  assert.equal(repeatRegion(x, first.id, 0), x);
});

test("a track group moves volume by the same dB, and mute and solo together; ungrouped tracks change alone", async () => {
  const { newSession, addTrack, setTrack, setTrackGrouped } = await import("./session.js");
  let x = addTrack(addTrack(addTrack(newSession(), "B"), "C"), "D");
  const [a, b, c, d] = x.tracks.map((t) => t.id);
  x = setTrack(x, a, { group: "A", gain: -6 }); x = setTrack(x, b, { group: "A", gain: -3 }); x = setTrack(x, c, { group: "B" });
  const up = setTrackGrouped(x, a, { gain: -4 });                         // +2 dB on the one touched
  assert.equal(up.tracks[0].gain, -4); assert.equal(up.tracks[1].gain, -1);   // its mate moved by the same 2 dB
  assert.equal(up.tracks[2].gain, 0); assert.equal(up.tracks[3].gain, 0);     // another group and a loner stay
  const muted = setTrackGrouped(x, b, { mute: true });
  assert.deepEqual(muted.tracks.map((t) => t.mute), [true, true, false, false]);
  const alone = setTrackGrouped(x, d, { gain: -2 });
  assert.equal(alone.tracks[3].gain, -2); assert.equal(alone.tracks[0].gain, -6);
  assert.equal(setTrack(x, a, { group: "Z" }).tracks[0].group, "");
});

test("stripping a clip leaves the pieces where they were on the timeline", async () => {
  const { newSession, addTrack, addSource, addRegion, stripRegion, regionsOf } = await import("./session.js");
  let x = addTrack(newSession(), "T");
  x = addSource(x, { id: "s1", name: "take", duration: 10, channels: 1, rate: 48000 });
  const tid = x.tracks[x.tracks.length - 1].id;
  x = addRegion(x, tid, { src: "s1", at: 2, name: "take" });
  const r = regionsOf(x.tracks.find((t) => t.id === tid))[0];
  const out = stripRegion(x, r.id, [{ from: 1, to: 3 }, { from: 6, to: 8 }]);
  const rs = regionsOf(out.tracks.find((t) => t.id === tid)).sort((a, b) => a.at - b.at);
  assert.deepEqual(rs.map((q) => [q.at, q.in, q.out]), [[3, 1, 3], [8, 6, 8]]);   // timeline = 2 + (source - 0)
  assert.equal(stripRegion(x, r.id, []), x);
});

test("a track's pitch survives a reload to a hundredth, stays in range, and a track with none carries no key", () => {
  const base = newSession("p");
  const raw = JSON.parse(JSON.stringify(base));
  raw.tracks[0].semis = 0.9;
  assert.equal(cleanSession(raw).tracks[0].semis, 0.9);
  raw.tracks[0].semis = 0.123456;
  assert.equal(cleanSession(raw).tracks[0].semis, 0.12);
  raw.tracks[0].semis = 99;
  assert.equal(cleanSession(raw).tracks[0].semis, 12);
  raw.tracks[0].semis = "junk";
  assert.equal("semis" in cleanSession(raw).tracks[0], false);
  delete raw.tracks[0].semis;
  assert.equal("semis" in cleanSession(raw).tracks[0], false);
});

test("setTrack keeps a track's pitch to a hundredth and inside ±12", () => {
  const s = newSession("p");
  const id = s.tracks[0].id;
  assert.equal(setTrack(s, id, { semis: 0.9 }).tracks[0].semis, 0.9);
  assert.equal(setTrack(s, id, { semis: 7.777 }).tracks[0].semis, 7.78);
  assert.equal(setTrack(s, id, { semis: -40 }).tracks[0].semis, -12);
});

// ---- Pro Tools edit essentials: Heal Separation, Separate at times, Rec Safe, Solo Safe ----
const oneClip = () => {
  let s = withSource(newSession("p"), "s1", 10);
  s = addRegion(s, first(s).id, { src: "s1", at: 2, name: "take" });
  return s;
};

test("Heal Separation rejoins a clip with the pieces it was split from, exactly", () => {
  let s = oneClip();
  const id = regionsOf(first(s))[0].id;
  const whole = { ...regionsOf(first(s))[0] };
  s = splitRegion(s, id, 5);
  s = splitRegion(s, regionsOf(first(s))[1].id, 8);
  assert.equal(regionsOf(first(s)).length, 3);
  const mid = regionsOf(first(s))[1].id;
  const { session, joined, id: healed } = healRegions(s, mid);
  assert.equal(joined, 2);
  const rs = regionsOf(first(session));
  assert.equal(rs.length, 1);
  assert.equal(rs[0].id, healed);
  assert.equal(rs[0].at, whole.at);
  assert.equal(rs[0].in, whole.in);
  assert.equal(rs[0].out, whole.out);
});

test("Heal does not join clips that merely sit side by side, or whose gain differs", () => {
  let s = withSource(withSource(newSession("p"), "a", 4), "b", 4);
  s = addRegion(s, first(s).id, { src: "a", at: 0, name: "a" });
  s = addRegion(s, first(s).id, { src: "b", at: 4, name: "b" });        // next in time, a different recording
  assert.equal(healRegions(s, regionsOf(first(s))[0].id).joined, 0);
  let t = oneClip();
  t = splitRegion(t, regionsOf(first(t))[0].id, 5);
  t = updateRegion(t, regionsOf(first(t))[1].id, { gain: 3 });          // the second half was turned up
  const r = healRegions(t, regionsOf(first(t))[0].id);
  assert.equal(r.joined, 0);
  assert.equal(r.session, t);
});

test("Heal gives back the first piece's fade-in and the last piece's fade-out", () => {
  let s = oneClip();
  s = updateRegion(s, regionsOf(first(s))[0].id, { fadeIn: 0.5, fadeOut: 0.7 });
  s = splitRegion(s, regionsOf(first(s))[0].id, 5);
  const { session } = healRegions(s, regionsOf(first(s))[1].id);
  const r = regionsOf(first(session))[0];
  assert.equal(r.fadeIn, 0.5);
  assert.equal(r.fadeOut, 0.7);
});

test("Separate at times cuts a clip at every time inside it and skips the rest", () => {
  const s = oneClip();                              // plays 2..12
  const { session, count } = splitAtTimes(s, regionsOf(first(s))[0].id, [6, 4, 9, 40, 2.001, 12]);
  assert.equal(count, 3);                           // 4, 6, 9; 40 is outside, 2.001 and 12 are within a click of the edges
  assert.deepEqual(regionsOf(first(session)).map((r) => r.at).sort((a, b) => a - b), [2, 4, 6, 9]);
  assert.equal(splitAtTimes(s, "nope", [5]).count, 0);
});

test("a Rec Safe track cannot be armed, and marking it safe disarms it", () => {
  let s = newSession("p");
  const id = first(s).id;
  s = armTrack(s, id);
  assert.equal(first(s).armed, true);
  s = setTrack(s, id, { recSafe: true });
  assert.equal(first(s).armed, false);
  assert.equal(first(armTrack(s, id)).armed, false);
  s = setTrack(s, id, { recSafe: false });
  assert.equal(first(armTrack(s, id)).armed, true);
});

test("a Solo Safe track stays in when another track is soloed, unless it is muted", () => {
  let s = addTrack(addTrack(newSession("p"), "Vox"), "Reverb");
  const [a, b, c] = s.tracks.map((t) => t.id);
  s = setTrack(s, c, { soloSafe: true });
  assert.deepEqual(audible(s).map((t) => t.id), [a, b, c]);          // nobody soloed: everything not muted
  s = setTrack(s, a, { solo: true });
  assert.deepEqual(audible(s).map((t) => t.id), [a, c]);              // b is silenced by the solo, the safe one is not
  s = setTrack(s, c, { mute: true });
  assert.deepEqual(audible(s).map((t) => t.id), [a]);                 // muting it still wins
});

test("the safety flags survive a reload, and a track without them carries no key", () => {
  let s = newSession("p");
  s = setTrack(s, first(s).id, { recSafe: true, soloSafe: true });
  const back = cleanSession(JSON.parse(JSON.stringify(s)));
  assert.equal(back.tracks[0].recSafe, true);
  assert.equal(back.tracks[0].soloSafe, true);
  const plain = cleanSession(JSON.parse(JSON.stringify(newSession("p"))));
  assert.equal("recSafe" in plain.tracks[0], false);
  assert.equal("soloSafe" in plain.tracks[0], false);
});

// ---- Consolidate and Freeze / Commit ----
const rendered = (id = "r1", at = 2, duration = 8) => ({ id, name: "Vox (frozen)", duration, channels: 2, rate: 48000, at });
const withFx = () => {
  let s = oneClip();
  s = setTrack(s, first(s).id, { inserts: [{ id: "i1", type: "eq", on: true }, { id: "i2", type: "reverb", on: true }] });
  return s;
};

test("a Consolidate covers the clips that touch the range, and how far they reach", () => {
  let s = withSource(newSession("p"), "s1", 10);
  s = addRegion(s, first(s).id, { src: "s1", at: 0, name: "a" });
  s = addRegion(s, first(s).id, { src: "s1", at: 20, name: "b" });
  const id = first(s).id;
  assert.deepEqual(consolidateSpan(s, id), { ids: regionsOf(first(s)).map((r) => r.id), start: 0, end: 30 });
  const part = consolidateSpan(s, id, { from: 15, to: 25 });
  assert.equal(part.ids.length, 1);
  assert.equal(part.start, 20);
  assert.equal(consolidateSpan(s, id, { from: 12, to: 18 }), null);
  assert.equal(consolidateSpan(s, "nope"), null);
});

test("Consolidate replaces the clips with one made from the render, in the take that was playing", () => {
  let s = withSource(newSession("p"), "s1", 10);
  s = addRegion(s, first(s).id, { src: "s1", at: 0, name: "a" });
  s = addRegion(s, first(s).id, { src: "s1", at: 12, name: "b" });
  const id = first(s).id, span = consolidateSpan(s, id);
  const out = consolidateRegions(s, id, span.ids, { id: "c1", name: "Audio 1 (consolidated)", duration: 22, channels: 2, rate: 48000, at: span.start });
  const rs = regionsOf(first(out));
  assert.equal(rs.length, 1);
  assert.deepEqual([rs[0].src, rs[0].at, rs[0].in, rs[0].out, rs[0].gain], ["c1", 0, 0, 22, 0]);
  assert.equal("s1" in out.sources, false);                 // the recording nothing points at any more is dropped
  assert.equal(consolidateRegions(s, id, ["nope"], { id: "c2", name: "x", duration: 1, at: 0 }), s);
});

test("Freeze prints to a new take, sets the effects aside, and Unfreeze puts everything back exactly", () => {
  const s = withFx();
  const id = first(s).id, before = JSON.parse(JSON.stringify(first(s)));
  const frozen = freezeTrack(s, id, rendered());
  const t = first(frozen);
  assert.equal(t.playlists.length, 2);
  assert.equal(playlistOf(t).name, "Frozen");
  assert.equal(regionsOf(t).length, 1);
  assert.equal(regionsOf(t)[0].src, "r1");
  assert.deepEqual(t.inserts, []);                           // nothing is processed twice
  assert.equal(t.frozen.inserts.length, 2);
  const thawed = first(unfreezeTrack(frozen, id));
  assert.deepEqual(thawed.inserts, before.inserts);
  assert.deepEqual(thawed.playlists, before.playlists);
  assert.equal(thawed.active, before.active);
  assert.equal("frozen" in thawed, false);
  assert.equal("r1" in unfreezeTrack(frozen, id).sources, false);   // the printed copy goes with it
});

test("a frozen track cannot be armed or frozen again, and an empty one cannot be frozen", () => {
  let s = withFx();
  const id = first(s).id;
  s = freezeTrack(s, id, rendered());
  assert.equal(first(armTrack(s, id)).armed, false);
  assert.equal(first(setTrack(s, id, { armed: true })).armed, false);
  assert.equal(freezeTrack(s, id, rendered("r2")), s);
  const empty = newSession("p");
  assert.equal(freezeTrack(empty, first(empty).id, rendered()), empty);
});

test("Unfreeze keeps an effect added while frozen, after the originals", () => {
  const base = withFx();
  const id = first(base).id;
  let s = freezeTrack(base, id, rendered());
  s = setTrack(s, id, { inserts: [{ id: "i9", type: "comp", on: true }] });
  assert.deepEqual(first(unfreezeTrack(s, id)).inserts.map((i) => i.id), ["i1", "i2", "i9"]);
});

test("Commit keeps the print for good: not frozen, effects gone from the track, the old take kept as Before commit", () => {
  let s = withFx();
  const id = first(s).id;
  s = commitTrack(freezeTrack(s, id, rendered()), id);
  const t = first(s);
  assert.equal("frozen" in t, false);
  assert.equal(playlistOf(t).name, "Frozen");
  assert.deepEqual(t.inserts, []);
  assert.ok(t.playlists.some((p) => p.name === "Before commit"));
  assert.equal(commitTrack(s, id), s);                       // nothing frozen, nothing to commit
  assert.equal(unfreezeTrack(s, id), s);
});

test("a freeze survives a reload only while both takes it names exist", () => {
  const base = withFx();
  const s = freezeTrack(base, first(base).id, rendered());
  const back = cleanSession(JSON.parse(JSON.stringify(s)));
  assert.equal(back.tracks[0].frozen.inserts.length, 2);
  const broken = JSON.parse(JSON.stringify(s));
  broken.tracks[0].playlists = broken.tracks[0].playlists.filter((p) => p.name !== "Frozen");
  assert.equal("frozen" in cleanSession(broken).tracks[0], false);
});

test("crossfade: a cut is opened out on both sides by the length asked and both clips fade over it", () => {
  let s = withSource(newSession(), "s1", 10);
  s = addRegion(s, first(s).id, { src: "s1", at: 0 });
  s = splitRegion(s, regions(s)[0].id, 4);
  const [a, b] = regions(s);
  const out = crossfadeRegions(s, a.id, { length: 0.1 });
  assert.equal(out.made, true);
  assert.ok(Math.abs(out.length - 0.1) < 1e-9);
  const [A, B] = regions(out.session);
  assert.ok(Math.abs(A.out - 4.05) < 1e-9 && Math.abs(B.at - 3.95) < 1e-9 && Math.abs(B.in - 3.95) < 1e-9);
  assert.ok(Math.abs(endOf(A) - B.at - 0.1) < 1e-9);
  assert.equal(A.curve, "power"); assert.equal(B.curve, "power");
  assert.ok(Math.abs(A.fadeOut - 0.1) < 1e-9 && Math.abs(B.fadeIn - 0.1) < 1e-9);
  // the same from either clip, and linear leaves no curve mark
  const lin = crossfadeRegions(s, b.id, { length: 0.1, curve: "linear" });
  assert.equal(lin.made, true); assert.equal(regions(lin.session)[0].curve, undefined);
});

test("crossfade only reaches as far as the recording goes, and says why when it cannot", () => {
  let s = withSource(newSession(), "s1", 4);
  s = addRegion(s, first(s).id, { src: "s1", at: 0 });
  s = splitRegion(s, regions(s)[0].id, 2);
  const [a] = regions(s);
  const out = crossfadeRegions(s, a.id, { length: 1 });
  assert.equal(out.made, true);
  assert.ok(out.length <= 1 + 1e-9 && out.length > 0);
  assert.ok(regions(out.session).every((r) => r.in >= 0 && r.out <= 4 + 1e-9));
  let lone = withSource(newSession());
  lone = addRegion(lone, first(lone).id, { src: "s1", at: 0 });
  assert.equal(crossfadeRegions(lone, regions(lone)[0].id).why, "alone");
  assert.equal(crossfadeRegions(lone, "nope").why, "gone");
  assert.equal(crossfadeRegions(setSession(s, { editMode: "shuffle" }), a.id).why, "shuffle");
});

test("a crossfade survives a save and reopen", () => {
  let s = withSource(newSession(), "s1", 10);
  s = addRegion(s, first(s).id, { src: "s1", at: 0 });
  s = splitRegion(s, regions(s)[0].id, 4);
  const out = crossfadeRegions(s, regions(s)[0].id, { length: 0.1 }).session;
  assert.deepEqual(cleanSession(JSON.parse(JSON.stringify(out))).tracks[0].playlists[0].regions.map((r) => r.curve), ["power", "power"]);
});

test("ripple delete takes the stretch out, trims what crosses it and closes the gap on every track", () => {
  let s = withSource(newSession(), "s1", 10);
  s = addTrack(s, "Two");
  s = addRegion(s, s.tracks[0].id, { src: "s1", at: 0 });      // 0..10
  s = addRegion(s, s.tracks[1].id, { src: "s1", at: 6 });      // 6..16
  const out = rippleDelete(s, { from: 2, to: 5 });
  assert.ok(Math.abs(out.length - 3) < 1e-9);
  const t0 = regionsOf(out.session.tracks[0]);
  assert.equal(t0.length, 2);
  assert.deepEqual([t0[0].at, t0[0].in, t0[0].out], [0, 0, 2]);
  assert.deepEqual([t0[1].at, t0[1].in, t0[1].out], [2, 5, 10]);          // the rest, moved up to meet it
  assert.deepEqual(regionsOf(out.session.tracks[1]).map((r) => r.at), [3]);   // after the stretch: 3 s earlier
});

test("ripple delete can be limited to one track and moves markers, sections and automation with it", () => {
  let s = withSource(newSession(), "s1", 10);
  s = addTrack(s, "Two");
  s = addRegion(s, s.tracks[0].id, { src: "s1", at: 8 });
  s = addRegion(s, s.tracks[1].id, { src: "s1", at: 8 });
  s = { ...s, markers: [{ id: "m1", t: 9, name: "x" }, { id: "m2", t: 3, name: "in" }], sections: [{ id: "a", name: "A", start: 6, end: 12 }],
    tracks: s.tracks.map((t, i) => (i ? t : { ...t, auto: { volume: { on: true, points: [{ t: 3, v: 0 }, { t: 7, v: -6 }] } } })) };
  const out = rippleDelete(s, { from: 2, to: 5, trackIds: [s.tracks[0].id] });
  assert.equal(regionsOf(out.session.tracks[0])[0].at, 5);
  assert.equal(regionsOf(out.session.tracks[1])[0].at, 8);                 // the other track did not move
  assert.deepEqual(out.session.markers.map((m) => m.t), [6, 2]);
  assert.deepEqual([out.session.sections[0].start, out.session.sections[0].end], [3, 9]);
  assert.deepEqual(out.session.tracks[0].auto.volume.points.map((p) => p.t), [4]);   // the point inside the stretch went
  assert.equal(rippleDelete(s, { from: 3, to: 3 }).made, false);
});
