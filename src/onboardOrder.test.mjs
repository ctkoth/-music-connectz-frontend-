import test from "node:test";
import assert from "node:assert/strict";
import { coreDone, firstCoach, nextStep, ordered, ORDER } from "./onboardOrder.js";
import { moves } from "./nextMove.js";

test("Settings, ZodiacZ, PersonaZ, PersonalitieZ, SkillZ, PostZ, in that order, and the bar on every page walks the same path", () => {
  const six = ["settings", "birthday", "profile", "type", "skills", "post"];
  assert.deepEqual(ORDER.slice(0, 6), six);
  assert.deepEqual(ordered([...ORDER].reverse().map((key) => ({ key }))).map((s) => s.key), ORDER);
  const bar = moves({ progress: {} }).map((m) => m.key);
  assert.deepEqual(bar, ORDER.filter((k) => bar.includes(k)));
  assert.deepEqual(bar.slice(0, 6), six);
});

test("one next step: the first not done", () => {
  assert.equal(nextStep([{ key: "post", done: false }, { key: "score", done: true }]).key, "post");
  assert.equal(nextStep([{ key: "score", done: true }]), null);
});

test("the bonus asks for the score, a post and ratings — not paperwork", () => {
  const s = (o) => ["score", "post", "rate", "birthday"].map((k) => ({ key: k, done: !!o[k] }));
  assert.ok(coreDone(s({ score: 1, post: 1, rate: 1 })));
  assert.ok(!coreDone(s({ score: 1, post: 1, birthday: 1 })));
});

test("the first score opens the coach they tried, else one they picked, else SingZ", () => {
  assert.equal(firstCoach({ trialApp: "rapz" }), "rapz");
  assert.equal(firstCoach({ seeds: ["postz", "drumz"] }), "drumz");
  assert.equal(firstCoach({ trialApp: "nonsense" }), "singz");
  assert.equal(firstCoach({ personas: [{ key: "producer" }, { key: "band", name: "Band" }] }), "songz");
  assert.equal(firstCoach({ personas: ["🎸 Band"] }), "songz");
  assert.equal(firstCoach({ trialApp: "rapz", personas: [{ key: "band" }] }), "rapz");
  assert.equal(firstCoach({ personas: null }), "singz");
});
