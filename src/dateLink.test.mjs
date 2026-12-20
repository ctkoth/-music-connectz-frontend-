import test from "node:test"; import assert from "node:assert/strict";
import { dayFromHandoff } from "./calendarz.js";
test("a handed-over day picks its month and day", () => assert.deepEqual(dayFromHandoff({ day: "2026-12-24" }), { y: 2026, m: 11, key: "2026-12-24" }));
test("junk is null, never today", () => { for (const v of [undefined, {}, { day: "soon" }, { day: "2026-1-2" }]) assert.equal(dayFromHandoff(v), null); });
import { dayOnly } from "./dayOnly.js";
test("dayOnly reads a date, a local day for a full time, and refuses junk", () => {
  assert.equal(dayOnly("2026-12-24"), "2026-12-24");
  assert.equal(dayOnly("2026-13-40"), "");
  assert.equal(dayOnly("soon"), "");
  assert.match(dayOnly("2026-12-24T12:00:00"), /^2026-12-2[45]$/);
});
