import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_RULE, ruleBody, ruleMissing } from "./sondayAutomations.js";

const T = [{ key: "moved_to", needs: "column" }, { key: "created", needs: "column_optional" }, { key: "due_today", needs: "" }];
const A = [{ key: "notify", needs: "person_optional" }, { key: "move_to", needs: "column" },
  { key: "set_color", needs: "color" }, { key: "due_in", needs: "days" }];

test("says what is still missing, in order", () => {
  assert.equal(ruleMissing(EMPTY_RULE, T, A), "Pick when the rule runs.");
  assert.equal(ruleMissing({ ...EMPTY_RULE, trigger: "moved_to" }, T, A), "Pick the column.");
  assert.equal(ruleMissing({ ...EMPTY_RULE, trigger: "due_today" }, T, A), "Pick what it does.");
  assert.equal(ruleMissing({ ...EMPTY_RULE, trigger: "due_today", action: "due_in", action_value: "-2" }, T, A), "Say how many days.");
  assert.equal(ruleMissing({ ...EMPTY_RULE, trigger: "due_today", action: "notify" }, T, A), "");
});

test("refuses a move into the column it just landed in", () => {
  const f = { ...EMPTY_RULE, trigger: "moved_to", trigger_column: "4", action: "move_to", action_column: "4" };
  assert.match(ruleMissing(f, T, A), /just landed/);
});

test("sends only the fields the trigger and action use", () => {
  const f = { trigger: "due_today", trigger_column: "9", action: "notify", action_column: "3", action_user: "", action_value: "7" };
  assert.deepEqual(ruleBody(f, T, A), { trigger: "due_today", action: "notify" });
  assert.deepEqual(ruleBody({ ...f, trigger: "created", action: "due_in" }, T, A),
    { trigger: "created", trigger_column: 9, action: "due_in", action_value: "7" });
  assert.deepEqual(ruleBody({ ...f, action_user: "mate" }, T, A), { trigger: "due_today", action: "notify", action_user: "mate" });
});
