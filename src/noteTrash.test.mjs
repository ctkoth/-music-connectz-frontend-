import test from "node:test";
import assert from "node:assert/strict";
import { countLine, deleteConfirm, excerpt, foreverConfirm, goneLine, sizeLine, versionName, versionRestoreUrl } from "./noteTrash.js";

test("the Trash says what happens before the press", () => {
  assert.match(deleteConfirm("Verse draft"), /Trash/);
  assert.match(deleteConfirm("Verse draft"), /30 days/);
  assert.match(foreverConfirm("x"), /cannot be undone/);
  assert.equal(goneLine(0), "");
  assert.match(goneLine(Date.UTC(2027, 0, 18, 12)), /^Gone on/);
});

test("versions are named by the member's label, else by who made them", () => {
  assert.equal(versionName({ label: "Before the bridge", auto: true }), "Before the bridge");
  assert.equal(versionName({ auto: true }), "Saved by itself");
  assert.equal(versionName({ auto: false }), "Saved by you");
});

test("the count states the plan's number, and unlimited says so", () => {
  assert.equal(countLine(2, 3), "2 of 3 kept");
  assert.match(countLine(5, null), /as many as you like/);
});

test("excerpt cuts long text and leaves short text whole", () => {
  assert.equal(excerpt({ text: "  hi  " }), "hi");
  assert.equal(excerpt({ text: "a".repeat(700) }).length, 601);
  assert.equal(excerpt(null), "");
});

test("sizes and urls", () => {
  assert.equal(sizeLine(500), "500 B");
  assert.equal(sizeLine(2048), "2.0 KB");
  assert.equal(versionRestoreUrl("n1", 7), "/api/economy/works/sentencez/n1/versions/7/restore/");
});
