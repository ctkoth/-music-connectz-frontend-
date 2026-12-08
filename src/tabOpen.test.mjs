import test from "node:test";
import assert from "node:assert/strict";
import { cleanSlug, shouldReport, REPORT_EVERY_MS } from "./tabOpenCore.js";

test("a tab is reported once per window", () => {
  assert.equal(shouldReport(undefined, 1000), true);
  assert.equal(shouldReport(1000, 1000 + REPORT_EVERY_MS - 1), false);
  assert.equal(shouldReport(1000, 1000 + REPORT_EVERY_MS), true);
});
test("only a plain slug is ever sent", () => {
  assert.equal(cleanSlug("SingZ"), "singz");
  assert.equal(cleanSlug("a/b"), "");
  assert.equal(cleanSlug("x".repeat(25)), "");
  assert.equal(cleanSlug(""), "");
});
