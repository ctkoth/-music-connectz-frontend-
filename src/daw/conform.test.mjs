// Beat Detective's Conform, VCA masters and the solo modes — the model only (session.js). The engine wiring is driven in a browser.
import test from "node:test";
import assert from "node:assert/strict";
import {
  addRegion, addSource, cleanSession, conformRegion, endOf, faderDb, listening, newSession, regionsOf, setSession, setTrack, setVca,
  vcaDb, vcaGroups, CONFORM_XF, GROUPS,
} from "./session.js";

// 120 BPM, a 1/4 grid = 0.5 s. One 4 s clip from 0 s of a 10 s recording.
const base = () => {
  let s = setSession(newSession(), { bpm: 120, grid: "1/4", editMode: "slip" });
  s = addSource(s, { id: "d", name: "Drums", duration: 10 });
  s = addRegion(s, s.tracks[0].id, { src: "d", at: 0 });
  const r = regionsOf(s.tracks[0])[0];
  return setTrack({ ...s, tracks: s.tracks.map((t) => ({ ...t, playlists: t.playlists.map((p) => ({ ...p, regions: p.regions.map((x) => ({ ...x, out: 4 })) })) })) }, s.tracks[0].id, {});
};
const clipId = (s) => regionsOf(s.tracks[0])[0].id;
const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

test("conform at 100% puts every hit ON the grid, and the attack is never inside a fade", () => {
  const s = base();
  const out = conformRegion(s, clipId(s), [0.52, 1.03, 1.47]);
  assert.equal(out.made, true);
  assert.equal(out.moved, 3);
  const rs = regionsOf(out.session.tracks[0]);
  assert.equal(rs.length, 4);
  // Each later piece starts xf before its line and fades in over exactly that, so the hit lands on the line at full level.
  for (const [i, line] of [[1, 0.5], [2, 1.0], [3, 1.5]]) {
    assert.ok(near(rs[i].at + rs[i].fadeIn, line), `piece ${i} hit at ${rs[i].at + rs[i].fadeIn}`);
    assert.ok(near(rs[i].fadeIn, CONFORM_XF));
  }
  assert.ok(near(out.maxShift, 0.03));
});

test("strength 50% moves each hit half way, and keeps the clip's start", () => {
  const s = base();
  const out = conformRegion(s, clipId(s), [0.6], { strength: 0.5 });
  const rs = regionsOf(out.session.tracks[0]);
  assert.equal(rs[0].at, 0);
  assert.ok(near(rs[1].at + rs[1].fadeIn, 0.55));
});

test("the pieces join with a crossfade where they meet, and the source under each hit is the hit", () => {
  const s = base();
  const out = conformRegion(s, clipId(s), [1.03]);
  const [a, b] = regionsOf(out.session.tracks[0]);
  assert.ok(near(endOf(a), 1.0), "the piece before runs on to meet the moved hit");
  assert.ok(near(a.fadeOut, CONFORM_XF));
  assert.ok(near(b.in + b.fadeIn, 1.03), "the second piece's full-level point is the hit in the recording");
});

test("a widened gap is never filled with the next hit (no flam)", () => {
  const s = base();
  // Hit at 0.9 pulled back to 1.0 later? No: 0.9 -> 1.0 moves it LATER, widening the gap before it by 0.1 s.
  const out = conformRegion(s, clipId(s), [0.3, 0.9]);
  const rs = regionsOf(out.session.tracks[0]);
  // Piece 1 starts at the 0.3 hit (moved to 0.5); its recording stops at the next hit (0.9 in the source) — never past it.
  assert.ok(rs[1].out <= 0.9 + 1e-9);
  // Every piece's recording ends at or before the next piece's hit in the recording.
  for (let i = 0; i + 1 < rs.length; i++) assert.ok(rs[i].out <= rs[i + 1].in + rs[i + 1].fadeIn + 1e-9);
});

test("hits already on the grid move nothing and are not an edit; Shuffle is refused", () => {
  const s = base();
  assert.equal(conformRegion(s, clipId(s), [0.5, 1.0]).why, "on-grid");
  assert.equal(conformRegion(s, clipId(s), []).why, "no-hits");
  assert.equal(conformRegion(setSession(s, { editMode: "shuffle" }), clipId(s), [0.6]).why, "shuffle");
  assert.equal(conformRegion(s, "nope", [0.6]).why, "gone");
});

test("exclude leaves hits already close to the line alone", () => {
  const s = base();
  const out = conformRegion(s, clipId(s), [0.51, 1.2], { exclude: 0.1 });   // 10% of a 0.5 s step = 50 ms
  assert.equal(out.moved, 1);
  assert.equal(out.kept, 1);
});

test("a hit is never moved across the one before it", () => {
  const s = base();
  // 0.74 rounds to 0.5, 0.76 rounds to 1.0: fine. 0.74 and 0.749 would both want 0.5 — the second keeps its place.
  const out = conformRegion(s, clipId(s), [0.74, 0.76]);
  const rs = regionsOf(out.session.tracks[0]);
  const hitsAt = rs.slice(1).map((r) => r.at + r.fadeIn);
  for (let i = 1; i < hitsAt.length; i++) assert.ok(hitsAt[i] > hitsAt[i - 1]);
});

test("a VCA moves its group's faders by the same dB and nothing else", () => {
  let s = base();
  s = { ...s, tracks: [...s.tracks, { ...s.tracks[0], id: "t2", name: "Two", playlists: [{ id: "p2", name: "Take", regions: [] }] }] };
  s = setTrack(setTrack(s, s.tracks[0].id, { group: "A", gain: -3 }), "t2", { gain: 2 });
  s = setVca(s, "A", 4);
  assert.equal(faderDb(s, s.tracks[0]), 1);
  assert.equal(faderDb(s, s.tracks[1]), 2, "a track in no group is untouched");
  assert.equal(vcaDb(s, s.tracks[1]), 0);
  assert.deepEqual(vcaGroups(s), ["A"]);
  assert.equal(setVca(s, "Z", 3), s, "only real groups");
  assert.deepEqual(setVca(s, "A", 0).vca, {}, "a VCA at 0 stores nothing");
});

test("VCA and the solo mode survive a save and are cleaned", () => {
  const s = cleanSession({ ...base(), vca: { A: 99, B: "x", Q: 3, C: -2.34 }, soloMode: "pfl" });
  assert.deepEqual(s.vca, { A: 12, C: -2.3 });
  assert.equal(s.soloMode, "pfl");
  assert.equal(cleanSession({ ...base(), soloMode: "loud" }).soloMode, "sip");
  assert.ok(GROUPS.length === 4);
});

test("AFL and PFL take only the soloed tracks off to the speakers; In place and no solo are the mix", () => {
  let s = base();
  s = { ...s, tracks: [...s.tracks, { ...s.tracks[0], id: "t2", solo: false }] };
  assert.equal(listening(setSession(s, { soloMode: "afl" })), null, "nothing soloed: the mix");
  s = setTrack(s, s.tracks[0].id, { solo: true });
  assert.equal(listening(s), null, "In place is the mix");
  const l = listening(setSession(s, { soloMode: "pfl" }));
  assert.equal(l.mode, "pfl");
  assert.deepEqual([...l.ids], [s.tracks[0].id]);
});
