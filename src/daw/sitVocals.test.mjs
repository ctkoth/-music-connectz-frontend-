import test from "node:test";
import assert from "node:assert/strict";
import { cleanInsert } from "./plugins.js";
import { MINE, sitVocals, withMove, withoutMine } from "./sitVocals.js";
import { integratedLoudness } from "../mastering/meter.js";

const FS = 44100, N = FS * 8;
let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x3fffffff) - 1;
// Noise through a one-pole band, so a part has energy where it is told to.
const band = (lo, hi, level, on = () => 1) => { const a = 1 - Math.exp(-2 * Math.PI * hi / FS), b = 1 - Math.exp(-2 * Math.PI * lo / FS); let x = 0, y = 0; return Float32Array.from({ length: N }, (_, i) => { x += a * (rnd() - x); y += b * (x - y); return (x - y) * level * on(i / FS); }); };
const sings = (t) => (t % 2 < 1.4 ? 1 : 0), even = (id, role, ch, rest = {}) => ({ id, name: id, role, pan: 0, rate: FS, channels: [ch, ch], ...rest });
const at = (r, id) => r.moves.find((m) => m.id === id);
const lufs = (ch, g) => integratedLoudness([ch.map((v) => v * 10 ** (g / 20)), ch.map((v) => v * 10 ** (g / 20))], FS);

test("a buried voice comes up over the beat, every part by what it is, with room left for mastering", () => {
  const voice = band(300, 3500, 0.08, sings), beat = band(60, 9000, 0.9), bass = band(30, 120, 1.2), keys = band(300, 4000, 0.5);
  const r = sitVocals([even("Vox", "lead", voice), even("Beat", "beat", beat), even("808", "bass", bass), even("Keys", "instrument", keys)]);
  const L = lufs(voice, at(r, "Vox").gain);
  for (const [id, ch, under] of [["Beat", beat, 1], ["808", bass, 3], ["Keys", keys, 6]]) assert.ok(Math.abs(L - lufs(ch, at(r, id).gain) - under) < 0.3, id);
  let p = 0; for (let i = 0; i < N; i++) p = Math.max(p, Math.abs([[voice, "Vox"], [beat, "Beat"], [bass, "808"], [keys, "Keys"]].reduce((a, [c, id]) => a + c[i] * 10 ** (at(r, id).gain / 20), 0)));
  assert.ok(Math.abs(20 * Math.log10(p) + 6) < 0.3);
  assert.notEqual(at(r, "Keys").pan, 0); assert.equal(at(r, "808").pan, 0); assert.equal(at(r, "Vox").pan, 0);
  assert.ok(at(r, "Vox").why.length && at(r, "Beat").why.length);
});

test("only what covers the words is dipped, and the voice ends up clearer", () => {
  // A low, muffled voice: nearly all of it is one note under 400 Hz.
  const tone = (f, l) => Float32Array.from({ length: N }, (_, i) => l * sings(i / FS) * Math.sin((2 * Math.PI * f * i) / FS));
  const hum = tone(330, 0.3), word = tone(1250, 0.02), voice = hum.map((v, i) => v + word[i]), harsh = band(1200, 4000, 0.6), bass = band(30, 100, 1);
  const r = sitVocals([even("Lead", "lead", voice), even("Synth", "beat", harsh), even("Bass", "bass", bass)]);
  const dip = (id) => at(r, id).inserts.flatMap((x) => x.bands || []).find((b) => b.type === "peaking");
  assert.ok(dip("Synth").gain <= -1 && dip("Synth").gain >= -5); assert.equal(dip("Bass"), undefined); assert.equal(dip("Lead"), undefined);
  assert.ok(r.clear.now > r.clear.was);
  const clear = sitVocals([even("Lead", "lead", band(900, 4500, 0.5, sings)), even("Pad", "instrument", band(80, 300, 0.4))]);
  assert.ok(clear.clear.was >= 3); assert.equal(at(clear, "Pad").inserts.flatMap((x) => x.bands || []).some((b) => b.type === "peaking"), false);
});

test("a lead that jumps between loud and quiet is evened out, a steady one and one with a compressor aren't", () => {
  const jumpy = band(300, 3500, 0.4, (t) => (t % 2 < 0.7 ? 1 : t % 2 < 1.5 ? 0.15 : 0)), steady = band(300, 3500, 0.4, sings), beat = band(60, 6000, 0.4);
  const comp = (v, rest) => at(sitVocals([even("Vox", "lead", v, rest), even("Beat", "beat", beat)]), "Vox").inserts.find((x) => x.type === "comp");
  assert.ok(comp(jumpy).params.makeup > 0 && comp(jumpy).params.threshold < -6);
  assert.equal(comp(steady), undefined); assert.equal(comp(jumpy, { squeezed: true }), undefined);
});

test("what the member set stays theirs, a second pass replaces the first, and there has to be a voice", () => {
  const v = band(300, 3500, 0.3, sings), k = band(300, 4000, 0.3);
  const r = sitVocals([even("Vox", "lead", v), even("Keys", "instrument", k, { pan: 0.5, follows: true }), even("Gap", "other", new Float32Array(N))]);
  assert.equal(at(r, "Keys").pan, 0.5); assert.equal(at(r, "Keys").gain, null); assert.equal(at(r, "Gap"), undefined); assert.match(r.left[0], /Gap is silent/);
  const track = { gain: -3, pan: 0.5, inserts: [{ id: "mine", type: "reverb" }] }, once = { ...track, ...withMove(track, at(r, "Keys")) }, twice = { ...once, ...withMove(once, at(r, "Keys")) };
  assert.equal(once.gain, -3); assert.deepEqual(twice.inserts.map((x) => x.id), once.inserts.map((x) => x.id)); assert.deepEqual(withoutMine(twice).inserts, track.inserts);
  for (const x of at(r, "Vox").inserts) { const c = cleanInsert(x); assert.ok(c.id.startsWith(MINE)); if (x.bands) assert.equal(c.bands.length, x.bands.length); }
  assert.equal(sitVocals([even("Keys", "instrument", k)]), null);
});
