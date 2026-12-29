import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { PERSONA_SKILLS } from "./personaSkills.js";
import { DRAWN, groupArt, groupOfSkill, slugOf } from "./skillGroupArt.js";

const groups = new Set(Object.values(PERSONA_SKILLS).flatMap((t) => Object.keys(t)).map(slugOf));
const files = readdirSync(new URL("../public/skill-icons/", import.meta.url)).map((f) => f.replace(/\.jpg$/, "")).sort();

test("the list, the files and the real groups agree, so no picture is missing or never drawn", () => {
  assert.deepEqual([...DRAWN].sort(), files);
  for (const s of DRAWN) assert.ok(groups.has(s), `${s} is not a skill group`);
});

test("a group with no art says so instead of naming a file that is not there", () => {
  assert.equal(groupArt("TV/Film Genres"), "/skill-icons/tv-film-genres.jpg");
  assert.equal(groupArt("Something New"), null);
});

test("a skill finds its group", () => {
  assert.equal(groupOfSkill({ A: { x: "X" }, B: { y: "Y" } }, "y"), "B");
  assert.equal(groupOfSkill({ A: { x: "X" } }, "z"), null);
});

test("every skill group has a picture; a new group has to bring one or this says which is missing", () => {
  assert.deepEqual([...groups].filter((g) => !DRAWN.has(g)), []);
});
