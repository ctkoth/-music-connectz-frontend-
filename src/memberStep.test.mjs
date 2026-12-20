import test from "node:test";
import assert from "node:assert/strict";
import { stepBody } from "./memberStepCore.js";

test("downloads map to the server's file names, and unknown files are dropped", () => {
  assert.deepEqual(stepBody("download", "android"), { kind: "download", key: "apk" });
  assert.deepEqual(stepBody("download", "win"), { kind: "download", key: "exe" });
  assert.equal(stepBody("download", "mystery"), null);
});
test("tabs and joins carry a clean slug; other kinds are dropped", () => {
  assert.deepEqual(stepBody("tab", "SingZ"), { kind: "tab", key: "singz" });
  assert.deepEqual(stepBody("join", ""), { kind: "join", key: "" });
  assert.equal(stepBody("message", "x"), null);
});
