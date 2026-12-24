import test from "node:test";
import assert from "node:assert/strict";
import { trackBeats, tempoMapFrom, MIN_HITS } from "./followTempo.js";

const hitsAt = (bpmOf, bars, jitter = 0) => { const t = [0]; for (let b = 0; b < bars * 4; b++) t.push(t.at(-1) + 60 / bpmOf(b / 4) + ((b * 37) % 7 - 3) * jitter); return t; };

test("a steady player gets a steady map: one tempo, no changes", () => {
  const m = tempoMapFrom(trackBeats(hitsAt(() => 100, 12, 0.004), 98));
  assert.ok(Math.abs(m.bpm - 100) <= 1.5, `bpm ${m.bpm}`); assert.equal(m.tempos.length, 0);
});
test("a player who speeds up gets rising tempos, close to what was played", () => {
  const m = tempoMapFrom(trackBeats(hitsAt((bar) => 90 + (bar / 16) * 40, 16), 105));
  assert.ok(m.tempos.length >= 3, `changes ${m.tempos.length}`);
  assert.ok(m.tempos.every((c, i) => i === 0 || c.bpm >= m.tempos[i - 1].bpm - 1));
  assert.ok(m.tempos.at(-1).bpm > 118 && m.bpm < 96, `from ${m.bpm} to ${m.tempos.at(-1).bpm}`);
});
test("too few hits, or no start tempo, gives nothing rather than a guess", () => {
  assert.deepEqual(trackBeats([0, 1, 2], 120), []); assert.equal(trackBeats(hitsAt(() => 100, 4), 0).length, 0);
  assert.equal(tempoMapFrom([0, 0.5, 1]), null); assert.ok(MIN_HITS >= 8);
});
test("missed hits do not derail it: it keeps the pulse through a gap", () => {
  const h = hitsAt(() => 120, 12).filter((_, i) => i < 14 || i > 19);
  const m = tempoMapFrom(trackBeats(h, 120));
  assert.ok(Math.abs(m.bpm - 120) <= 2 && m.tempos.every((c) => Math.abs(c.bpm - 120) < 6));
});

import { startTempo } from "./followTempo.js";
test("the start tempo comes from the player's own gaps and folds into a playable range", () => {
  assert.ok(Math.abs(startTempo(hitsAt(() => 100, 4)) - 100) < 1);
  assert.ok(Math.abs(startTempo(hitsAt(() => 240, 8)) - 120) < 1);       // twice as fast as anyone plays: the beat is half that
  assert.ok(Math.abs(startTempo(hitsAt(() => 40, 3)) - 80) < 1);
  assert.equal(startTempo([0, 1, 2]), 0);
});
