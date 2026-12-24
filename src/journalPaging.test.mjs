import test from "node:test";
import assert from "node:assert/strict";
import { mergePage, narrowed, showingLine, olderLabel, hasOptions, emptyLine } from "./journalPaging.js";
import { listParams } from "./journalShelves.js";

test("a new page goes below the old and never repeats an entry", () => {
  const a = [{ id: 3 }, { id: 2 }];
  const b = [{ id: 2 }, { id: 1 }];
  assert.deepEqual(mergePage(a, b).map((e) => e.id), [3, 2, 1]);
  assert.deepEqual(mergePage(null, b).map((e) => e.id), [2, 1]);
  assert.deepEqual(mergePage(a, null).map((e) => e.id), [3, 2]);
  assert.deepEqual(mergePage(a, [null, { id: 9 }]).map((e) => e.id), [3, 2, 9]);
});

test("narrowed is true for any filter and false for none", () => {
  assert.equal(narrowed({}), false);
  assert.equal(narrowed({ q: "  " }), false);
  for (const k of [{ q: "x" }, { tag: "a" }, { mood: "ok" }, { shelf: "3" }, { starred: true }, { day: "2026-01-01" }, { place: "x" }, { person: "x" }, { has: "audio" }]) {
    assert.equal(narrowed(k), true, JSON.stringify(k));
  }
});

test("the showing line quotes the total only when nothing is narrowing", () => {
  assert.equal(showingLine({ shown: 200, more: false, kept: 200 }), "");
  assert.equal(showingLine({ shown: 200, more: true, kept: 350 }), "Showing the newest 200 of 350 entries.");
  assert.equal(showingLine({ shown: 200, more: true, kept: 350, filtered: true }), "Showing the newest 200 entries that match.");
  // a total below what is shown is a stale or wrong number: say nothing about it
  assert.equal(showingLine({ shown: 200, more: true, kept: 10 }), "Showing the newest 200 entries that match.");
  assert.equal(showingLine({ shown: 200, more: true, kept: null }), "Showing the newest 200 entries that match.");
});

test("the older button says it is free and shows busy", () => {
  assert.match(olderLabel(), /free/);
  assert.match(olderLabel({ busy: true }), /Loading/);
});

test("the attachment filter is only what the server listed", () => {
  assert.deepEqual(hasOptions(undefined), []);
  assert.deepEqual(hasOptions([{ key: "image", label: "a picture" }, { key: 3 }, null]), [{ key: "image", label: "With a picture" }]);
});

test("an empty page reads differently when something is filtering", () => {
  assert.match(emptyLine({ filtered: true }), /Clear a filter/);
  assert.match(emptyLine({}), /Nothing kept yet/);
  assert.match(emptyLine({ view: "tagged", filtered: true }), /Nobody has shared/);
});

test("the list query carries has and a positive offset only", () => {
  assert.equal(listParams({ has: "audio", offset: 200 }).toString(), "view=mine&has=audio&offset=200");
  assert.equal(listParams({ offset: 0 }).has("offset"), false);
  assert.equal(listParams({ offset: -5 }).has("offset"), false);
  assert.equal(listParams({ offset: "5" }).has("offset"), false);
  assert.equal(listParams({}).has("has"), false);
});
