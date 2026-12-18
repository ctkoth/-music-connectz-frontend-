import test from "node:test";
import assert from "node:assert/strict";
import { notesFromPitch, audioToNotes, midiOf } from "./audioToMidi.js";
import { HOP } from "./autotune.js";

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const track = (parts) => { const out = []; let t = 0; for (const [m, s] of parts) { for (let i = 0; i < Math.round(s / HOP); i++, t += HOP) out.push({ t, f: m ? hz(m) : 0 }); } return out; };

test("two notes with a rest become two notes at the right beats", () => {
  const n = notesFromPitch(track([[69, 0.5], [0, 0.25], [72, 0.5]]), { bpm: 120 });
  assert.equal(n.length, 2);
  assert.equal(n[0][0], 69); assert.equal(n[1][0], 72);
  assert.ok(Math.abs(n[0][1]) < 0.01 && Math.abs(n[0][2] - 1) < 0.1);       // 0.5 s at 120 bpm is one beat
  assert.ok(Math.abs(n[1][1] - 1.5) < 0.1);
});
test("a short wobble to another pitch does not become a note, and a tiny gap stays one note", () => {
  const n = notesFromPitch(track([[60, 0.3], [62, 0.04], [60, 0.3], [0, 0.02], [60, 0.2]]));
  assert.equal(n.length, 1);
  assert.equal(n[0][0], 60);
});
test("a note shorter than 80 ms is left out, and silence is no notes", () => {
  assert.equal(notesFromPitch(track([[64, 0.05]])).length, 0);
  assert.equal(notesFromPitch(track([[0, 1]])).length, 0);
  assert.equal(notesFromPitch([]).length, 0);
});
test("pitch rounds to the nearest semitone", () => {
  const t = track([[69, 0.3]]).map((r) => ({ ...r, f: r.f * 2 ** (30 / 1200) }));   // 30 cents sharp
  assert.equal(notesFromPitch(t)[0][0], 69);
  assert.ok(Math.abs(midiOf(440) - 69) < 1e-9);
});
test("a real sine through the detector comes back as its notes", () => {
  const rate = 24000, seg = (m, s) => Float32Array.from({ length: Math.round(rate * s) }, (_, i) => 0.5 * Math.sin((2 * Math.PI * hz(m) * i) / rate));
  const parts = [seg(57, 0.5), new Float32Array(rate * 0.2), seg(64, 0.5)];
  const x = new Float32Array(parts.reduce((a, p) => a + p.length, 0)); let o = 0; for (const p of parts) { x.set(p, o); o += p.length; }
  const r = audioToNotes([x], rate, { bpm: 120 });
  assert.deepEqual(r.notes.map((n) => n[0]), [57, 64]);
  assert.ok(r.voicedShare > 0.5);
});
