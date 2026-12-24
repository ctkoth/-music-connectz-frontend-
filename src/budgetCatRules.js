// BudgetZ wave 6: category rules. Words and request bodies only: which line a rule takes, the plan's number and every refusal are the
// server's (`budgetz/catrules/`, backend budgetz_catrules.py). A rule is plain text, a category, and optionally "money out only" or "money in only".
// It only ever moves a line still in Other, and changes the category and nothing else. Pure, so it runs under plain node.

export const MIN_TEXT = 3;
export const UNFILED = "Other";

/** The sentence that stops a press before a round trip, or "" when the server will take it. The server still decides. */
export function problem({ contains, category }) {
  if (String(contains || "").trim().length < MIN_TEXT) return `Type at least ${MIN_TEXT} characters to look for.`;
  if (!String(category || "").trim()) return "Pick a category to file into.";
  if (String(category).trim().toLowerCase() === UNFILED.toLowerCase()) return "Pick a category other than Other: a rule that files into Other does nothing.";
  return "";
}

/** Only the fields that carry a value, so a blank kind means "either" and nothing else is sent. */
export const ruleBody = ({ contains, category, kind }) => ({ contains: String(contains || "").trim(), category: String(category || "").trim(), kind: kind || "" });

/** What one rule would take right now, in words ("takes 3 lines in Other today"). */
export function takesLine(rule) {
  const n = Number(rule?.would_file) || 0;
  return n === 0 ? "no line in Other matches yet" : `would file ${n} line${n === 1 ? "" : "s"} now`;
}

/** The apply preview in plain words, or "" when there is nothing to say. */
export function applyLine(p) {
  if (!p) return "";
  if (!p.would_move) return p.looked_at ? `Looked at ${p.looked_at} line${p.looked_at === 1 ? "" : "s"} in Other: none match a rule.` : "No lines are in Other.";
  const by = (p.by_category || []).map((c) => `${c.n} → ${c.category}`).join(", ");
  return `Would move ${p.would_move} of ${p.looked_at} line${p.looked_at === 1 ? "" : "s"} out of Other: ${by}.`;
}

/** After applying, said as a fact. */
export const appliedLine = (p) => (p && p.moved != null ? `Moved ${p.moved} line${p.moved === 1 ? "" : "s"}. ${p.unfiled} still in Other.` : "");

/** The apply button is live only after a preview that found something. `dry` is explicit both ways, so a preview can never move a line. */
export const canApply = (p) => !!p && p.dry === true && p.would_move > 0;
export const applyBody = (dry) => ({ dry: dry !== false });
