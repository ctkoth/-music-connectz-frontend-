// Pure helpers for BudgetZ wave 2 (recurring bills and pay). Every rule is the server's (apps/economy/budgetz_rules.py);
// this words what it sent and builds what is sent. Nothing here reads import.meta.env, so it runs under plain node.
import { usd } from "./budgetImport.js";

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// The body for creating or editing a rule. Weekly sends a weekday 0-6, monthly a day 1-31; both are the server's checks.
export function ruleBody(f) {
  const day = Number(f.day);
  return {
    kind: f.kind, amount: f.amount, category: f.category, note: (f.note || "").trim(), cadence: f.cadence,
    day: Number.isFinite(day) ? day : (f.cadence === "weekly" ? 0 : 1),
    starts: f.starts || undefined, ends: f.ends || null,
  };
}

// What is still missing before Save can work. Empty when the form is complete.
export function formProblem(f) {
  if (!String(f.amount || "").trim()) return "Enter an amount.";
  const day = Number(f.day);
  if (f.cadence === "weekly" ? !(day >= 0 && day <= 6) : !(day >= 1 && day <= 31)) return "Pick a day.";
  if (f.ends && f.starts && f.ends < f.starts) return "It can't end before it starts.";
  return "";
}

export const defaultForm = (categories = []) => ({
  kind: "expense", amount: "", category: categories.includes("Bills") ? "Bills" : (categories[0] || "Bills"),
  note: "", cadence: "monthly", day: 1, starts: "", ends: "",
});

const STATE_WORD = { pending: "due", later: "later this month", posted: "posted", skipped: "skipped" };
export const stateWord = (s) => STATE_WORD[s] || s;

// Occurrences of one rule that can be posted now: due, and neither posted nor skipped.
export const dueOccurrences = (rule) => (rule.occurrences || []).filter((o) => o.state === "pending");

export const dueCount = (rules) => (rules || []).reduce((n, r) => n + (r.active ? dueOccurrences(r).length : 0), 0);

// "Oct 1" from a YYYY-MM-DD, with no timezone arithmetic (a date string is a calendar day, not an instant).
export function dayText(iso) {
  const [, m, d] = String(iso || "").split("-");
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return m && d ? `${names[Number(m) - 1]} ${Number(d)}` : "";
}

// What is still due this month, in words. Direction is stated, never judged.
export function stillDueLine(t) {
  if (!t) return "";
  const out = t.still_due_out_cents || 0;
  const inc = t.still_due_in_cents || 0;
  if (!out && !inc) return "Nothing still due this month.";
  const parts = [];
  if (out) parts.push(`${usd(out)} out`);
  if (inc) parts.push(`${usd(inc)} in`);
  return `Still due this month: ${parts.join(" and ")}.`;
}

export const leftIfPostedLine = (t) => (t && (t.still_due_out_cents || t.still_due_in_cents)
  ? `Left if each is posted at its amount: ${usd(t.left_if_posted_cents)} (now ${usd(t.left_cents)}).` : "");

// The state of auto-posting, in one sentence the server's note then backs up.
export function autoState(d) {
  if (!d) return "off";
  if (d.auto_running) return "on";
  if (d.auto_on) return "resting";
  return d.can_auto ? "off" : "locked";
}
