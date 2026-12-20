import test from "node:test";
import assert from "node:assert/strict";
import { fromLabel, tabsLine, downloadsLine, lost } from "./memberPath.js";

test("where somebody joined from is never guessed", () => {
  assert.equal(fromLabel({ recorded: false }), "joined before this was recorded");
  assert.equal(fromLabel({ recorded: true, joined_from: "direct" }), "joined with no tagged link");
  assert.equal(fromLabel({ recorded: true, joined_from: "ai-video" }), "joined from ai-video");
});
test("tabs and downloads read plainly", () => {
  assert.equal(tabsLine({ tabs: [] }), "has not opened a tab in this window");
  assert.match(tabsLine({ tabs: [{ app: "singz", opens: 3 }, { app: "postz", opens: 1 }] }), /singz ×3 · postz ×1/);
  assert.equal(downloadsLine({ downloads: [{ file: "apk", times: 2 }] }), "Android (.apk) ×2");
});
test("lost = joined on record and opened nothing", () => {
  const l = lost([{ recorded: true, tabs_total: 0, username: "a" }, { recorded: true, tabs_total: 2 }, { recorded: false, tabs_total: 0 }]);
  assert.deepEqual(l.map((m) => m.username), ["a"]);
});
