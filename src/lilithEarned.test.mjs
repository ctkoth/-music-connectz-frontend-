import test from "node:test";
import assert from "node:assert/strict";
import { pickNew } from "./lilithEarned.js";
test("only unread, unseen Lilith ticks with words are shown, oldest first", () => {
  const l = [
    { id: 5, kind: "lilith_done", read: false, text: "b" }, { id: 3, kind: "lilith_done", read: false, text: "a" },
    { id: 4, kind: "lilith_done", read: true, text: "x" }, { id: 6, kind: "comment", read: false, text: "y" },
    { id: 7, kind: "lilith_done", read: false, text: "  " }, { id: 8, kind: "lilith_done", read: false, text: "seen" },
  ];
  assert.deepEqual(pickNew(l, [8]).map((n) => n.id), [3, 5]);
  assert.equal(pickNew(l, [], 1).length, 1);
  assert.deepEqual(pickNew(null), []);
});
