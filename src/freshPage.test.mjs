import test from "node:test";
import assert from "node:assert/strict";
import { shouldRefresh } from "./freshPage.js";

test("the sign-in screen refreshes for a newer build, never over typing, and never twice for one build", () => {
  const me = { commit: "aaaaaaa" }, out = { commit: "bbbbbbb" };
  assert.equal(shouldRefresh(me, out, false, null), true);
  assert.equal(shouldRefresh(me, out, true, null), false);
  assert.equal(shouldRefresh(me, out, false, "bbbbbbb"), false);
  assert.equal(shouldRefresh(me, me, false, null), false);
  assert.equal(shouldRefresh(me, "<html>", false, null), false);
});
