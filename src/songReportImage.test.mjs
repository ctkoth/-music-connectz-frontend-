import test from "node:test";
import assert from "node:assert/strict";
import { fileName, wrap } from "./songReportImage.js";
import { clockSkew, timeLeft } from "./songReport.js";

const chars = (s) => s.length;

test("lines fit the width and no word is lost", () => {
  const s = "the hook lands early and the second verse keeps the pocket";
  const lines = wrap(s, 16, chars);
  assert.ok(lines.every((l) => l.length <= 16), lines.join("|"));
  assert.equal(lines.join(" "), s);
  assert.deepEqual(wrap("aa 🔒\u00a0Flow", 6, chars), ["aa", "🔒\u00a0Flow"]);
  assert.deepEqual(wrap("", 16, chars), []);
  assert.deepEqual(wrap("unbreakablelongword ok", 5, chars), ["unbreakablelongword", "ok"]);
});

test("the file says whether it is the preview", () => {
  assert.equal(fileName({ open: false, take_id: 4 }), "songz-preview-4.png");
  assert.equal(fileName({ open: true }), "songz-full-report.png");
});

test("the countdown ends at the end", () => {
  const end = "2026-01-01T08:00:00Z", at = Date.parse(end);
  assert.equal(timeLeft(end, at - 8 * 3600e3), "8h 00m 00s");
  assert.equal(timeLeft(end, at - 61e3), "1m 01s");
  assert.equal(timeLeft(end, at), "");
  assert.equal(timeLeft(end, at + 5e3), "");
});

test("a device set to the wrong time still counts to the server's end", () => {
  const server = Date.parse("2026-12-24T00:00:00Z"), device = server - 3 * 3600e3;
  const skew = clockSkew("2026-12-24T00:00:00Z", device);
  assert.equal(timeLeft("2026-12-24T08:00:00Z", device + skew), "8h 00m 00s");
  assert.equal(clockSkew(undefined, device), 0);
});
