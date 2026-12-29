import test from "node:test";
import assert from "node:assert/strict";
import { PERSONA_SKILLS, findSkill, mergeSkills, splitLabel } from "./personaSkills.js";
import { genreGroupsFor } from "./personaGenres.js";
import { GENRES } from "./genres.js";

test("every skill tile has a name and its own emoji", () => {
  for (const [p, cats] of Object.entries(PERSONA_SKILLS)) for (const skills of Object.values(cats)) for (const l of Object.values(skills)) {
    const { name, emoji } = splitLabel(l);
    assert.ok(name && emoji !== "⭐" || l.endsWith("⭐"), `${p}: ${l}`);
  }
});

test("a skill saved by label and by key is one skill, keeping both halves", () => {
  const out = mergeSkills("indieartist", [{ name: "Trap 🏚️", periods: [{ start: "2010-01-01" }] }, { name: "trap", rate_cents: 500 }]);
  assert.deepEqual(out, [{ name: "Trap 🏚️", rate_cents: 500, periods: [{ start: "2010-01-01" }] }]);
  assert.equal(findSkill("indieartist", out, "trap"), out[0]);
});

test("a weightlifter is offered no music genre, and every offered genre has an emoji", () => {
  for (const key of Object.keys(PERSONA_SKILLS)) for (const g of genreGroupsFor(key)) for (const [n, e] of g.genres) {
    assert.ok(e, n);
    if (key === "weightlifter") assert.ok(!GENRES.includes(n), n);
  }
});
