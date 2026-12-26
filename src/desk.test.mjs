import test from "node:test";
import assert from "node:assert/strict";
import { heard, listen, tell, toQuiet } from "./desk.js";

test("stations hear each other while they listen, and a late one can ask what was last said", () => {
  const got = [], off = listen("metz", (v) => got.push(v.bpm));
  tell("metz", { bpm: 96 }); off(); tell("metz", { bpm: 100 });
  assert.deepEqual(got, [96]); assert.equal(heard("metz").bpm, 100); assert.equal(heard("chordz"), undefined);
});
test("the tuner always gives up the mic; the metronome only where the song's own click takes over", () => {
  assert.deepEqual(toQuiet({ song: true }), ["tunerz", "metz"]);
  assert.deepEqual(toQuiet({ song: false }), ["tunerz"]);
});
