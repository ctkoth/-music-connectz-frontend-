import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { personalityApps, PERSONALITY_TABS, nextForLastLetter } from "./personalityApps.js";
import { appsFor } from "./beginnerApps.js";

test("nothing declared gets nothing; one letter per declared axis comes first", () => {
  assert.deepEqual(personalityApps(""), []);
  assert.deepEqual(personalityApps("----"), []);
  const a = personalityApps("IN--");
  assert.deepEqual(a.map((x) => x.letter).slice(0, 2), ["I", "N"]);
  assert.ok(a.every((x) => x.why));
});
test("a repeat is never offered twice, and the limit holds", () => {
  const a = personalityApps("ESFJ", 3);
  assert.equal(a.length, 3);
  assert.equal(new Set(a.map((x) => x.tab)).size, 3);
});
test("every suggested tab is a real tab", () => {
  const app = fs.readFileSync(new URL("./App.jsx", import.meta.url), "utf8") + fs.readFileSync(new URL("./toolzMenuData.js", import.meta.url), "utf8");
  for (const t of PERSONALITY_TABS) assert.ok(app.includes(`"${t}"`) || app.includes(`${t}:`), t);
});
test("Lilith is offered first to every type ending in J and never to one ending in P", () => {
  for (const a of "EI") for (const b of "NS") for (const c of "TF") {
    assert.equal(personalityApps(a + b + c + "J")[0].tab, "lilith");
    assert.equal(nextForLastLetter(a + b + c + "J").tab, "lilith");
    const p = a + b + c + "P";
    const shown = [...personalityApps(p), ...appsFor([], 6, p), nextForLastLetter(p)].map((x) => x.tab);
    assert.ok(!shown.includes("lilith"), p);
  }
  // Said nothing about J or P: the starter list is unchanged, and no next move is invented.
  assert.ok(appsFor([], 6, "IN--").some((x) => x.tab === "lilith"));
  assert.equal(nextForLastLetter("INF-"), null);
});
