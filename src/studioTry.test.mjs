import test from "node:test";
import assert from "node:assert/strict";
import { cleanSession } from "./daw/session.js";
import { RAP_BEATS } from "./rapBeats.js";
import { TRY_CHAINS, takeBars, takeLength, trySession, withChain } from "./studioTry.js";

const v = { id: "v", duration: 10, channels: 1, rate: 48000, m: { lufs: -30, bright: 0, widthDb: -99 } }, b = { id: "b", duration: 14, channels: 2, rate: 48000, m: { lufs: -10, bright: 0, widthDb: -8 } };

test("a take is whole bars, about fourteen seconds on every beat", () => {
  for (const x of RAP_BEATS) { assert.equal(takeBars(x.bpm) % 2, 0); assert.ok(takeLength(x.bpm) >= 10 && takeLength(x.bpm) <= 18, x.key); }
});
test("the take is a real session: voice on its own track with its chain, the beat under it, and it opens again as it was", () => {
  const s = cleanSession(JSON.parse(JSON.stringify(trySession({ beat: b, voice: v, bpm: 90, chain: "rap_upfront" }))));
  assert.deepEqual(s.tracks.map((t) => t.name), ["Lead vocal", "Beat"]); assert.ok(s.tracks[0].inserts.length > 1); assert.equal(s.tracks[1].inserts.length, 0);
  assert.equal(s.tracks[1].gain, -21); assert.equal(s.tracks[0].gain, 0); assert.equal(s.bpm, 90); assert.equal(s.tracks[1].playlists[0].regions[0].out, 14);
  assert.equal(withChain(s, "").tracks[0].inserts.length, 0); assert.equal(TRY_CHAINS.length, 6); assert.ok(TRY_CHAINS.some((c) => !c.statz) && TRY_CHAINS.some((c) => c.statz));
});
test("a take with no beat is just the voice", () => { const s = trySession({ beat: null, voice: v, bpm: 90 }); assert.equal(s.tracks.length, 1); assert.equal(s.tracks[0].gain, 0); });
