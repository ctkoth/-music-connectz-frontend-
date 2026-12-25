import test from "node:test";
import assert from "node:assert/strict";
import { giveProblem, houseLine } from "./houseVoice.js";

const D = { who: "Corey", voice: null, ready: 0, waiting: 3, hours: 0, gave_up: 0, why_not: "" };

test("the card says where the voice stands", () => {
  assert.match(houseLine(D), /made by AI\. 3 summaries are waiting\.$/);
  assert.match(houseLine({ ...D, waiting: 1 }), /1 summary is waiting/);
  const on = { ...D, voice: { on: true } };
  assert.equal(houseLine(on), "Nothing read yet · 3 waiting, and the reader looks every hour.");
  assert.equal(houseLine({ ...on, why_not: "not connected" }), "Nothing read yet · 3 waiting.");       // no promise it can't keep
  assert.equal(houseLine({ ...on, ready: 12, waiting: 0, hours: 1.4 }), "12 summaries read, 1.4 hours of it · none waiting.");
  assert.match(houseLine({ ...on, ready: 1, waiting: 0, gave_up: 1 }), /^1 summary read · none waiting\. 1 wouldn't read right, so the device reads it\.$/);
  assert.match(houseLine({ ...on, voice: { on: false }, ready: 2 }), /^Switched off\. 2 readings are kept/);
});

test("a clip needs a file, a sensible size and the promise that it is yours", () => {
  assert.equal(giveProblem({ file: null, mine: true, maxMb: 15 }), "Pick a clip.");
  assert.match(giveProblem({ file: { size: 16 * 1024 * 1024 }, mine: true, maxMb: 15 }), /over 15 MB/);
  assert.match(giveProblem({ file: { size: 10 }, mine: false, maxMb: 15 }), /your own voice/);
  assert.equal(giveProblem({ file: { size: 10 }, mine: true, maxMb: 15 }), "");
});
