import test from "node:test";
import assert from "node:assert/strict";
import { SETTLE_MS, TYPING_MS, presses, watchPresses } from "./press.js";

const at = () => { let t = 0; const p = presses(() => t); return { p, go: (ms) => { t += ms; } }; };
const steps = (list) => list.filter((x) => !x).length;

test("a whole drag is one step of Undo, and the next drag is another", () => {
  const { p, go } = at(), seen = [];
  for (let d = 0; d < 2; d++) { p.start(); for (let k = 0; k < 50; k++) { go(20); seen.push(p.joins()); } p.end(); go(5); seen.push(p.joins()); go(3000); }
  assert.equal(steps(seen), 2);
});
test("holding still in the middle of a drag does not cut it in two", () => {
  const { p, go } = at(); p.start(); const a = p.joins(); go(9000); assert.deepEqual([a, p.joins()], [false, true]);
});
test("two buttons pressed one after the other are two steps, however quickly", () => {
  const { p, go } = at(), seen = []; for (let k = 0; k < 3; k++) { p.start(); p.end(); seen.push(p.joins()); go(60); } assert.equal(steps(seen), 3);
});
test("something that finishes long after its press is a step of its own", () => {
  const { p, go } = at(); p.start(); p.end(); p.joins(); go(SETTLE_MS + 1); assert.equal(p.joins(), false);
});
test("typing in one box is one step; the same keys on nothing in particular are one each", () => {
  const { p, go } = at(), box = {}, typed = [], cut = [];
  for (let k = 0; k < 5; k++) { p.start(box); typed.push(p.joins()); p.end(); go(200); }
  assert.equal(steps(typed), 1);
  go(TYPING_MS + 1); p.start(box); assert.equal(p.joins(), false);                         // back to the box after a pause
  for (let k = 0; k < 3; k++) { p.start(null); cut.push(p.joins()); p.end(); go(200); }     // S, S, S: three cuts
  assert.equal(steps(cut), 3);
});
test("after an Undo the next edit starts again, even in the same press", () => {
  const { p } = at(); p.start(); p.joins(); p.forget(); assert.equal(p.joins(), false);
});
test("the page's own events are what count: a held key is one press, and nothing is left listening", () => {
  const on = {}, w = { addEventListener: (k, f) => { on[k] = f; }, removeEventListener: (k) => { delete on[k]; } }, { p, go } = at(), stop = watchPresses(p, w), slider = { tagName: "INPUT" };
  const nudge = []; on.keydown({ type: "keydown", target: {} }); nudge.push(p.joins()); for (let k = 0; k < 9; k++) { go(30); on.keydown({ type: "keydown", repeat: true, target: {} }); nudge.push(p.joins()); } on.keyup(); assert.equal(steps(nudge), 1);
  go(5000); const arrows = []; for (let k = 0; k < 6; k++) { on.keydown({ type: "keydown", target: slider }); arrows.push(p.joins()); on.keyup(); go(250); } assert.equal(steps(arrows), 1);
  stop(); assert.deepEqual(on, {});
});
