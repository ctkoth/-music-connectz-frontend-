import test from "node:test";
import assert from "node:assert/strict";
import { newSession, setSession, setTrack, cleanBuses } from "./session.js";

const withStack = () => {
  let s = newSession("t");
  s = setSession(s, { buses: [{ id: "st1", name: "Drums", inserts: [], level: 0, stack: true }, { id: "rv", name: "Reverb", inserts: [], level: 0 }] });
  return s;
};
test("a stack bus keeps its mark; a send bus does not get one", () => {
  const b = cleanBuses([{ id: "a", stack: true }, { id: "b" }]);
  assert.equal(b[0].stack, true); assert.equal("stack" in b[1], false);
});
test("a track can be routed into a stack that exists, and back to the master", () => {
  let s = withStack(); const id = s.tracks[0].id;
  s = setSession(setTrack(s, id, { out: "st1" }), {});
  assert.equal(s.tracks[0].out, "st1");
  s = setSession(setTrack(s, id, { out: "" }), {});
  assert.equal("out" in s.tracks[0], false);
});
test("an output that names nothing, or a send bus, is dropped", () => {
  let s = withStack(); const id = s.tracks[0].id;
  assert.equal("out" in setSession(setTrack(s, id, { out: "nope" }), {}).tracks[0], false);
  assert.equal("out" in setSession(setTrack(s, id, { out: "rv" }), {}).tracks[0], false);
});
test("removing the stack sends its tracks back to the master", () => {
  let s = withStack(); const id = s.tracks[0].id;
  s = setSession(setTrack(s, id, { out: "st1" }), {});
  s = setSession(s, { buses: s.buses.filter((b) => b.id !== "st1") });
  assert.equal("out" in s.tracks[0], false);
});
