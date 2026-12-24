import test from "node:test";
import assert from "node:assert/strict";
import { clipStart, wavBytes, genreClip, SEND_WHOLE_MAX } from "./genreClip.js";

test("the clip starts a third in and never runs off the end", () => {
  assert.equal(clipStart(30), 0);
  assert.equal(clipStart(180), 60);
  assert.equal(clipStart(50), 5);
});

test("the wav header matches its samples", () => {
  const b = wavBytes(new Float32Array([0, 1, -1]), 16000);
  const v = new DataView(b.buffer);
  assert.equal(b.length, 50);
  assert.equal(String.fromCharCode(...b.slice(0, 4)), "RIFF");
  assert.equal(v.getUint32(40, true), 6);
  assert.equal(v.getInt16(46, true), 32767);
  assert.equal(v.getInt16(48, true), -32768);
});

test("with no way to decode, a small file goes whole and a big one not at all", async () => {
  const small = { size: 10 };
  assert.equal(await genreClip(small), small);
  assert.equal(await genreClip({ size: SEND_WHOLE_MAX + 1 }), null);
  assert.equal(await genreClip(null), null);
});
