// Pure helpers for BudgetZ wave 1. Every rule is the server's (apps/economy/budgetz.py); this words what it sent
// and builds what is sent. Nothing here reads import.meta.env, so it runs under plain node.

export const usd = (c) => `${c < 0 ? "−" : ""}$${(Math.abs(c || 0) / 100).toFixed(2)}`;

// A signed change: "+$12.00" / "−$5.00" / "no change". Direction is stated, never judged.
export function changeText(c) {
  if (!c) return "no change";
  return `${c > 0 ? "+" : "−"}$${(Math.abs(c) / 100).toFixed(2)}`;
}

// The line under the compare card. `prev` is null when last month has nothing in it.
export function compareLine(cmp) {
  if (!cmp) return "";
  if (!cmp.prev) return cmp.why_none || "";
  const s = cmp.change.spent_cents;
  const i = cmp.change.income_cents;
  const word = (c, up, down) => (c === 0 ? "the same" : `${changeText(c).slice(1)} ${c > 0 ? up : down}`);
  return `Out ${word(s, "more", "less")} than ${cmp.prev_month} · In ${word(i, "more", "less")}`;
}

// What the import preview says, in plain words.
export function previewLine(p) {
  if (!p) return "";
  const parts = [`${p.read} line${p.read === 1 ? "" : "s"} read`];
  parts.push(`${p.new} new`);
  if (p.already_in) parts.push(`${p.already_in} already here`);
  if (p.filed_by_rules) parts.push(`${p.filed_by_rules} filed by your rules`);
  if (p.rejected_n) parts.push(`${p.rejected_n} couldn't be read`);
  return parts.join(" · ");
}

// Whether the Import button should be live: only after a preview that found something new.
export const canImport = (p) => !!p && p.dry === true && p.new > 0;

// The body for an import press. `dry` is explicit both ways so a preview can never add by accident.
export const importBody = (csv, { dry, negativeIsExpense }) => ({
  csv, dry: !!dry, negative_is_expense: negativeIsExpense !== false,
});

// Which fields of an edit actually changed — only those are sent, so editing one value cannot overwrite another.
export function editBody(line, form) {
  const out = {};
  if (form.category !== line.category) out.category = form.category;
  if ((form.note || "") !== (line.note || "")) out.note = form.note || "";
  if (!form.arrived) {
    if (form.kind !== line.kind) out.kind = form.kind;
    if (Math.round(Number(form.amount) * 100) !== line.amount_cents) out.amount = form.amount;
    if (form.on !== line.on) out.on = form.on;
  }
  return out;
}

// A line from a bank, a CSV or Music ConnectZ keeps what it arrived with. A rule's line is the member's own to correct.
export const isArrived = (l) => !!l.source && l.source !== "manual" && l.source !== "rule" && l.source !== "split";

// The query for the month's lines. Empty filters add nothing.
export function listQuery(month, { q, category, kind } = {}) {
  const p = new URLSearchParams({ month });
  if (q && q.trim()) p.set("q", q.trim());
  if (category) p.set("category", category);
  if (kind) p.set("kind", kind);
  return `?${p.toString()}`;
}
