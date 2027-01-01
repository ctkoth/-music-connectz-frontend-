import test from "node:test";
import assert from "node:assert/strict";
import { actionLabel, editedLabel, giveBody, giveSummary, kindOf, moderateBody, queueActions, reasonOk, refTitle } from "./ownerTools.js";

test("a gift body keeps only what is being given, and sends dollars as cents", () => {
  assert.deepEqual(giveBody({ spinaz: "500", energy: "0", promptz: "", dollars: "2.5" }, "  hi \n there "),
    { give: { spinaz: 500, money_cents: 250 }, message: "hi there" });
  assert.equal(giveBody({ spinaz: "", energy: "0", dollars: "" }, "x"), null);
  assert.equal(giveBody({ spinaz: "-4", dollars: "abc" }, ""), null);
});

test("a fractional unit is rounded down, never up into a bigger gift", () => {
  assert.deepEqual(giveBody({ energy: "9.9" }, "").give, { energy: 9 });
});

test("dollars round to the cent without float drift", () => {
  assert.equal(giveBody({ dollars: "10.05" }, "").give.money_cents, 1005);
  assert.equal(giveBody({ dollars: "0.1" }, "").give.money_cents, 10);
});

test("the message is cut where the server cuts it", () => {
  assert.equal(giveBody({ spinaz: 1 }, "x".repeat(400)).message.length, 160);
});

test("the summary names every resource with its emoji and a plus", () => {
  assert.equal(giveSummary({ energy: 50, spinaz: 500, promptz: 3, money_cents: 250 }), "+50 ⚡ +500 🍥 +3 🏷️ +$2.50 💵");
  assert.equal(giveSummary(null), "");
});

test("a moderation body carries a cleaned reason and only what was given", () => {
  assert.deepEqual(moderateBody("comment:1", "delete", { reason: "  Harassment  of\nsomeone " }),
    { ref: "comment:1", action: "delete", reason: "Harassment of someone" });
  assert.deepEqual(moderateBody("profile:x", "edit", { fields: { bio: "" }, reason: "spam" }),
    { ref: "profile:x", action: "edit", reason: "spam", fields: { bio: "" } });
  assert.equal("text" in moderateBody("post:1", "delete", { reason: "abc" }), false);
  assert.equal(moderateBody("comment:1", "edit", { text: "" , reason: "abc"}).text, "");   // empty is sent; the server refuses it
});

test("a reason has to be a reason", () => {
  assert.equal(reasonOk("ab"), false);
  assert.equal(reasonOk("   "), false);
  assert.equal(reasonOk("spam"), true);
});

test("refs are named for a person, and user is another name for profile", () => {
  assert.equal(kindOf("user:bob"), "profile");
  assert.equal(refTitle("comment:12"), "Comment #12");
  assert.equal(refTitle("message:5"), "Private message #5");
  assert.equal(refTitle("profile:bob"), "Profile @bob");
  assert.equal(refTitle("routine:9"), "routine:9");
  assert.equal(refTitle("ai:bookz:12"), "AI answer in bookz #12");
  assert.equal(refTitle("ai:keyconnectz:w1x"), "AI answer in keyconnectz");
});

test("an owner edit is labelled as the owner's", () => {
  assert.equal(editedLabel({ edited_at: "t", edited_by_owner: true }), "edited by the platform owner");
  assert.equal(editedLabel({ edited_at: "t" }), "edited");
  assert.equal(editedLabel({}), "");
});

test("a locked message, a gone item and an unsupported kind can only be dismissed; a profile cannot be removed", () => {
  assert.deepEqual(queueActions({ item: { locked: true }, actionable: false }), ["dismiss"]);
  assert.deepEqual(queueActions({ item: { gone: true } }), ["dismiss"]);
  assert.deepEqual(queueActions({ item: null }), ["dismiss"]);
  assert.deepEqual(queueActions({ item: { kind: "comment" }, actionable: true }), ["edit", "delete", "dismiss"]);
  assert.deepEqual(queueActions({ item: { kind: "profile" }, actionable: true }), ["edit", "dismiss"]);
  assert.equal(actionLabel.delete, "Remove");
});

test("a shared note can only be taken down or dismissed, never edited", () => {
  assert.deepEqual(queueActions({ item: { kind: "note" }, actionable: true }), ["delete", "dismiss"]);
});
