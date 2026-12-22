// Every "built" or "in part" row in compare.js is a claim about the code; this checks each one's proof against the code itself.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { COMPARE, STATUS, summary, tally } from "./compare.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const SHARED_WINDOWS = ["midi", "synth", "vst", "pitched", "video", "split"];          // Workspace adds these to every DAW
const FILES = {
  arsenal: "Arsenal", fruitymobius: "FruityMobius", formulawon: "FormulaWon", intuition: "Intuition",
  witchcraft: "Witchcraft", azrael: "Azrael", trumptoupee: "TrumpToupee", studiodragon: "StudioDragon",
};

// The workflow objects live in .jsx files node cannot import, so they are read as text.
function workflow(app) {
  const src = fs.readFileSync(path.join(here, "..", "apps", `${FILES[app]}.jsx`), "utf8");
  const m = src.match(/windows:\s*\[([^\]]*)\]/);
  const windows = m ? [...m[1].matchAll(/"([a-z]+)"/g)].map((x) => x[1]) : ["edit", "mix"];
  const flags = [...src.matchAll(/^\s*([a-zA-Z]+):\s*true\b/gm)].map((x) => x[1]);
  const appKey = src.match(/app:\s*"([a-z]+)"/)?.[1];
  return { windows: [...windows, ...SHARED_WINDOWS], flags, appKey };
}

test("every DAW in DawZ has a comparison, keyed by its own app name", () => {
  assert.deepEqual(Object.keys(COMPARE).sort(), Object.keys(FILES).sort());
  for (const app of Object.keys(FILES)) assert.equal(workflow(app).appKey, app);
});

test("every row is well formed, and a 'not yet' row claims nothing", () => {
  for (const [app, c] of Object.entries(COMPARE)) {
    assert.ok(c.name && c.inspiration, app);
    const seen = new Set();
    for (const r of c.rows) {
      assert.ok(r.f && r.how, `${app}: ${JSON.stringify(r)}`);
      assert.ok(r.s in STATUS, `${app} ${r.f}: status ${r.s}`);
      assert.ok(!seen.has(r.f), `${app} lists "${r.f}" twice`);
      seen.add(r.f);
      if (r.s === "no") assert.equal(r.proof, undefined, `${app} ${r.f}: a "not yet" row carries no proof`);
      else assert.ok(r.proof, `${app} ${r.f}: a "${r.s}" row needs a proof`);
    }
  }
});

test("every proof points at something that exists in the code", async () => {
  const mods = {};
  for (const [app, c] of Object.entries(COMPARE)) {
    const wf = workflow(app);
    for (const r of c.rows.filter((x) => x.proof)) {
      const p = r.proof;
      if (p.window) assert.ok(wf.windows.includes(p.window), `${app} "${r.f}": no ${p.window} window in ${wf.windows}`);
      else if (p.flag) assert.ok(wf.flags.includes(p.flag), `${app} "${r.f}": workflow has no ${p.flag} flag`);
      else if (p.mod) {
        mods[p.mod] ||= await import(`./${p.mod}.js`);
        assert.ok(p.name in mods[p.mod], `${app} "${r.f}": ${p.mod}.js exports no ${p.name}`);
      } else assert.fail(`${app} "${r.f}": unknown proof ${JSON.stringify(p)}`);
    }
  }
});

test("Arsenal answers for the Pro Tools features this repo has said it has", () => {
  const rows = Object.fromEntries(COMPARE.arsenal.rows.map((r) => [r.f, r.s]));
  for (const f of ["Crossfades", "VCA masters", "Solo In Place / AFL / PFL", "Freeze, Commit, Consolidate", "Playlists"]) assert.equal(rows[f], "yes", f);
  assert.equal(rows["Beat Detective"], "part");
  for (const f of ["Tempo and meter changes", "Elastic Audio", "A clip on top hides the one under it"]) assert.equal(rows[f], "yes", f);
});

test("the summary is counts, never a percentage", () => {
  const t = tally(COMPARE.arsenal.rows);
  assert.equal(t.yes + t.part + t.no, t.total);
  const s = summary("arsenal");
  assert.match(s, /^Arsenal vs Pro Tools: \d+ built, \d+ in part, \d+ not yet$/);
  assert.doesNotMatch(s, /%/);
  assert.equal(summary("nope"), "");
});
