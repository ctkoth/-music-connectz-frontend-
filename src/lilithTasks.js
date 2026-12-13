// Lilith's task rows: what a due date and a checklist SAY, and how a search and the Upcoming list order
// them. Pure and tested; the server decides what is late (`overdue`), what a day is (`due_day`) and how
// many lines a checklist holds. Nothing here knows a number or a price.

export function dueText(task, today = new Date()) {
  const day = task?.due_day;
  if (!day) return null;
  const t0 = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const [y, m, d] = day.split("-").map(Number);
  const n = Math.round((Date.UTC(y, m - 1, d) - t0) / 86400000);
  const late = !!task.overdue;
  if (late) return { late, text: n === -1 ? "Due yesterday" : `Due ${-n} days ago` };
  if (n === 0) return { late, text: "Due today" };
  if (n === 1) return { late, text: "Due tomorrow" };
  if (n > 1 && n < 7) return { late, text: `Due in ${n} days` };
  return { late, text: `Due ${day}` };
}

export function checkText(task) {
  const total = Number(task?.check_total) || 0;
  if (!total) return null;
  return `${Number(task.check_done) || 0}/${total}`;
}

// Whether a task matches what was typed: title, note or any checklist line, every word, any case.
export function matches(task, q) {
  const words = String(q || "").toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = [task?.title, task?.note, ...(task?.checklist || []).map((c) => c.text)]
    .join(" ").toLowerCase();
  return words.every((w) => hay.includes(w));
}

// Every list at once, in the board's own order, each hit carrying where it lives.
export function searchAll(buckets, order, q) {
  const out = [];
  for (const key of order) {
    for (const t of buckets?.[key] || []) {
      if (key !== "trash" && matches(t, q)) out.push({ ...t, _in: key });
    }
  }
  return out;
}

// Upcoming reads by date: soonest first, no date last, ties keep their order.
export function byDue(rows) {
  return rows
    .map((t, i) => [t, i])
    .sort(([a, i], [b, j]) => {
      const x = a.due_day || "9999-99-99", y = b.due_day || "9999-99-99";
      return x === y ? i - j : x < y ? -1 : 1;
    })
    .map(([t]) => t);
}

// The body for the due field: blank clears, anything else is what the server will check.
export function dueBody(value) {
  return { due: String(value || "").trim() };
}

export function lineHint(task, limit) {
  const have = (task?.checklist || []).length;
  if (!limit) return "";
  if (have >= limit) return `${have} of ${limit} lines — what is on it stays; a plan above holds more.`;
  return `${have} of ${limit} lines`;
}
