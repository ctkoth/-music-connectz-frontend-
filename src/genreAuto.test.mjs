import test from "node:test";
import assert from "node:assert/strict";
import { autoLabel, autoLine } from "./genreAuto.js";

test("the option says what it heard, and nothing it didn't", () => {
  assert.equal(autoLabel(), "✨ Auto-detect");
  assert.equal(autoLabel({ kind: "set", genre: "Drill" }), "✨ Auto-detect: Drill");
  assert.equal(autoLabel({ kind: "unsure" }), "✨ Auto-detect");
});
test("when it can't tell, the genre that will be used is named", () => {
  assert.equal(autoLine({ kind: "unsure" }, "R&B"), "Couldn't tell the genre. It goes as R&B unless you pick one.");
  assert.match(autoLine({ kind: "failed", text: "That's today's 6 genre detections." }, "Pop"), /^That's today's 6.*goes as Pop/);
  assert.equal(autoLine({ kind: "idle" }, "Pop"), "");
});
