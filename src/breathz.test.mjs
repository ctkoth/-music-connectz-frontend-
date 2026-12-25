import test from "node:test";
import assert from "node:assert/strict";
import { cuesFor, HIGH, LOW } from "./breathCues.js";
import { planFor } from "./breathPlan.js";
import { breathLine, findBreath, levelsOf, readBreath } from "./breathTest.js";

const R = 16000;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 1073741824 - 1);
const take = (parts) => { const out = []; for (const [secs, fn] of parts) for (let i = 0; i < secs * R; i++) out.push(fn(i / R) + rnd() * 0.0008); return Float32Array.from(out); };
const quiet = () => 0, note = (t) => 0.2 * (Math.sin(2 * Math.PI * 220 * t) + 0.4 * Math.sin(2 * Math.PI * 440 * t)), hiss = () => rnd() * 0.12;

test("a held note is timed to a tenth of a second and read as steady", () => {
  const r = readBreath(take([[1, quiet], [7.3, note], [1, quiet]]), R, "note"); assert.ok(Math.abs(r.seconds - 7.3) <= 0.1, `${r.seconds}`); assert.ok(r.wobble < 0.5); assert.ok(r.sung > 0.9); assert.equal(r.faded, 0);
});
test("a hiss is timed too, and neither is taken for the other", () => {
  const h = take([[1, quiet], [5, hiss], [1, quiet]]); assert.ok(Math.abs(readBreath(h, R, "hiss").seconds - 5) <= 0.1); assert.equal(readBreath(h, R, "note").why, "notnote");
  assert.equal(readBreath(take([[1, quiet], [4, note], [1, quiet]]), R, "hiss").why, "nothiss");
});
test("a wobble and a fade are heard as what they are", () => {
  const w = readBreath(take([[1, quiet], [6, (t) => note(t) * (1 + 0.6 * Math.sin(2 * Math.PI * 1.5 * t))], [1, quiet]]), R, "note"); assert.ok(w.wobble > 3, `${w.wobble}`);
  const f = readBreath(take([[1, quiet], [8, (t) => note(t) * 10 ** ((-12 * t) / 8 / 20)], [1, quiet]]), R, "note"); assert.ok(f.faded >= 9 && f.faded <= 13, `${f.faded}`); assert.ok(f.wobble < 1); assert.match(breathLine(f), /quieter than it began/);
});
test("a cough before it doesn't start it, a tiny gap doesn't end it, and a real stop does", () => {
  const r = readBreath(take([[1, quiet], [0.15, hiss], [1, quiet], [3, note], [0.2, quiet], [3, note], [1, quiet], [2, note]]), R, "note"); assert.ok(Math.abs(r.seconds - 6.2) <= 0.15, `${r.seconds}`);
});
test("a noisy room is allowed for, and silence is said", () => {
  const n = (f) => (t) => f(t) + rnd() * 0.01; assert.ok(Math.abs(readBreath(take([[1, n(quiet)], [5, n(note)], [1, n(quiet)]]), R, "note").seconds - 5) <= 0.15);
  assert.equal(readBreath(take([[4, quiet]]), R, "note").why, "silent"); assert.equal(readBreath(take([[1, quiet], [0.6, note], [1, quiet]]), R, "note").why, "short");
});
test("while it goes on it says it is going on, and says when it is over", () => {
  assert.equal(findBreath(levelsOf(take([[1, quiet], [2, note]]), R)).over, false); assert.equal(findBreath(levelsOf(take([[1, quiet], [2, note], [0.6, quiet]]), R)).over, true); assert.equal(findBreath(levelsOf(take([[1.5, quiet]]), R)), null);
});
test("the sounds follow the breath: up on the way in, down on the way out, level while it's held, with no gap between", () => {
  const plan = planFor({ rounds: 2, steps: [{ phase: "in", beats: 4 }, { phase: "hold", beats: 4 }, { phase: "out", beats: 6 }, { phase: "hold", beats: 2 }] }), c = cuesFor(plan);
  assert.deepEqual(c.slice(0, 4).map((x) => [x.from, x.to]), [[LOW, HIGH], [HIGH, HIGH], [HIGH, LOW], [LOW, LOW]]); c.slice(1).forEach((x, i) => assert.equal(x.at, c[i].at + c[i].secs)); assert.equal(c[4].at, 16);
});

test("thirty squares end today, and a day with no session is a gap, not a guess", async () => {
  const { lastDays, ownProblem } = await import("./breathDays.js"), d = lastDays([{ day: "2027-01-02", n: 2 }, { day: "2026-12-04", n: 1 }], "2027-01-02");
  assert.equal(d.length, 30); assert.deepEqual([d[0], d[29], d[28]], [{ day: "2026-12-04", n: 1 }, { day: "2027-01-02", n: 2 }, { day: "2027-01-01", n: 0 }]);
  assert.match(ownProblem({ name: "x", in: 2, hold: 0, out: 3, rest: 0, rounds: 2 }, 60), /at least 60 seconds. This one is 10/); assert.equal(ownProblem({ name: "x", in: 4, hold: 0, out: 6, rest: 0, rounds: 8 }, 60), ""); assert.match(ownProblem({ name: " " }, 60), /name/);
});
