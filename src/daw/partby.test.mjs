import test from "node:test";
import assert from "node:assert/strict";
import { cleanBy, confirmedPeople, labelState, labelsOf, partKey, unsent, withLabel, withStatus, withoutLabel } from "./partby.js";

test("labels are repaired: a leading @ goes, junk handles and repeats are dropped, an unknown role is 'made'", () => {
  assert.deepEqual(cleanBy([{ u: "@Sam", role: "played" }, { u: "sam", role: "wrote" }, { u: "a b", role: "made" }, { u: "xy" }, { u: "kim_9", role: "king" }]),
    [{ u: "Sam", role: "played" }, { u: "kim_9", role: "made" }]);
  assert.equal(cleanBy([]), undefined);
  assert.equal(cleanBy("nope"), undefined);
});

test("a part holds at most eight labels", () => {
  const many = Array.from({ length: 12 }, (_, i) => ({ u: `user${i}x`, role: "made" }));
  assert.equal(cleanBy(many).length, 8);
});

test("adding replaces the role of the same member rather than listing them twice, and removing is by handle", () => {
  let l = withLabel([], "@sam", "played");
  l = withLabel(l, "SAM", "mixed");
  assert.deepEqual(l, [{ u: "SAM", role: "mixed" }]);
  assert.deepEqual(withoutLabel(l, "sam"), []);
  assert.deepEqual(withLabel(l, "no way!", "made"), l, "an invalid handle changes nothing");
});

test("a label reads waiting / confirmed / declined / not sent, and is never 'confirmed' on the owner's word", () => {
  assert.equal(labelState(undefined).key, "unsent");
  assert.equal(labelState("pending").word, "waiting for them");
  assert.equal(labelState("accepted").key, "accepted");
  assert.equal(labelState("declined").key, "declined");
});

const session = { tracks: [
  { id: "t1", name: "Bass", by: [{ u: "sam", role: "played" }], playlists: [{ regions: [{ id: "r1", name: "Verse", by: [{ u: "kim_9", role: "wrote" }] }, { id: "r2", name: "Hook" }] }] },
  { id: "t2", name: "Keys", playlists: [{ regions: [] }] },
] };

test("every label in a session becomes a row keyed by track or clip", () => {
  assert.deepEqual(labelsOf(session).map((r) => [r.part, r.u]), [["track:t1", "sam"], ["clip:r1", "kim_9"]]);
  assert.equal(partKey("clip", "r1"), "clip:r1");
});

test("what has not been sent yet is exactly the labels the server has no credit for", () => {
  assert.deepEqual(unsent(session, []).map((r) => r.u), ["sam", "kim_9"]);
  assert.deepEqual(unsent(session, [{ part: "track:t1", credited: "SAM" }]).map((r) => r.u), ["kim_9"]);
});

test("statuses are joined by part and handle, and only confirmed members count as people", () => {
  const credits = [{ part: "track:t1", credited: "sam", status: "accepted" }, { part: "clip:r1", credited: "kim_9", status: "pending" }, { part: "clip:r2", credited: "sam", status: "accepted" }];
  assert.equal(withStatus(session.tracks[0].by, "track:t1", credits)[0].status, "accepted");
  assert.equal(withStatus(session.tracks[0].regions?.[0]?.by || [{ u: "kim_9", role: "wrote" }], "clip:r1", credits)[0].state.key, "pending");
  assert.deepEqual(confirmedPeople(credits), ["sam"], "once each, and not the waiting one");
  assert.deepEqual(confirmedPeople(undefined), []);
});

import { addRegion, addSource, addTrack, cleanSession, newSession, regionsOf, setTrack, updateRegion } from "./session.js";

test("labels ride in the session: set on a track or a clip, kept through a save and load, and a part with none carries no key", () => {
  let s = addSource(newSession("t"), { id: "a", name: "a", duration: 4, channels: 1, rate: 48000 });
  s = addRegion(s, s.tracks[0].id, { src: "a", at: 0, name: "Verse" });
  const rid = regionsOf(s.tracks[0])[0].id;
  s = setTrack(s, s.tracks[0].id, { by: [{ u: "sam", role: "played" }, { u: "bad name", role: "made" }] });
  s = updateRegion(s, rid, { by: [{ u: "@kim_9", role: "wrote" }] });
  const back = cleanSession(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(back.tracks[0].by, [{ u: "sam", role: "played" }]);
  assert.deepEqual(regionsOf(back.tracks[0])[0].by, [{ u: "kim_9", role: "wrote" }]);
  const none = setTrack(s, s.tracks[0].id, { by: [] });
  assert.equal("by" in none.tracks[0], false);
  assert.equal("by" in cleanSession(addTrack(newSession("t"), "x", 8)).tracks[0], false);
});
