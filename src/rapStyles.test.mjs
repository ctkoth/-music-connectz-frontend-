import { test } from "node:test";
import assert from "node:assert/strict";
import { GENRES } from "./genres.js";
import { RAP_STYLES, coachStyle } from "./rapStyles.js";
import { questApps, questDoor, questFor } from "./questFilter.js";

test("the 16 blueprint styles are all genres the coach scores, with four explained tasks each", () => {
  assert.equal(Object.keys(RAP_STYLES).length, 16);
  for (const [k, s] of Object.entries(RAP_STYLES)) {
    assert.ok(GENRES.includes(k), `${k} is not a genre the coach takes`);
    assert.equal(s.tasks.length, 4, k);
    for (const [n, how] of s.tasks) assert.ok(n && how.endsWith("."), `${k}: ${n}`);
  }
});

test("a style finds the coach's own name for it, or nothing", () => {
  const served = [{ label: "Boom Bap 🥁" }, { label: "Mumble 😶‍🌫️" }];
  assert.equal(coachStyle("Mumble Rap", served), "Mumble 😶‍🌫️");
  assert.equal(coachStyle("Boom Bap", served), "Boom Bap 🥁");
  assert.equal(coachStyle("Snap", served), "");
  assert.equal(coachStyle("Snap", undefined), "");
});

test("a coached-take quest shows for every coach and opens the one it was asked for", () => {
  const take = { app: "singz" }, post = { app: "postz" };
  assert.ok(questFor(take, "rapz") && questFor(post, "") && !questFor(post, "rapz"));
  assert.equal(questDoor(take, "rapz"), "rapz");
  assert.equal(questDoor(take, ""), "singz");
  assert.equal(questDoor(post, "rapz"), "postz");
  assert.deepEqual(questApps([post, take, post], "rapz"), ["postz", "rapz"]);
});
