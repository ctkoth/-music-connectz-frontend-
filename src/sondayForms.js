// Sonday forms and the dashboard: pure, so they are tested under node.
// What a form may ask, who can reach it, what a refusal says and every figure on the dashboard are
// the server's (sonday_forms.py). This builds the link, works out what is still missing before a
// press, and shapes what is sent.

const TOKEN = /[?&]form=([\w-]{8,32})(?:&|$)/;

// The address a form is shared at. The token is the whole key, so it is the only thing in it.
export function formLink(token, origin = "") {
  return `${origin}/sonday?form=${token}`;
}

// The token in a query string, or "" when there is none (or it could not be one).
export function readFormToken(search = "") {
  const m = TOKEN.exec(String(search || ""));
  return m ? m[1] : "";
}

export const isEmpty = (v) => v === undefined || v === null || (typeof v === "string" && v.trim() === "");

// The first thing still missing before Send, in words — or "" when nothing is. A required
// tickbox has to be ticked; every other required question has to hold something.
export function firstMissing(questions = [], draft = {}) {
  for (const q of questions) {
    if (!q.required) continue;
    if (q.kind === "checkbox") {
      if (draft[q.target] !== true) return `“${q.label}” needs to be ticked.`;
    } else if (isEmpty(draft[q.target])) return `“${q.label}” is needed.`;
  }
  return "";
}

// What is sent: only answered questions. A number goes as a number, a blank is left out, and an
// unticked box is left out unless the form says the box matters (the server decides, not this).
export function answersBody(questions = [], draft = {}) {
  const out = {};
  for (const q of questions) {
    const v = draft[q.target];
    if (q.kind === "checkbox") {
      if (v === true || v === false) out[q.target] = v;
    } else if (!isEmpty(v)) {
      out[q.target] = q.kind === "number" ? Number(v) : typeof v === "string" ? v.trim() : v;
    }
  }
  return out;
}

// The manager keeps questions as a list of targets with a label and a required flag. Ticking a
// target adds it (with its own label), unticking removes it — never the title, which is always asked.
export function toggleTarget(questions, targets, target) {
  if (target === "title") return questions;
  if (questions.some((q) => q.target === target)) return questions.filter((q) => q.target !== target);
  const t = targets.find((x) => x.target === target);
  return t ? [...questions, { target, label: t.label, required: false }] : questions;
}

export function setQuestion(questions, target, patch) {
  return questions.map((q) => (q.target === target ? { ...q, ...patch, required: target === "title" ? true : (patch.required ?? q.required) } : q));
}

// What a manager row sends back: only what the server reads.
export function questionsBody(questions = []) {
  return questions.map((q) => ({ target: q.target, label: q.label, required: !!q.required }));
}

// "3 of 5 left today" for the person filling it in.
export function leftLine(left, per) {
  if (left <= 0) return `You've used your ${per} for today.`;
  return `${left} of ${per} left today`;
}

// ---- dashboard ----

// A share of the total, or null when there is no total: a percentage of nothing is not 0%.
export function share(n, total) {
  return total > 0 ? Math.round((n / total) * 100) : null;
}

// The date buckets in the order a reader scans them, labelled. They partition the cards.
export function dateRows(dates = {}) {
  return [
    { key: "overdue", label: "Overdue", n: dates.overdue || 0, tone: "ember" },
    { key: "due_week", label: "Due in 7 days", n: dates.due_week || 0 },
    { key: "due_later", label: "Due later", n: dates.due_later || 0 },
    { key: "no_date", label: "No date", n: dates.no_date || 0 },
    { key: "finished", label: "In the last column", n: dates.finished || 0, tone: "good" },
  ];
}

// Bar heights 0..1 for the per-day series, relative to the busiest day. An all-zero series is
// all zeros, never a divide by nothing.
export function barHeights(perDay = []) {
  const max = Math.max(0, ...perDay.map((d) => d.n));
  return perDay.map((d) => ({ ...d, h: max > 0 ? d.n / max : 0 }));
}

// A figure's coverage, in words: "2 of 3 cards".
export const coverage = (row) => `${row.cards} of ${row.of} cards`;
