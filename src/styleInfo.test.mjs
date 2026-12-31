import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONA_SKILLS } from "./personaSkills.js";
import { RAP_STYLES } from "./rapStyles.js";
import { STYLE_INFO } from "./styleInfo.js";

const GROUPS = [["indieartist", "Rapping"], ["indieartist", "Singing"], ["dancer", "Dance Styles"], ["producer", "Production Techniques"]];
const keys = GROUPS.flatMap(([p, g]) => Object.keys(PERSONA_SKILLS[p][g])).filter((k) => !k.startsWith("any_"));

test("every style in these groups is described, once each, and nothing else is", () => {
  assert.deepEqual(Object.keys(STYLE_INFO).sort(), [...new Set(keys)].sort());
  assert.equal(new Set(Object.values(STYLE_INFO)).size, Object.keys(STYLE_INFO).length);
});

test("short enough to read at a glance", () => { for (const [k, v] of Object.entries(STYLE_INFO)) assert.ok(v.length <= 130 && v.endsWith("."), `${k} ${v.length}`); });

test("every style RapZ offers is one of the skills, so it has its picture and its words", () => {
  const labels = new Set(Object.values(PERSONA_SKILLS.indieartist.Rapping));
  for (const [name, s] of Object.entries(RAP_STYLES)) assert.ok(labels.has(`${name} ${s.emoji}`), name);
});
