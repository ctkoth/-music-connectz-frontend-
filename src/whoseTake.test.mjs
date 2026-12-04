import test from "node:test";
import assert from "node:assert/strict";
import { WHOSE, askWhose, whoseLine } from "./whoseTake.js";

const base = { trial: false, shell: false, uploaded: true, hasFile: true, recording: false, hasResult: false, available: true };

test("two answers, and the someone-else one says it cannot touch the best score", () => {
  assert.deepEqual(WHOSE.map((w) => w.key), ["take", "reference"]);
  assert.match(whoseLine("reference"), /best score/);
  assert.match(whoseLine("take"), /best score/);
  assert.equal(whoseLine("nope"), whoseLine("take"));
});

test("asked only for a picked file, for a member, before a result", () => {
  assert.equal(askWhose(base), true);
  assert.equal(askWhose({ ...base, uploaded: false }), false);   // recorded: it is theirs
  assert.equal(askWhose({ ...base, trial: true }), false);       // the trial is a stranger's own take
  assert.equal(askWhose({ ...base, shell: true }), false);       // shells never offer a listen
  assert.equal(askWhose({ ...base, hasFile: false }), false);
  assert.equal(askWhose({ ...base, hasResult: true }), false);
  assert.equal(askWhose({ ...base, available: false }), false);  // older server: no listen door
});
