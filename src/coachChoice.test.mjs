import test from "node:test";
import assert from "node:assert/strict";
import { coachGroups, coachPayload } from "./coachChoice.js";

const choices = [
  { app_key: "rapz", label: "RapZ", yours: true, mix: false, why: "Your role: Rapper" },
  { app_key: "producez", label: "ProduceZ", yours: false, mix: true, why: "Scores the whole mix" },
  { app_key: "singz", label: "SingZ", yours: false, mix: false, why: "" },
];

test("the server's order is kept and split into three groups, each coach in exactly one", () => {
  const g = coachGroups(choices);
  assert.deepEqual(g.yours.map((c) => c.app_key), ["rapz"]);
  assert.deepEqual(g.mix.map((c) => c.app_key), ["producez"]);
  assert.deepEqual(g.others.map((c) => c.app_key), ["singz"]);
});

test("a coach that is both the member's own and the mix coach shows under the member's own role only", () => {
  const g = coachGroups([{ app_key: "producez", label: "ProduceZ", yours: true, mix: true }]);
  assert.equal(g.yours.length, 1);
  assert.equal(g.mix.length, 0);
  assert.equal(g.others.length, 0);
});

test("missing or junk choices give empty groups, never a crash", () => {
  assert.deepEqual(coachGroups(undefined), { yours: [], mix: [], others: [] });
  assert.deepEqual(coachGroups([null, {}, { label: "no key" }]), { yours: [], mix: [], others: [] });
});

test("the hand-off carries the file by id, its title and its address, as the other coach hand-offs do", () => {
  assert.deepEqual(
    coachPayload({ uploadId: 7, title: "  Night drive ", url: "/api/economy/media/7/night.wav" }),
    { kind: "upload", upload_id: 7, title: "Night drive", coach_kind: "audio", audio_url: "/api/economy/media/7/night.wav" });
  assert.equal(coachPayload({ uploadId: 7 }).title, "Master", "an untitled master gets the server's default title");
});
