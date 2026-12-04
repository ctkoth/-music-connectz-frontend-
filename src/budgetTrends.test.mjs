import test from "node:test";
import assert from "node:assert/strict";
import { monthShort, barPct, averageOf, categoryLine, carriedLine, MONTH_CHOICES } from "./budgetTrends.js";

test("months read short and survive junk", () => {
  assert.equal(monthShort("2026-07"), "Jul 26");
  assert.equal(monthShort("2026-12"), "Dec 26");
  assert.equal(monthShort("nope"), "nope");
  assert.deepEqual(MONTH_CHOICES, [3, 6, 12]);
});

test("a bar is a share of the biggest, and nothing is an empty bar", () => {
  assert.equal(barPct(50, 100), 50);
  assert.equal(barPct(100, 100), 100);
  assert.equal(barPct(0, 100), 0);
  assert.equal(barPct(1, 1000), 4);
  assert.equal(barPct(5, 0), 0);
});

test("the average is over months that had lines, and is null rather than 0 when none did", () => {
  assert.equal(averageOf(900, 3), 300);
  assert.equal(averageOf(900, 0), null);
});

test("a row says where the total came from, and that an empty row is empty", () => {
  assert.match(categoryLine({ total_cents: 30000 }, 3), /\$300\.00 in all · about \$100\.00 a month across the 3 months with lines/);
  assert.match(categoryLine({ total_cents: 5000 }, 1), /1 month with lines/);
  assert.match(categoryLine({ total_cents: 0 }, 4), /Nothing filed/);
});

test("the rollover line states what was carried and what is available", () => {
  assert.equal(carriedLine({ rollover: false }), "");
  assert.match(carriedLine({ rollover: true, carried_cents: 0 }), /nothing in yet/);
  assert.match(carriedLine({ rollover: true, carried_cents: 2500, available_cents: 12500 }), /\$25\.00 carried in → \$125\.00 available/);
});
