import { test } from "node:test";
import assert from "node:assert/strict";
import { badTime, parseClock, sectionsOf, toggleSkill, clock, creditText, emptyPart, payLine, rowsFrom, span, toBody, toggleCredit } from "./postParts.js";

test("times read as m:ss and a missing time is blank, never 0:00", () => {
  assert.equal(clock(65), "1:05");
  assert.equal(clock(null), "");
  assert.equal(clock(""), "");
  assert.equal(span({ start_s: 0, end_s: 60 }), "0:00 – 1:00");
  assert.equal(span({ start_s: 60, end_s: null }), "from 1:00");
  assert.equal(span({}), "");
});

test("a blank time goes to the server as null so the part is paid an equal share", () => {
  const body = toBody([{ name: " Verse ", start_s: "", end_s: "30", credits: ["ana"] }]);
  assert.deepEqual(body.parts[0], { name: "Verse", start_s: null, end_s: 30, credits: ["ana"], skills: {} });
});

test("rows round-trip and credits toggle", () => {
  const rows = rowsFrom([{ name: "Hook", start_s: null, end_s: 20, credits: ["ana"] }]);
  assert.equal(rows[0].start_s, "");
  assert.deepEqual(toggleCredit(rows[0], "ben").credits, ["ana", "ben"]);
  assert.deepEqual(toggleCredit(toggleCredit(rows[0], "ben"), "ben").credits, ["ana"]);
  assert.deepEqual(emptyPart("ana").credits, ["ana"]);
});

test("the pay line says what rating does, and how far off it is", () => {
  assert.match(payLine({ raters: 2, needed: 3, median: 8 }), /2 of 3 raters/);
  assert.match(payLine({ raters: 6, needed: 3, median: 9, pays_pct: 140 }), /Pays 140% of its share/);
});

test("an empty credit list reads as the author's", () => {
  assert.equal(creditText([], "ana"), "@ana");
  assert.equal(creditText(["ana", "ben"], "ana"), "@ana, @ben");
});

test("the coach alone is enough, and the line says it scored the whole take", () => {
  const line = payLine({ raters: 0, counted: 3, needed: 3, median: 9, pays_pct: 140, coach: { median: 9, votes: 3 } });
  assert.match(line, /Pays 140%/);
  assert.match(line, /AI coach \(9\/10, counts as 3, for the whole take\)/);
});

test("times are typed the way people write them", () => {
  assert.deepEqual(["1:16", "1.16", ".20", "0:20", "76", "", null].map(parseClock), [76, 76, 20, 20, 76, "", ""]);
  assert.equal(parseClock("1:75"), null);
  assert.equal(badTime([{ start_s: "0:20", end_s: "soon" }]), "soon");
  const [r] = rowsFrom([{ name: "V", start_s: 20, end_s: 76 }]);
  assert.deepEqual([r.start_s, r.end_s, toBody([r]).parts[0].end_s], ["0:20", "1:16", 76]);
});

test("skillz follow the people credited on the part", () => {
  const row = toggleSkill(toggleSkill(emptyPart("ana"), "ana", "rapping"), "ben", "drums");
  assert.deepEqual(toBody([row]).parts[0].skills, { ana: ["rapping"] });
});

test("a verse with a rapper, a drummer and the beat is one section with three numbers", () => {
  const at = { label: "Verse 1", from: 20, to: 76 };
  const out = sectionsOf([{ ...at, exact: 7.8, who: ["usera"] }, { ...at, exact: 6.1, job: "Drummer" }, { ...at, exact: 8, job: "Beat & production" },
    { label: "Hook", score: 5 }, { label: "Outro" }]);
  assert.deepEqual(out.map((s) => [s.label, s.time, s.scores.map((x) => x.exact)]), [["Verse 1", "0:20 – 1:16", [7.8, 6.1, 8]], ["Hook", "", [5]]]);
});
