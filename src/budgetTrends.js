// BudgetZ wave 3 — the pure half of the trends table and the rollover words. The numbers (every month's totals, each category's
// spending per month, what a category carried over) are the server's (`budgetz.py`); this only shapes them for the screen.
import { usd } from "./budgetImport.js";

export const MONTH_CHOICES = [3, 6, 12];

// "2026-07" -> "Jul 26": short enough for a column on a phone.
export function monthShort(m) {
  const [y, mo] = String(m || "").split("-").map(Number);
  if (!y || !mo) return String(m || "");
  return `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][mo - 1]} ${String(y).slice(2)}`;
}

// A bar's width as a share of the biggest value in the row. Zero stays zero (a month with nothing is an empty bar, not a sliver).
export function barPct(value, max) {
  if (!max || !value || value <= 0) return 0;
  return Math.max(4, Math.round((value / max) * 100));
}

// Average per month, over the months that had any lines at all — a month with nothing entered is not a month of spending nothing.
// None (not 0) when no month in the window had a line.
export function averageOf(total, activeMonths) {
  return activeMonths > 0 ? Math.round(total / activeMonths) : null;
}

// One plain sentence per row: where the window's total came from. Never a verdict: more is not good or bad.
export function categoryLine(c, activeMonths) {
  const avg = averageOf(c.total_cents, activeMonths);
  if (!c.total_cents) return "Nothing filed under this in these months.";
  return `${usd(c.total_cents)} in all${avg != null ? ` · about ${usd(avg)} a month across the ${activeMonths} month${activeMonths === 1 ? "" : "s"} with lines` : ""}`;
}

// The rollover control's words, before anything is pressed.
export const ROLLOVER_HELP =
  "Carry unspent to next month: what you didn't use of this limit is added to next month's. Overspending is not taken off. It starts from now and never reaches back.";

export function carriedLine(c) {
  if (!c || !c.rollover) return "";
  if (!c.carried_cents) return "carrying nothing in yet";
  return `${usd(c.carried_cents)} carried in → ${usd(c.available_cents)} available`;
}
