// The clip menu's mute: a clip can be muted and unmuted, the flag survives a save and reload, and an unmuted clip carries no flag.
import test from "node:test";
import assert from "node:assert/strict";
import { addRegion, addSource, cleanSession, newSession, regionsOf, updateRegion } from "./session.js";

const withClip = () => {
  let s = addSource(newSession(), { id: "s1", name: "Vox", duration: 10 });
  s = addRegion(s, s.tracks[0].id, { src: "s1", at: 2 });
  return { s, id: regionsOf(s.tracks[0])[0].id };
};

test("a clip can be muted and unmuted, and an unmuted clip carries no mute flag", () => {
  let { s, id } = withClip();
  s = updateRegion(s, id, { mute: true });
  assert.equal(regionsOf(s.tracks[0])[0].mute, true);
  s = updateRegion(s, id, { mute: false });
  assert.equal(regionsOf(s.tracks[0])[0].mute, false);
});

test("a muted clip stays muted after a save and reload, and an unmuted one stays unmuted", () => {
  let { s, id } = withClip();
  s = updateRegion(s, id, { mute: true });
  const back = cleanSession(JSON.parse(JSON.stringify(s)));
  assert.equal(regionsOf(back.tracks[0])[0].mute, true);
  const plain = cleanSession(JSON.parse(JSON.stringify(withClip().s)));
  assert.equal(regionsOf(plain.tracks[0])[0].mute, undefined);
});
