import test from "node:test";
import assert from "node:assert/strict";
import { problem, ruleBody, takesLine, applyLine, appliedLine, canApply, applyBody } from "./budgetCatRules.js";
import { previewLine } from "./budgetImport.js";

test("a press that cannot work is stopped with a sentence", () => {
  assert.match(problem({ contains: "ab", category: "Fun" }), /at least 3/);
  assert.match(problem({ contains: "spotify", category: "" }), /category/i);
  assert.match(problem({ contains: "spotify", category: " other " }), /does nothing/);
  assert.equal(problem({ contains: " spotify ", category: "Software" }), "");
});

test("the body trims and sends a blank kind as 'either'", () => {
  assert.deepEqual(ruleBody({ contains: " Spotify ", category: " Software ", kind: undefined }), { contains: "Spotify", category: "Software", kind: "" });
  assert.equal(ruleBody({ contains: "uber", category: "Transport", kind: "expense" }).kind, "expense");
});

test("each rule says how many lines it would take, never a bare zero", () => {
  assert.equal(takesLine({ would_file: 0 }), "no line in Other matches yet");
  assert.equal(takesLine({ would_file: 1 }), "would file 1 line now");
  assert.equal(takesLine({ would_file: 4 }), "would file 4 lines now");
  assert.equal(takesLine({}), "no line in Other matches yet");
});

test("the preview and the result are worded as facts", () => {
  assert.equal(applyLine(null), "");
  assert.equal(applyLine({ looked_at: 0, would_move: 0 }), "No lines are in Other.");
  assert.equal(applyLine({ looked_at: 5, would_move: 0 }), "Looked at 5 lines in Other: none match a rule.");
  assert.equal(applyLine({ looked_at: 10, would_move: 3, by_category: [{ category: "Software", n: 2 }, { category: "Transport", n: 1 }] }),
    "Would move 3 of 10 lines out of Other: 2 → Software, 1 → Transport.");
  assert.equal(appliedLine({ moved: 1, unfiled: 4 }), "Moved 1 line. 4 still in Other.");
  assert.equal(appliedLine({ dry: true }), "");
});

test("apply is live only after a preview that found something, and a preview body cannot move a line", () => {
  assert.equal(canApply({ dry: true, would_move: 2 }), true);
  assert.equal(canApply({ dry: true, would_move: 0 }), false);
  assert.equal(canApply({ dry: false, would_move: 2 }), false);
  assert.equal(canApply(null), false);
  assert.deepEqual(applyBody(true), { dry: true });
  assert.deepEqual(applyBody(undefined), { dry: true });
  assert.deepEqual(applyBody(false), { dry: false });
});

test("the CSV preview says how many lines a rule filed, and only when one did", () => {
  assert.match(previewLine({ read: 3, new: 3, filed_by_rules: 2 }), /2 filed by your rules/);
  assert.doesNotMatch(previewLine({ read: 3, new: 3, filed_by_rules: 0 }), /rules/);
  assert.doesNotMatch(previewLine({ read: 3, new: 3 }), /rules/);
});
