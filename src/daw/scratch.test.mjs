import test from "node:test";
import assert from "node:assert/strict";
import { newSession, addSource, addRegion, cleanSession, pruneSources, removeTrack } from "./session.js";
import { appendSection } from "./arranger.js";
import { savePad, openPad, isOpen, padsOf, deletePad, renamePad, MAX_PADS } from "./scratch.js";

function song() {
  let s = newSession("t"); const id = s.tracks[0].id;
  s = addSource(s, { id: "src", name: "take", duration: 30, channels: 2, rate: 48000 });
  s = addRegion(s, id, { src: "src", at: 0, name: "take" });
  return appendSection(appendSection(s, "Verse", 4), "Chorus", 4);
}
test("a pad keeps the arrangement and opening another keeps what was there", () => {
  let s = savePad(song(), "Original");
  const orig = s.sections.map((x) => x.name);
  s = { ...s, sections: [...s.sections].reverse() };                    // try an idea in the live arrangement
  const pad = padsOf(s)[0];
  const r = openPad(s, pad.id);
  assert.deepEqual(r.session.sections.map((x) => x.name), orig);
  assert.ok(r.kept && padsOf(r.session).length === 2, "the idea being left is kept as a pad");
  assert.ok(isOpen(r.session, pad));
});
test("opening the pad that is already open changes nothing and keeps nothing", () => {
  const s = savePad(song(), "A");
  const r = openPad(s, padsOf(s)[0].id);
  assert.equal(r.session, s); assert.equal(r.kept, false);
});
test("an arrangement a pad already holds is not kept twice", () => {
  let s = savePad(song(), "A");
  s = { ...s, sections: [...s.sections].reverse() }; s = savePad(s, "B");            // both arrangements are on pads
  const r = openPad(s, padsOf(s)[0].id);
  assert.equal(r.kept, false); assert.equal(padsOf(r.session).length, 2);
});
test("pads are bounded, renamed and deleted", () => {
  let s = song();
  for (let i = 0; i < MAX_PADS; i++) s = savePad(s);
  assert.equal(savePad(s), null);
  s = renamePad(s, padsOf(s)[0].id, "Wild"); assert.equal(padsOf(s)[0].name, "Wild");
  s = deletePad(s, padsOf(s)[0].id); assert.equal(padsOf(s).length, MAX_PADS - 1);
});
test("sound used only by a pad is not pruned, and pads survive a reload", () => {
  let s = savePad(song(), "A");
  s = removeTrack(s, s.tracks[0].id) ; s = s.tracks.length ? s : s;
  s = pruneSources(s);
  assert.ok(s.sources.src, "the pad still plays it");
  const back = cleanSession(JSON.parse(JSON.stringify(savePad(song(), "A"))));
  assert.equal(padsOf(back).length, 1);
});
