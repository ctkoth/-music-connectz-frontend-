import assert from "node:assert/strict";
import test from "node:test";
import { personaList } from "./personaShape.js";
import { personaSkillRows } from "./onboardSkills.js";

const PRINTED = "{'name': 'Independent Artist', 'emoji': '🎤', 'skills': []}";

test("a PersonaZ saved as printed code comes back as itself", () => {
  for (const bad of [PRINTED, { name: PRINTED, skills: [] }, { key: PRINTED, name: PRINTED, skills: [] }]) {
    const [p] = personaList([bad]);
    assert.equal(p.key, "indieartist"); assert.equal(p.name, "Independent Artist"); assert.deepEqual(p.skills, []);
    assert.equal(personaSkillRows([bad])[0].label, "🎤 Independent Artist");
  }
});

test("one cut off at the length limit still gives its name", () => {
  assert.equal(personaList([{ key: "{'name': 'Mix / Master Engineer', 'emoji': '🎛️', 'skil", name: "" }])[0].key, "mixengineer");
});

test("its skills survive, whichever side of the damage they are on", () => {
  const [p] = personaList([{ key: PRINTED, name: "{'name': 'Independent Artist', 'skills': [{'name': 'trap', 'start': '2015-01-01'}]}", skills: [{ name: "vocals", rate_cents: 500 }] }]);
  assert.deepEqual(p.skills, [{ name: "vocals", rate_cents: 500 }, { name: "trap", start: "2015-01-01" }]);
});

test("a broken copy beside a good one joins it", () => {
  const out = personaList([{ key: PRINTED, name: PRINTED, skills: [{ name: "drill" }] }, { key: "indieartist", name: "Indie Artist", skills: [{ name: "trap" }], bio: "hi" }]);
  assert.equal(out.length, 1); assert.deepEqual(out[0].skills.map((s) => s.name), ["drill", "trap"]); assert.equal(out[0].bio, "hi");
});

test("a good record, and one this site has no list for, pass through as they are", () => {
  const good = [{ key: "producer", name: "Producer", skills: [{ name: "beat_making" }], genres: ["Trap"] }, { key: "luthier", name: "Luthier", skills: [] }];
  assert.deepEqual(personaList(good), good);
  assert.deepEqual(personaList(null), []);
});
