import test from "node:test";
import assert from "node:assert/strict";
import { takesEmoji, withEmoji } from "./emojiField.js";

test("writing boxes get the button; identifiers, numbers and locked boxes do not", () => {
  for (const f of [{ tag: "TEXTAREA" }, { tag: "INPUT", placeholder: "Title" }, { tag: "DIV", editable: true }]) assert.ok(takesEmoji(f));
  for (const f of [{ tag: "INPUT", type: "password" }, { tag: "INPUT", type: "number" }, { tag: "INPUT", autocomplete: "username" },
    { tag: "INPUT", placeholder: "Referral code" }, { tag: "TEXTAREA", readOnly: true }, { tag: "TEXTAREA", off: true }, { tag: "DIV" }]) assert.ok(!takesEmoji(f));
});

test("an emoji replaces the selection and respects the limit", () => {
  assert.deepEqual(withEmoji("ab", 1, 1, "🔥"), { value: "a🔥b", caret: 3 });
  assert.deepEqual(withEmoji("abc", 0, 3, "🔥", 2), { value: "🔥", caret: 2 });
  assert.equal(withEmoji("ab", 2, 2, "🔥", 3), null);
});
