// BudgetZ wave 5: split one line across categories. Pure words and arithmetic; the server (budgetz_split.py) decides, and its
// refusal is shown as it came. Nothing here changes a total: the parts must add to the line exactly.
export const MAX_PARTS = 8;

const cents = (raw) => {
  const v = Math.round(Number(String(raw ?? "").replace(/[$,\s]/g, "")) * 100);
  return Number.isFinite(v) && v > 0 ? v : null;
};
const blank = (p) => String(p.amount ?? "").trim() === "";
export const usdText = (c) => `$${(Math.abs(c) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Two rows to start: the line's own category first, a second to fill in. The last row's blank amount means "the rest".
export const startParts = (line) => [
  { category: line.category, amount: "", note: "" },
  { category: line.category === "Other" ? "Food" : "Other", amount: "", note: "" },
];

// How much of the line is still to be given to a part: the line minus every part that has an amount (a blank last one is the rest).
export function leftCents(line, parts) {
  return line.amount_cents - parts.reduce((s, p) => s + (cents(p.amount) || 0), 0);
}

// The sentence for what is left, before anything is pressed.
export function leftLine(line, parts) {
  const left = leftCents(line, parts);
  const last = parts[parts.length - 1];
  if (left === 0) return { ok: !blank(last) ? true : false, text: blank(last) ? "The other parts use the whole amount, so the last one has nothing." : "Adds up exactly." };
  if (left > 0) return { ok: blank(last), text: blank(last) ? `${usdText(left)} goes to the last part.` : `${usdText(left)} short of the line's ${usdText(line.amount_cents)}.` };
  return { ok: false, text: `${usdText(left)} over the line's ${usdText(line.amount_cents)}.` };
}

// What would stop the press. The server says the same; this saves a round trip and never decides.
export function splitProblem(line, parts) {
  if (parts.length < 2) return "A split needs at least two parts.";
  if (parts.length > MAX_PARTS) return `A line splits into at most ${MAX_PARTS} parts.`;
  for (let i = 0; i < parts.length; i++) {
    if (blank(parts[i]) ? i !== parts.length - 1 : cents(parts[i].amount) === null) return "Every part needs an amount above zero.";
  }
  const l = leftLine(line, parts);
  return l.ok ? "" : l.text;
}

// The body: only what the server reads. A blank amount is sent blank so the last part takes the rest.
export const splitBody = (parts) => ({
  parts: parts.map((p) => ({ category: p.category, amount: blank(p) ? "" : String(p.amount), note: p.note || "" })),
});
