import test from "node:test"; import assert from "node:assert/strict";
import { HOP } from "./autotune.js";
import { MIN_NOTE_MS, segment, setEdit, snapEdits, buildTargets, midiOf, freqOf, noteName, centsFromNote, describeEdits, hasEdit } from "./pitchedit.js";

// A synthetic pitch track: [{t, f}] every HOP. `parts` = [[midi, seconds], ...]; a midi of null is silence.
const mk = (parts, wob = () => 0) => { const out = []; let i = 0; for (const [m, s] of parts) for (let k = 0; k < Math.round(s / HOP); k++, i++) out.push({ t: i * HOP, f: m == null ? 0 : freqOf(m + wob(i)) }); return out; };

test("two held notes are two notes, with their own pitch to a fraction", () => {
  const n = segment(mk([[57.3, 0.5], [60, 0.5]]));
  assert.equal(n.length, 2);
  assert.ok(Math.abs(n[0].centre - 57.3) < 0.02 && Math.abs(n[1].centre - 60) < 0.02);
  assert.ok(n[0].t1 <= n[1].t0 + 0.02);
});
test("vibrato around one pitch stays one note", () => {
  const n = segment(mk([[62, 1]], (i) => 0.45 * Math.sin(i / 6)));
  assert.equal(n.length, 1);
  assert.ok(Math.abs(n[0].centre - 62) < 0.1);
});
test("a stray reading is not a note, a short blip is left alone, silence splits notes", () => {
  const t = mk([[60, 0.4]]); t[20] = { t: t[20].t, f: freqOf(72) };
  assert.equal(segment(t).length, 1);
  assert.equal(segment(mk([[60, (MIN_NOTE_MS - 30) / 1000]])).length, 0);
  assert.equal(segment(mk([[60, 0.3], [null, 0.2], [60, 0.3]])).length, 2);
});
test("a gap shorter than the bridge keeps one note", () => assert.equal(segment(mk([[60, 0.3], [null, 0.02], [60, 0.3]])).length, 1));

test("setEdit clamps, rounds and drops a note put back to as-sung", () => {
  let e = setEdit({}, 1, { shift: 30 }); assert.equal(e[1].shift, 12);
  e = setEdit(e, 1, { shift: 0.4 }); assert.equal(e[1].shift, 0.4);
  e = setEdit(e, 1, { vibrato: 5 }); assert.equal(e[1].vibrato, 2);
  e = setEdit(e, 1, { shift: 0, vibrato: 1 }); assert.deepEqual(e, {});
  assert.equal(hasEdit(undefined), false);
});
test("snapEdits moves each note to the nearest note of the key, by the amount", () => {
  const notes = segment(mk([[60.3, 0.4], [62.8, 0.4]]));
  const all = snapEdits(notes, {}, { key: 0, scale: "major", amount: 100 });
  assert.ok(Math.abs(all[notes[0].id].shift - -0.3) < 0.02);
  assert.ok(Math.abs(all[notes[1].id].shift - -0.8) < 0.02);   // 62.8 sits between D (62) and E (64): D is nearer
  const half = snapEdits(notes, {}, { key: 0, scale: "major", amount: 50 });
  assert.ok(Math.abs(half[notes[0].id].shift - -0.15) < 0.02);
  const only = snapEdits(notes, {}, { key: 0, scale: "major", ids: [notes[1].id] });
  assert.equal(only[notes[0].id], undefined);
});
test("untouched notes leave the track exactly as sung", () => {
  const track = mk([[60.3, 0.4]]); const notes = segment(track);
  assert.ok(buildTargets(track, notes, {}).every((p) => p.to === p.f));
});
test("a shift moves the middle of a note by what was asked, and silence is left alone", () => {
  const track = mk([[60, 0.5], [null, 0.1]]); const notes = segment(track);
  const t = buildTargets(track, notes, setEdit({}, notes[0].id, { shift: 2 }));
  const mid = t[Math.floor(t.length * 0.4 / 0.6 / 2)];
  assert.ok(Math.abs(midiOf(mid.to) - 62) < 0.01);
  assert.equal(t[t.length - 1].to, 0);
});
test("the move eases in at a note's edge instead of jumping", () => {
  const track = mk([[60, 0.3], [64, 0.3]]); const notes = segment(track);
  const t = buildTargets(track, notes, setEdit({}, notes[0].id, { shift: 3 }));
  const edge = notes[0].b;
  const steps = []; for (let i = edge - 4; i <= edge + 4; i++) steps.push(midiOf(t[i].to) - midiOf(t[i].f));
  assert.ok(steps[0] > steps[steps.length - 1]);                 // falling off, never a cliff
  assert.ok(steps.every((v, i) => i === 0 || v <= steps[i - 1] + 1e-6));
});
test("vibrato 0 flattens the wobble and 2 doubles it, around the note's own pitch", () => {
  const track = mk([[62, 0.8]], (i) => 0.4 * Math.sin(i / 5)); const notes = segment(track); const id = notes[0].id;
  const spread = (e) => { const t = buildTargets(track, notes, e).filter((p) => p.f > 0).slice(8, -8).map((p) => midiOf(p.to)); return Math.max(...t) - Math.min(...t); };
  const base = spread({});
  assert.ok(spread(setEdit({}, id, { vibrato: 0 })) < base * 0.25);
  assert.ok(spread(setEdit({}, id, { vibrato: 2 })) > base * 1.6);
});
test("names, cents and the sentence", () => {
  assert.equal(noteName(69), "A4"); assert.equal(noteName(60), "C4"); assert.equal(centsFromNote(60.25), 25); assert.equal(centsFromNote(59.7), -30);
  assert.equal(describeEdits([], {}), "Nothing moved yet.");
  const notes = segment(mk([[60, 0.4]]));
  assert.match(describeEdits(notes, setEdit({}, notes[0].id, { shift: 0.5 })), /1 note changed — pitch moved about 50 cents/);
});

import { analyse, renderEdit } from "./pitchedit.js";
import { detect } from "./autotune.js";
const sine = (f, s, rate = 44100) => { const x = new Float32Array(Math.round(s * rate)); for (let i = 0; i < x.length; i++) x[i] = 0.5 * Math.sin((2 * Math.PI * f * i) / rate); return x; };
test("rendering a +2 semitone edit really moves the sound by two semitones, and leaves the length alone", () => {
  const rate = 44100, x = sine(220, 0.8, rate);                        // A3 = midi 57
  const { track, notes } = analyse([x], rate);
  assert.equal(notes.length, 1);
  const out = renderEdit([x], rate, track, notes, setEdit({}, notes[0].id, { shift: 2 }))[0];
  assert.equal(out.length, x.length);
  const heard = detect([out], rate).filter((p) => p.f > 0).map((p) => midiOf(p.f)).sort((a, b) => a - b);
  const mid = heard[heard.length >> 1];
  assert.ok(Math.abs(mid - 59) < 0.15, `heard ${mid}`);
});
test("an edit set with nothing in it renders to the same pitch", () => {
  const rate = 44100, x = sine(220, 0.6, rate); const { track, notes } = analyse([x], rate);
  const out = renderEdit([x], rate, track, notes, {})[0];
  const heard = detect([out], rate).filter((p) => p.f > 0).map((p) => midiOf(p.f)).sort((a, b) => a - b);
  assert.ok(Math.abs(heard[heard.length >> 1] - 57) < 0.1);
});
