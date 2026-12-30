import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { PERSONA_SKILLS } from "./personaSkills.js";
import { DRAWN_SKILLS, skillArt } from "./skillArt.js";

const labels = {};
for (const tree of Object.values(PERSONA_SKILLS)) for (const group of Object.values(tree)) for (const [k, l] of Object.entries(group)) (labels[k] ??= new Set()).add(l);

test("the list and the files agree, and each picture belongs to one real skill", () => {
  const files = readdirSync(new URL("../public/skill-art/", import.meta.url)).map((f) => f.replace(/\.jpg$/, "")).sort();
  assert.deepEqual([...DRAWN_SKILLS].sort(), files);
  // A key two personas use for different things (freestyle: rap and dance) would show one the other's picture.
  for (const f of DRAWN_SKILLS) {
    const [persona, k] = f.split(".");
    if (k) assert.ok(Object.values(PERSONA_SKILLS[persona] || {}).some((g) => k in g), `${f} is not a skill`);
    else assert.equal(labels[f]?.size, 1, `${f} is not exactly one skill`);
  }
});

test("a skill finds its picture by key or by stored label; one without art gets none", () => {
  const persona = Object.keys(PERSONA_SKILLS).find((p) => PERSONA_SKILLS[p].Rapping);
  assert.equal(skillArt(persona, "trap"), "/skill-art/trap.jpg");
  assert.equal(skillArt(persona, "Trap 🏚️"), "/skill-art/trap.jpg");
  assert.equal(skillArt(persona, "any_rapping"), "/skill-art/any_rapping.jpg");
  assert.equal(skillArt("dancer", "any_performance"), "/skill-art/dancer.any_performance.jpg");
  assert.equal(skillArt("dancer", "freestyle"), "/skill-art/dancer.freestyle.jpg");
  assert.equal(skillArt(persona, "freestyle"), "/skill-art/indieartist.freestyle.jpg");
  assert.equal(skillArt("mime", "drama"), "/skill-art/mime.drama.jpg");
  assert.equal(skillArt("actor", "drama"), "/skill-art/drama.jpg");
  assert.equal(skillArt(persona, "Something typed"), null);
});
