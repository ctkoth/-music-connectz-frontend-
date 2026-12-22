import { test } from "node:test";
import assert from "node:assert/strict";
import { spanOf, sortCards, filterCards, timeline, calendarMonth, monthTicks, dayNum, baselineSpanOf, slipWords } from "./sondayViews.js";

const C = (id, o = {}) => ({ id, position: id, title: `card ${id}`, column: 1, ...o });

test("a card with no date has no span; a due date alone is one day", () => {
  assert.equal(spanOf(C(1)), null);
  assert.deepEqual(spanOf(C(1, { due_date: "2026-12-05" })), { start: dayNum("2026-12-05"), end: dayNum("2026-12-05"), single: true, open: false });
  const s = spanOf(C(1, { start_date: "2026-12-01", due_date: "2026-12-05" }));
  assert.equal(s.end - s.start, 4);
  assert.equal(spanOf(C(1, { start_date: "2026-12-01" })).open, true);
});

test("sorting puts a missing value last in both directions", () => {
  const cards = [C(1), C(2, { due_date: "2026-12-09" }), C(3, { due_date: "2026-12-01" })];
  assert.deepEqual(sortCards(cards, "due_date", "asc").map((c) => c.id), [3, 2, 1]);
  assert.deepEqual(sortCards(cards, "due_date", "desc").map((c) => c.id), [2, 3, 1]);
});

test("sorting by column follows the board's column order, not the id", () => {
  const cols = [{ id: 7, position: 1 }, { id: 9, position: 0 }];
  const cards = [C(1, { column: 7 }), C(2, { column: 9 })];
  assert.deepEqual(sortCards(cards, "column", "asc", cols).map((c) => c.id), [2, 1]);
});

test("filters: words, overdue, this week, no date", () => {
  const today = "2026-12-03";
  const cards = [
    C(1, { title: "Mix the EP", due_date: "2026-12-01" }),
    C(2, { title: "Cover art", start_date: "2026-12-02", due_date: "2026-12-20" }),
    C(3, { title: "Press kit" }),
    C(4, { title: "Tour", due_date: "2027-02-01" }),
  ];
  assert.deepEqual(filterCards(cards, { q: "ep mix" }, today).map((c) => c.id), [1]);
  assert.deepEqual(filterCards(cards, { when: "overdue" }, today).map((c) => c.id), [1]);
  assert.deepEqual(filterCards(cards, { when: "week" }, today).map((c) => c.id), [2]);
  assert.deepEqual(filterCards(cards, { when: "none" }, today).map((c) => c.id), [3]);
});

test("timeline: undated cards are listed apart, never placed", () => {
  const t = timeline([C(1), C(2, { start_date: "2026-12-01", due_date: "2026-12-03" })], "2026-12-02");
  assert.deepEqual(t.undated.map((c) => c.id), [1]);
  assert.equal(t.rows.length, 1);
  assert.ok(t.days >= 14);
  const r = t.rows[0];
  assert.ok(r.left > 0 && r.left + r.width <= 1);
  assert.ok(Math.abs(r.width - 3 / t.days) < 1e-9);
  assert.ok(t.today > r.left && t.today < r.left + r.width);
});

test("timeline with nothing dated says so", () => {
  const t = timeline([C(1)]);
  assert.equal(t.rows.length, 0);
  assert.equal(t.undated.length, 1);
});

test("calendar: Monday-first weeks, a card on its due day, a start-only card flagged", () => {
  const m = calendarMonth([
    C(1, { start_date: "2026-11-20", due_date: "2026-12-05" }),
    C(2, { start_date: "2026-12-10" }),
    C(3),
  ], 2026, 11);
  assert.equal(m.weeks[0][0].iso, "2026-11-30");          // 1 Dec 2026 is a Tuesday
  const days = m.weeks.flat();
  assert.deepEqual(days.find((d) => d.iso === "2026-12-05").items.map((i) => i.card.id), [1]);
  assert.equal(days.find((d) => d.iso === "2026-12-10").items[0].starts, true);
  assert.deepEqual(m.undated.map((c) => c.id), [3]);
  assert.equal(m.inMonth, 2);
  assert.ok(m.weeks.every((w) => w.length === 7));
});

test("month ticks start at the range's month and mark each 1st", () => {
  const t = monthTicks("2026-11-25", "2027-01-10");
  assert.deepEqual(t.map((x) => x.label), ["Nov 2026", "Dec", "Jan 2027"]);
  assert.equal(t[0].left, 0);
});

test("a card never agreed has no plan span and no slip words", () => {
  assert.equal(baselineSpanOf(C(1, { start_date: "2026-12-01", due_date: "2026-12-05" })), null);
  assert.equal(slipWords(C(1, { due_slip_days: null })), null);
  assert.equal(slipWords(C(1)), null);
});

test("the plan is a span of its own, judged by the due date", () => {
  const card = C(1, { baseline_start: "2026-12-01", baseline_due: "2026-12-05", due_slip_days: 3, start_slip_days: 0 });
  const plan = baselineSpanOf(card);
  assert.equal(plan.end - plan.start, 4);
  assert.equal(slipWords(card), "3 days late");
});

test("slip words say early as early, and one day as one day", () => {
  assert.equal(slipWords(C(1, { due_slip_days: 0 })), "on the plan");
  assert.equal(slipWords(C(1, { due_slip_days: 1 })), "1 day late");
  assert.equal(slipWords(C(1, { due_slip_days: -7 })), "7 days early");
});

test("a plan that reaches past the live dates widens the chart so it is drawn", () => {
  // The live bar ends on the 10th; the agreed plan ran to the 20th and slipped.
  const t = timeline([C(1, { start_date: "2026-12-01", due_date: "2026-12-10",
    baseline_start: "2026-12-01", baseline_due: "2026-12-20", due_slip_days: -10 })]);
  assert.ok(t.to >= "2026-12-20", `chart ends ${t.to}`);
  const row = t.rows[0];
  assert.ok(row.plan, "row carries its plan");
  assert.ok(row.plan.width > row.width, "the plan is the longer bar");
  assert.equal(row.slip, "10 days early");
});

test("a card with no plan leaves the timeline exactly as it was", () => {
  const t = timeline([C(1, { start_date: "2026-12-01", due_date: "2026-12-05" })]);
  assert.equal(t.rows[0].plan, null);
  assert.equal(t.rows[0].slip, null);
});
