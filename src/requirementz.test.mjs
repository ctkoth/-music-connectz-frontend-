import test from "node:test";
import assert from "node:assert/strict";
import { NAME, LEAD, rankLabel, exclusiveNote, toggleGender, toggleMixLetter, addMix, removeMix, mixText, mixesOf,
  personalitySet, selectorFor, addSelector, removeSelector, selectorText } from "./requirementz.js";
import { gatesSet, rankMin, setRankMin, gatesQuery } from "./gatesQuery.js";

const AXES = [{ key: "ie" }, { key: "ns" }, { key: "tf" }, { key: "jp" }];

test("the poster's side is called RequirementZ and its cost is said first", () => {
  assert.equal(NAME, "RequirementZ");
  assert.match(LEAD, /narrows who can/);
  assert.equal(rankLabel(true), "Minimum RankZ to join");
  assert.equal(rankLabel(false), "Minimum RankZ");
});

test("both notes say the three ways a member can be out, and the one attractiveness exception", () => {
  for (const req of [true, false]) {
    const n = exclusiveNote(req);
    assert.match(n, /hides their RankZ badge/);
    assert.match(n, /opted out of being rated/);
  }
  assert.match(exclusiveNote(true), /can't join/);
  assert.match(exclusiveNote(false), /is out/);
});

test("genders toggle, and none picked is no requirement", () => {
  let g = toggleGender({}, "woman");
  g = toggleGender(g, "nonbinary");
  assert.deepEqual(g.gender, ["woman", "nonbinary"]);
  g = toggleGender(toggleGender(g, "woman"), "nonbinary");
  assert.deepEqual(g, {});
});

test("letters build mixes: letters on different axes combine, another mix is an or, pressing a letter again clears it", () => {
  let g = toggleMixLetter({}, 0, "ie", "E");
  g = toggleMixLetter(g, 0, "jp", "J");
  g = addMix(g);
  g = toggleMixLetter(g, 1, "ie", "I");
  g = toggleMixLetter(g, 1, "jp", "P");
  assert.deepEqual(g.personality, [{ ie: "E", jp: "J" }, { ie: "I", jp: "P" }]);
  assert.equal(mixText(g.personality[0], AXES), "E and J");
  assert.equal(mixText({ ie: "E" }, AXES), "all E");
  assert.equal(mixText({ ie: "I", ns: "N", tf: "F", jp: "P" }, AXES), "INFP");
  g = toggleMixLetter(g, 0, "jp", "J");
  assert.deepEqual(mixesOf(g)[0], { ie: "E" });
  g = removeMix(g, 1);
  assert.equal(g.personality.length, 1);
  assert.deepEqual(removeMix(g, 0), {});
});

test("a blank mix being built asks nothing and is not counted as a requirement", () => {
  const g = addMix({});
  assert.deepEqual(g.personality, [{}]);
  assert.equal(personalitySet(g), false);
  assert.equal(gatesSet(g), 0);
  assert.equal(gatesSet(toggleMixLetter(g, 0, "ie", "E")), 1);
});

test("a skill type can be a whole persona, a group, or one skill, several at once, and never twice", () => {
  const persona = selectorFor("indieartist");
  const group = selectorFor("indieartist", "Rapping");
  const skill = selectorFor("indieartist", "Rapping", "boom_bap");
  assert.equal(persona.persona, "indieartist");
  assert.match(persona.label, /Independent Artist/);
  assert.equal(group.group, "Rapping");
  assert.ok(group.keys.includes("boom_bap") && group.keys.includes("any_rapping"));
  assert.equal(skill.skill, "boom_bap");
  let g = addSelector(addSelector(addSelector({}, persona), group), skill);
  assert.equal(g.skills.length, 3);
  assert.equal(addSelector(g, skill).skills.length, 3);
  assert.equal(selectorText(group), "Rapping · any skill in it");
  assert.match(selectorText(persona), /any skill/);
  g = removeSelector(removeSelector(removeSelector(g, 0), 0), 0);
  assert.deepEqual(g, {});
});

test("a persona, group or skill the catalogue does not have is not a choice", () => {
  assert.equal(selectorFor("nobody"), null);
  assert.equal(selectorFor("indieartist", "Nope"), null);
  assert.equal(selectorFor("indieartist", "Rapping", "nope"), null);
  assert.deepEqual(addSelector({}, null), {});
});

test("the rank minimum is a floor, cleared by an empty choice, and rides the search as rank_min", () => {
  const g = setRankMin({}, "7.5");
  assert.deepEqual(g.rank, [7.5, null]);
  assert.equal(rankMin(g), 7.5);
  assert.deepEqual(gatesQuery(g), ["rank_min=7.5"]);
  assert.deepEqual(setRankMin(g, ""), {});
  assert.equal(rankMin({}), null);
  assert.equal(gatesSet(g), 1);
});
