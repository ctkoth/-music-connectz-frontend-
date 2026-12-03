import { test } from "node:test";
import assert from "node:assert/strict";
import { completeMention, mentionQuery, suggestPeople, summaryLine, valueLabel, valuesBody } from "./sondayFields.js";

test("a missing value is a dash, never 0 or No", () => {
  assert.equal(valueLabel({ kind: "number" }, undefined), "—");
  assert.equal(valueLabel({ kind: "checkbox" }, undefined), "—");
  assert.equal(valueLabel({ kind: "checkbox" }, false), "No");
  assert.equal(valueLabel({ kind: "person" }, "mate"), "@mate");
  assert.equal(valueLabel({ kind: "number" }, 12500), "12,500");
});

test("only changed fields are sent, and a cleared one is empty", () => {
  const F = [{ id: 1 }, { id: 2 }, { id: 3 }];
  assert.deepEqual(valuesBody(F, { 1: 5, 2: "Mix" }, { 1: 5, 2: "Mix" }), {});
  assert.deepEqual(valuesBody(F, { 1: 5, 2: "Mix" }, { 1: 6, 2: "" }), { 1: 6, 2: "" });
  assert.deepEqual(valuesBody(F, {}, { 3: false }), { 3: false });
  assert.deepEqual(valuesBody(F, {}, { 3: "" }), {});
});

test("the summary says how many cards it covers", () => {
  assert.equal(summaryLine({ kind: "number" }, { cards: 2, of: 3, sum: 12.5 }), "2 of 3 cards · total 12.5");
  assert.equal(summaryLine({ kind: "number" }, { cards: 0, of: 3, sum: null }), "0 of 3 cards");
  assert.equal(summaryLine({ kind: "select" }, { cards: 2, of: 3, counts: { Idea: 0, Mix: 2 } }), "2 of 3 cards · Mix 2");
  assert.equal(summaryLine({ kind: "checkbox" }, { cards: 3, of: 3, checked: 1 }), "3 of 3 cards · 1 yes");
});

test("mentions: what is being typed, who matches, and finishing it", () => {
  assert.equal(mentionQuery("hey @ma"), "ma");
  assert.equal(mentionQuery("hey @"), "");
  assert.equal(mentionQuery("mail me@ma"), null);          // an address is not a mention
  assert.equal(mentionQuery("done"), null);
  assert.deepEqual(suggestPeople(["Mate", "maya", "bo"], "ma"), ["Mate", "maya"]);
  assert.deepEqual(suggestPeople(["Mate"], null), []);
  assert.equal(completeMention("hey @ma", "mate"), "hey @mate ");
  assert.equal(completeMention("hey", "mate"), "hey @mate ");
  assert.equal(completeMention("", "mate"), "@mate ");
});
