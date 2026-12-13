import test from "node:test";
import assert from "node:assert/strict";
import { canSaveNew, nextPrompt, quotaLine, saveBody, saveProblem, withPrompt, withTemplate } from "./journalStart.js";

test("a prompt starts an empty entry and is added after what is already written", () => {
  assert.equal(withPrompt("", "What went right?"), "What went right?\n\n");
  assert.equal(withPrompt("  \n", "What went right?"), "What went right?\n\n");
  assert.equal(withPrompt("Rough day.", "What went right?"), "Rough day.\n\nWhat went right?\n\n");
});

test("pressing the same prompt twice does not stack it, and nothing already written is lost", () => {
  const once = withPrompt("Rough day.", "What went right?");
  assert.equal(withPrompt(once, "What went right?"), once);
  assert.ok(withPrompt("my words", "q").startsWith("my words"));
});

test("an empty prompt changes nothing", () => assert.equal(withPrompt("abc", ""), "abc"));

test("a template fills an empty composer and keeps a typed title", () => {
  const t = { title: "Gig debrief", body: "Where:\n", tags: ["gig"] };
  assert.deepEqual(withTemplate({}, t), { title: "Gig debrief", body: "Where:\n", tags: ["gig"] });
  assert.equal(withTemplate({ title: "My own", body: "" }, t).title, "My own");
});

test("a template never overwrites a body; the skeleton goes after it, once", () => {
  const t = { title: "x", body: "Where:\n", tags: [] };
  const r = withTemplate({ body: "already here" }, t);
  assert.equal(r.body, "already here\n\nWhere:\n");
  assert.equal(withTemplate({ body: r.body }, t).body, r.body);
});

test("tags merge without repeats and the plan's count never takes away a tag already there", () => {
  const t = { tags: ["a", "b", "c", "d"] };
  assert.deepEqual(withTemplate({ tags: ["a"] }, t).tags, ["a", "b", "c", "d"]);
  assert.deepEqual(withTemplate({ tags: ["a"] }, t, 2).tags, ["a", "b"]);
  assert.deepEqual(withTemplate({ tags: ["x", "y", "z"] }, t, 2).tags, ["x", "y", "z"]);
});

test("saving sends only what a template holds", () => {
  const b = saveBody("  Gig ", { title: "t", body: "b", tags: ["g"], people: ["x"], visibility: "public" });
  assert.deepEqual(Object.keys(b).sort(), ["body", "name", "tags", "title"]);
  assert.equal(b.name, "Gig");
});

test("saving needs a name and something to start from", () => {
  assert.match(saveProblem("", { body: "b" }), /Name/);
  assert.match(saveProblem("x", { title: " ", body: " " }), /empty template/);
  assert.equal(saveProblem("x", { body: "b" }), "");
});

test("the count is worded, and a new template is held at the count but saving over a name is not", () => {
  assert.equal(quotaLine({ used: 2, limit: 3 }), "2 of 3 templates of your own");
  assert.match(quotaLine({ used: 5, limit: null }), /as many as you like/);
  const s = { used: 3, limit: 3, mine: [{ name: "Gig" }] };
  assert.equal(canSaveNew(s, "New"), false);
  assert.equal(canSaveNew(s, " gig "), true);
  assert.equal(canSaveNew({ used: 99, limit: null, mine: [] }, "x"), true);
  assert.equal(canSaveNew(null), true);
});

test("the next prompt wraps and starts at the first", () => {
  const l = [{ key: "a" }, { key: "b" }];
  assert.equal(nextPrompt(l, "a").key, "b");
  assert.equal(nextPrompt(l, "b").key, "a");
  assert.equal(nextPrompt(l, "zzz").key, "a");
  assert.equal(nextPrompt([], "a"), null);
});
