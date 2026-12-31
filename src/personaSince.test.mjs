import assert from "node:assert/strict";
import test from "node:test";
import { bringInLine, outOfLine, personaYears, setSince } from "./personaSince.js";

const now = Date.UTC(2026, 11, 31);
const gw = { key: "ghostwriter", skills: [
  { name: "bars", rate_cents: 500, periods: [{ start: "1979-01-01", precision: "year" }] },
  { name: "hooks", start: "2015-01-01" },
  { name: "toplines" },
  { name: "storytelling", periods: [{ start: "1990-01-01", end: "1995-07-01" }, { start: "2010-01-01" }] },
] };

test("with no start of its own a persona shows its longest skill; with one, that is the number", () => {
  assert.equal(personaYears(gw, now), 47);
  assert.equal(personaYears(setSince(gw, "2006-01-01", "year"), now), 20);
  assert.equal(personaYears({ skills: [{ name: "x" }] }, now), null);
});

test("only simple dates are offered a change, and only when the member asks", () => {
  const p = setSince(gw, "2006-01-01", "year"), o = outOfLine(p);
  assert.deepEqual([o.early.map((s) => s.name), o.undated.map((s) => s.name)], [["bars"], ["toplines"]]);
  assert.deepEqual(p.skills, gw.skills);
  const done = bringInLine(p).skills, stint = { start: "2006-01-01", precision: "year" };
  assert.deepEqual(done[0], { name: "bars", rate_cents: 500, periods: [stint] });
  assert.deepEqual([done[1], done[3]], [gw.skills[1], gw.skills[3]]);
  assert.deepEqual(done[2], { name: "toplines", periods: [stint] });
  assert.deepEqual(outOfLine(bringInLine(p)), { early: [], undated: [] });
});

test("a full date is not a year, and clearing takes both away", () => {
  const p = setSince(setSince(gw, "2006-01-01", "year"), "2006-03-04", "");
  assert.equal(p.start, "2006-03-04"); assert.ok(!("precision" in p));
  assert.ok(!("start" in setSince(p, "", "")));
});
