import test from "node:test";
import assert from "node:assert/strict";
import { notifTarget } from "./notifTarget.js";

test("a post notification opens the post, and the author's says 'your'", () => {
  assert.deepEqual(notifTarget({ item_id: "post:12", text: "@bee posted" }), { label: "Open the post", href: "/p/12" });
  assert.equal(notifTarget({ item_id: "post:12", text: "Your post is live" }).label, "Open your post");
});
test("a getting-started reminder opens the app it is about", () => {
  assert.deepEqual(notifTarget({ item_id: "welcome:score:singz" }), { label: "Get my score", tab: "singz" });
});
test("anything unrecognised gets no button", () => {
  assert.equal(notifTarget({ item_id: "whatever" }), null);
  assert.equal(notifTarget({}), null);
});

test("what a member made in another app opens that app", () => {
  assert.deepEqual(notifTarget({ item_id: "battle:3", text: "@bee is hosting a battle: x" }), { label: "Open the battle", tab: "battlez" });
  assert.equal(notifTarget({ item_id: "collab:9", text: "Your collab is started: y" }).label, "Open your collab");
  assert.equal(notifTarget({ item_id: "venue:2", text: "@a listed a night" }).tab, "venuez");
  assert.equal(notifTarget({ item_id: "playlist:5", text: "@a made a playlist" }).tab, "playlistz");
});

test("the owner's new-member note opens FunnelZ", () => {
  assert.deepEqual(notifTarget({ item_id: "funnel:12" }), { label: "See where they go", tab: "funnelz" });
});

test("a new member's notice opens a message to them", () => {
  assert.deepEqual(notifTarget({ item_id: "member:newbie" }), { label: "Say hi to @newbie", say: "newbie" });
  assert.equal(notifTarget({ item_id: "dm:newbie" }).label, "Message @newbie");
  assert.equal(notifTarget({ item_id: "member:a b" }), null);
});

test("the journal reminder opens JournalZ", () => {
  assert.equal(notifTarget({ item_id: "journalz:write", text: "x" }).tab, "journalz");
});

test("a calendar event reminder opens CalendarZ on its day", () => {
  assert.deepEqual(notifTarget({ item_id: "calendarz:12:2026-12-20", text: "Gig starts today at 7:00 PM." }), { label: "Open that day", tab: "calendarz", day: "2026-12-20" });
  assert.equal(notifTarget({ item_id: "calendarz:12:soon", text: "x" }), null);
});

test("a new feature's notice opens the app it is in", () => {
  assert.deepEqual(notifTarget({ item_id: "new:sentencez_import:sentencez", text: "x" }), { label: "Take a look", tab: "sentencez" });
  assert.equal(notifTarget({ item_id: "new:x", text: "x" }), null);
});
