import test from "node:test";
import assert from "node:assert/strict";
import { isWorking, kindLabel, logLabel, nextKind, workingCounts, workingSets } from "./setKinds.js";

const KINDS = [{ key: "", label: "Working" }, { key: "warmup", label: "Warm-up" }, { key: "drop", label: "Drop set" }, { key: "failure", label: "To failure" }];

test("only a warm-up is not a working set; drop and failure are", () => {
  assert.equal(isWorking({ kind: "warmup" }), false);
  for (const k of ["", "drop", "failure", undefined]) assert.equal(isWorking({ kind: k }), true);
  assert.deepEqual(workingSets([{ id: 1, kind: "warmup" }, { id: 2, kind: "" }, { id: 3, kind: "drop" }]).map((s) => s.id), [2, 3]);
});

test("counts per lift leave warm-ups out", () => {
  assert.deepEqual(workingCounts([{ exercise_id: 1, kind: "warmup" }, { exercise_id: 1 }, { exercise_id: 2, kind: "failure" }]), { 1: 1, 2: 1 });
});

test("labels come from the server's list, and the button names a warm-up", () => {
  assert.equal(kindLabel("", KINDS), "");
  assert.equal(kindLabel("drop", KINDS), "Drop set");
  assert.equal(logLabel("warmup", KINDS, "Bench"), "Log warm-up for Bench");
  assert.equal(logLabel("", KINDS, "Bench"), "Log set for Bench");
});

test("a tap cycles through the server's order and back to working", () => {
  assert.deepEqual(["", "warmup", "drop", "failure"].map((k) => nextKind(k, KINDS)), ["warmup", "drop", "failure", ""]);
  assert.equal(nextKind("warmup", []), "");
});

test("the weight box opens on the last working set, never a warm-up", async () => {
  const { lastWeightKg, lastWeightSource } = await import("./lastWeight.js");
  const sets = [{ weight_kg: 80, one_sided: "" }, { weight_kg: 20, one_sided: "", kind: "warmup" }];
  assert.equal(lastWeightKg({ sets }), 80);
  const onlyWarm = { sets: [{ weight_kg: 20, kind: "warmup" }], last: { sets: [{ weight_kg: 75 }] } };
  assert.equal(lastWeightKg(onlyWarm), 75);
  assert.equal(lastWeightSource(onlyWarm), "history");
});

test("the end-of-session line says warm-ups were not counted", async () => {
  const { doneLine } = await import("./sessionChange.js");
  const r = { completion_pct: 33, sets_completed: 1, sets_planned: 3, lifts_done: 1, lifts_planned: 1, warmup_sets: 2 };
  assert.match(doneLine(r), /2 warm-ups not counted$/);
  assert.doesNotMatch(doneLine({ ...r, warmup_sets: 0 }), /warm-up/);
});
