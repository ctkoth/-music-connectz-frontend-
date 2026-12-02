import test from "node:test";
import assert from "node:assert/strict";
import { MIX_COACH, coachOptions, storageLine } from "./sendToCoach.js";

test("the mix coach leads, and stands alone when the list could not be read", () => {
  const list = coachOptions([{ app_key: "singz", label: "SingZ" }, { app_key: "producez", label: "ProduceZ" }, { app_key: "rapz", label: "RapZ" }]);
  assert.deepEqual(list.map((c) => c.app_key), ["producez", "singz", "rapz"]);
  assert.deepEqual(coachOptions(null).map((c) => c.app_key), [MIX_COACH]);
  assert.deepEqual(coachOptions([{ app_key: "x" }]).map((c) => c.app_key), [MIX_COACH]);
});

test("the storage it uses is said before the press: real, estimated, or none", () => {
  assert.equal(storageLine({ reuse: true, mb: 4.25 }), "−4.3 MB of your storage");
  assert.equal(storageLine({ reuse: false, mb: 4.25 }), "≈ −4.3 MB of your storage");
  assert.equal(storageLine({ reuse: true, savedAlready: true, mb: 4 }), "already in FileZ, uses no more storage");
  assert.equal(storageLine({ reuse: false, mb: NaN }), "≈ −? MB of your storage");
});
