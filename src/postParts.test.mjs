import { test } from "node:test";
import assert from "node:assert/strict";
import { clock, creditText, emptyPart, payLine, rowsFrom, span, toBody, toggleCredit } from "./postParts.js";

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
  assert.deepEqual(body.parts[0], { name: "Verse", start_s: null, end_s: 30, credits: ["ana"] });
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
