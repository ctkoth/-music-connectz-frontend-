import test from "node:test";
import assert from "node:assert/strict";
import { decide, intentLabels, likesLine, stamp, tilt } from "./inferno.js";
test("a card needs to travel far enough sideways to be an answer, right is yes, left is no", () => {
  assert.equal(decide(89), null);
  assert.equal(decide(90), "like");
  assert.equal(decide(-90), "pass");
  assert.equal(decide(0), null);
});
test("the tilt and the stamp are bounded", () => {
  assert.equal(tilt(10000), 18);
  assert.equal(tilt(-10000), -18);
  assert.equal(stamp(45), 0.5);
  assert.equal(stamp(900), 1);
});
test("intent labels keep only what the server listed, and the likes line says when it is out", () => {
  assert.deepEqual(intentLabels(["date", "nope"], [{ key: "date", label: "A one-time date" }]).map((i) => i.label), ["A one-time date"]);
  assert.match(likesLine(0, 100), /used your 100 likes/);
  assert.equal(likesLine(7, 100), "7 likes left today");
});
