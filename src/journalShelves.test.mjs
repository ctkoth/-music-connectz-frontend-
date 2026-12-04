import test from "node:test";
import assert from "node:assert/strict";
import { listParams, journalValue, composerShelf, quotaLine, canMake, deleteWarning, starBody, toneFor } from "./journalShelves.js";

test("the list query carries the shelf and the stars, but never on the tagged-in view", () => {
  assert.equal(listParams({ shelf: "main" }).get("journal"), "main");
  assert.equal(listParams({ shelf: "7", starred: true }).get("starred"), "1");
  assert.equal(listParams({ view: "tagged", shelf: "7", starred: true }).get("journal"), null);
  assert.equal(listParams({}).get("journal"), null);
  assert.equal(listParams({ q: "  hook " }).get("q"), "hook");
});

test("main is sent as blank so an entry can be moved back to it", () => {
  assert.equal(journalValue("main"), "");
  assert.equal(journalValue(""), "");
  assert.equal(journalValue("12"), 12);
});

test("a new entry opens on the shelf being looked at, and main means blank", () => {
  assert.equal(composerShelf("3"), "3");
  assert.equal(composerShelf("main"), "");
  assert.equal(composerShelf(""), "");
});

test("the quota says unlimited for null, never 0", () => {
  assert.match(quotaLine({ used: 2, limit: 3 }), /2 of 3/);
  assert.match(quotaLine({ used: 5, limit: null }), /as many as you like/);
  assert.equal(quotaLine(null), "");
});

test("over the count a new journal is held, and unlimited is never held", () => {
  assert.equal(canMake({ used: 3, limit: 3 }), false);
  assert.equal(canMake({ used: 4, limit: 3 }), false);
  assert.equal(canMake({ used: 2, limit: 3 }), true);
  assert.equal(canMake({ used: 99, limit: null }), true);
  assert.equal(canMake(null), false);
});

test("the delete warning says nothing is deleted, and is honest about an empty one", () => {
  assert.match(deleteWarning({ name: "Songs", entries: 1 }), /1 entry will move to your main journal/);
  assert.match(deleteWarning({ name: "Songs", entries: 4 }), /4 entries/);
  assert.match(deleteWarning({ name: "Songs", entries: 4 }), /nothing you wrote is deleted/);
  assert.match(deleteWarning({ name: "Songs", entries: 0 }), /empty/);
});

test("starring sends only the star", () => {
  assert.deepEqual(starBody({ id: 5, starred: false }), { entry_id: 5, starred: true });
  assert.deepEqual(starBody({ id: 5, starred: true }), { entry_id: 5, starred: false });
});

test("an unknown colour is neutral, not blank", () => {
  assert.match(toneFor("pink"), /pink/);
  assert.match(toneFor("plaid"), /white/);
});
