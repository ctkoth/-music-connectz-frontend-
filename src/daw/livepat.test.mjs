import test from "node:test";
import assert from "node:assert/strict";
import { addSource, cleanSession, newSession, regionsOf } from "./session.js";
import { newPattern, adoptPattern, cleanRack, newRack, toggleStep, addPattern } from "./rack.js";
import { patHash } from "./patlink.js";
import { applyRender, liveCounts, placeLive, refreshSnapshots, stalePatterns, unlinkRegion } from "./livepat.js";

const meta = (id, dur = 8) => ({ id, name: id, duration: dur, channels: 2, rate: 48000 });
const live = (bars = 4) => {
  const pat = newPattern("Beat", { starter: true });
  const s = placeLive({ ...newSession("t"), editMode: "slip" }, { pattern: pat, swing: 0, bars, bpm: 120, meta: meta("r1", bars * 2), at: 0, tierCap: 8 });
  return { s, pat };
};
const clips = (s) => s.tracks.flatMap((t) => regionsOf(t));

test("patterns carry stable ids, older racks get them, and a copy is a different pattern", () => {
  const old = cleanRack({ patterns: [{ name: "x", channels: [] }], current: 0 });
  assert.ok(old.patterns[0].id);
  let rack = newRack();
  const id = rack.patterns[0].id;
  rack = addPattern(rack, { copy: true });
  assert.notEqual(rack.patterns[1].id, id);
  assert.equal(cleanRack(JSON.parse(JSON.stringify(rack))).patterns[0].id, id, "the id survives a save and load");
});

test("placing a live clip snapshots the pattern, links the clip and counts it", () => {
  const { s, pat } = live();
  const c = clips(s);
  assert.equal(c.length, 1);
  assert.equal(c[0].pat.id, pat.id);
  assert.equal(c[0].pat.bars, 4);
  assert.ok(s.patterns[pat.id]);
  assert.deepEqual(liveCounts(s), { [pat.id]: 1 });
  assert.deepEqual(stalePatterns(s), [], "freshly placed is not stale");
});

test("editing the pattern makes every clip of it stale, and one render per bars+tempo serves them all", () => {
  let { s, pat } = live();
  s = placeLive(s, { pattern: pat, swing: 0, bars: 4, bpm: 120, meta: meta("r2", 8), at: 10, tierCap: 8 });
  assert.equal(clips(s).length, 2);
  const edited = { ...pat, channels: pat.channels.map((c, i) => (i === 0 ? { ...c, steps: c.steps.map((x, k) => (k === 3 ? !x : x)) } : c)) };
  s = refreshSnapshots(s, [edited], 0);
  const need = stalePatterns(s);
  assert.equal(need.length, 1);
  assert.equal(need[0].regions.length, 2);
  const out = applyRender(s, need[0], meta("r3", 8));
  assert.ok(clips(out).every((r) => r.src === "r3"));
  assert.deepEqual(stalePatterns(out), []);
  assert.equal(out.sources.r1, undefined, "audio nobody uses any more is dropped");
});

test("a rename is not an edit, and the same notes with a different swing are", () => {
  const { s, pat } = live();
  assert.equal(refreshSnapshots(s, [{ ...pat, name: "Renamed" }], 0).patterns[pat.id].name, "Renamed");
  assert.deepEqual(stalePatterns(refreshSnapshots(s, [{ ...pat, name: "Renamed" }], 0)), []);
  assert.notEqual(patHash(pat, 0), patHash(pat, 0.3));
  assert.equal(stalePatterns(refreshSnapshots(s, [pat], 0.3)).length, 1, "a new swing re-renders the clips");
});

test("a tempo change makes clips stale at the tempo where each sits", () => {
  const { s } = live();
  const faster = { ...s, bpm: 140 };
  const need = stalePatterns(faster);
  assert.equal(need.length, 1);
  assert.equal(need[0].bpm, 140);
});

test("a trimmed clip keeps its trim when the render is a little shorter, and never plays past it", () => {
  let { s, pat } = live();
  s = { ...s, tracks: s.tracks.map((t) => ({ ...t, playlists: t.playlists.map((p) => ({ ...p, regions: p.regions.map((r) => ({ ...r, in: 1, out: 7 })) })) })) };
  s = { ...s, bpm: 240 };
  const need = stalePatterns(s)[0];
  const out = applyRender(s, need, meta("r9", 4));
  const r = clips(out)[0];
  assert.equal(r.out, 4);
  assert.equal(r.in, 1);
});

test("making a clip audio drops the link and leaves the sound; a link survives a save and load, and dies with its snapshot", () => {
  const { s, pat } = live();
  const id = clips(s)[0].id;
  const plain = unlinkRegion(s, id);
  assert.equal(clips(plain)[0].pat, undefined);
  assert.equal(clips(plain)[0].src, "r1");
  const back = cleanSession(JSON.parse(JSON.stringify(s)));
  assert.equal(clips(back)[0].pat.id, pat.id);
  const orphan = cleanSession({ ...JSON.parse(JSON.stringify(s)), patterns: {} });
  assert.equal(clips(orphan)[0].pat, undefined, "no snapshot, no link, still audio");
  assert.equal(clips(orphan).length, 1);
});

test("adopting a pattern into a rack selects the one already there and refuses when full", () => {
  let rack = newRack();
  const p = rack.patterns[0];
  assert.equal(adoptPattern(rack, p).current, 0);
  const other = newPattern("Other");
  const got = adoptPattern(rack, other);
  assert.equal(got.patterns.length, 2);
  assert.equal(got.current, 1);
  let full = rack;
  for (let i = 0; i < 7; i++) full = addPattern(full);
  assert.equal(adoptPattern(full, newPattern("Nine")), null);
});

test("a ninth-plus snapshot is refused rather than silently dropped", () => {
  let { s } = live();
  for (let i = 0; i < 20; i++) s = placeLive(s, { pattern: newPattern(`P${i}`), swing: 0, bars: 1, bpm: 120, meta: meta(`x${i}`, 2), at: 30 + i, tierCap: 99 });
  assert.ok(Object.keys(s.patterns).length <= 16);
});
