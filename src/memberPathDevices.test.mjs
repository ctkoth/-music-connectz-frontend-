import { test } from "node:test";
import assert from "node:assert/strict";
import { deviceMark, devicesLine } from "./memberPath.js";
test("the owner reads each member's screens, most used first, and nothing where none was recorded", () => {
  assert.equal(devicesLine({ devices: ["phone", "desktop"] }), "📱 phone · 💻 computer");
  assert.equal(devicesLine({ devices: ["toaster"] }), "");
  assert.equal(devicesLine({}), "");
  assert.equal(deviceMark({ device: "tablet" }), "📲");
  assert.equal(deviceMark({ device: "" }), "");
});
