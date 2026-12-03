import { test } from "node:test";
import assert from "node:assert/strict";
import { automatable, cleanAuto, fxKey, fxParamsAt, laneCount, parseFx, readsFx, specOf, thin, trimPass, valueAt, writePass } from "./automation.js";
import { newInsert } from "./plugins.js";
import { cleanSession, newSession } from "./session.js";

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test("an effect's settings can carry lanes, except the ones that rebuild the effect", () => {
  const f = newInsert("filter"), r = newInsert("reverb"), d = newInsert("delay");
  assert.deepEqual(automatable(f).map((x) => x.p), ["freq", "q"]);              // mode switches the filter's type
  assert.deepEqual(automatable(r).map((x) => x.p), ["predelay", "mix"]);        // decay remakes the room
  assert.ok(!automatable(d).some((x) => x.p === "sync"));
  assert.deepEqual(automatable(newInsert("eq")), []);                           // the EQ is bands, not settings
  const k = fxKey(f, "freq");
  assert.deepEqual(parseFx(k), { type: "filter", id: f.id, p: "freq" });
  assert.equal(parseFx("fx:filter:x:mode"), null);
  assert.equal(parseFx("fx:nope:x:freq"), null);
  assert.deepEqual([specOf(k).min, specOf(k).max, specOf(k).rest], [20, 20000, 80]);
});

test("a lane is kept only while its effect is on the track", () => {
  const f = newInsert("filter");
  const auto = { [fxKey(f, "freq")]: { points: [{ t: 0, v: 200 }, { t: 2, v: 99999 }] }, "fx:filter:gone:freq": { points: [{ t: 0, v: 1 }] } };
  const out = cleanAuto(auto, [f]);
  assert.deepEqual(Object.keys(out), [fxKey(f, "freq")]);
  assert.equal(out[fxKey(f, "freq")].points[1].v, 20000);                      // clamped to the setting's own range
  const s = cleanSession({ ...newSession(), tracks: [{ ...newSession().tracks[0], inserts: [f], auto }] });
  assert.deepEqual(Object.keys(s.tracks[0].auto), [fxKey(f, "freq")]);
  assert.equal(laneCount(s), 1);
});

test("the settings at a moment are the effect's own, with every reading lane put in", () => {
  const f = newInsert("filter");
  const k = fxKey(f, "freq");
  const t = { inserts: [f], auto: { [k]: { on: true, points: [{ t: 0, v: 100 }, { t: 2, v: 1100 }] } } };
  near(fxParamsAt(t, f, 1).freq, 600);
  assert.equal(fxParamsAt(t, f, 1).q, f.params.q);
  assert.ok(readsFx(t));
  assert.equal(fxParamsAt({ ...t, auto: { [k]: { on: false, points: t.auto[k].points } } }, f, 1).freq, f.params.freq);
});

test("a written pass on an effect setting keeps its shape (thinning has a tolerance for every lane)", () => {
  const f = newInsert("filter"), k = fxKey(f, "freq");
  const w = Array.from({ length: 41 }, (_, i) => ({ t: i * 0.05, v: 200 + 1000 * Math.sin(i / 6) }));
  const lane = writePass(k, { on: true, points: [] }, w);
  assert.ok(lane.points.length >= 4 && lane.points.length < 41);
  const worst = Math.max(...w.map((p) => Math.abs(valueAt(k, lane.points, p.t) - p.v)));
  assert.ok(worst < 0.1 * (20000 - 20), `worst ${worst}`);
  assert.ok(thin(k, w).length > 2);
});

test("Trim moves the lane by the fader's offset and keeps its shape", () => {
  const fade = { on: true, points: [{ t: 0, v: 0 }, { t: 4, v: -20 }] };
  // the fader starts at −6 and is held 3 dB up from 1 s to 3 s
  const out = trimPass(fade, [{ t: 1, v: -3 }, { t: 2, v: -3 }, { t: 3, v: -3 }], -6);
  near(valueAt("volume", out.points, 2), valueAt("volume", fade.points, 2) + 3, 0.05);
  near(valueAt("volume", out.points, 0), 0, 1e-9);                              // outside the pass nothing moves
  near(valueAt("volume", out.points, 4), -20, 1e-9);
  // an empty lane is written as the fader values
  const flat = trimPass({ on: true, points: [] }, [{ t: 1, v: -4 }, { t: 2, v: -1 }], -6);
  assert.deepEqual(flat.points.map((p) => p.v), [-4, -1]);
});
