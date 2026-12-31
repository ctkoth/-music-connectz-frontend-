import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONA_SKILLS } from "./personaSkills.js";
import { ALONGSIDE, skillIdeas } from "./skillIdeas.js";

const has = (...names) => names.map((name) => ({ name }));

test("nothing added means nothing suggested", () => assert.equal(skillIdeas("indieartist", []), null));

test("ideas come from the group last tapped in and the one used beside it, never one already held", () => {
  const r = skillIdeas("producer", has("beat_making", "ableton"));
  assert.equal(r.from, "Ableton Live");
  assert.equal(r.keys.length, 6);
  assert.ok(!r.keys.includes("ableton") && !r.keys.includes("beat_making"));
  assert.ok(r.keys.some((k) => k in PERSONA_SKILLS.producer["Music DAWs"]));
  assert.ok(r.keys.some((k) => k in PERSONA_SKILLS.producer["Production Techniques"]));
  assert.ok(!r.keys.some((k) => k.startsWith("any_")));
});

test("a skill held under its label is still held", () => {
  const label = PERSONA_SKILLS.producer["Music DAWs"].ableton;
  assert.ok(!skillIdeas("producer", has("audition", label)).keys.includes("ableton"));
});

test("a skill already held under another PersonaZ is offered first, before anything is added here", () => {
  const r = skillIdeas("mixengineer", [], [{ key: "producer", skills: has("ableton") }]);
  assert.deepEqual(r, { from: "", keys: ["ableton"] });
});

test("every group named is a real one, and every group of every PersonaZ can suggest something", () => {
  const groups = new Set(Object.values(PERSONA_SKILLS).flatMap((t) => Object.keys(t)));
  for (const [a, b] of Object.entries(ALONGSIDE)) for (const g of [a, b].flat()) assert.ok(groups.has(g), g);
  for (const [p, tree] of Object.entries(PERSONA_SKILLS)) for (const g of Object.keys(tree)) {
    assert.ok(skillIdeas(p, has(Object.keys(tree[g])[1]))?.keys.length, `${p} ${g}`);
  }
});
