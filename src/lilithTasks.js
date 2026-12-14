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

// Upcoming reads by the day a task comes up: its When date, else its due day; no date last, ties keep their order.
const comesUp = (t) => t.start || t.due_day || "9999-99-99";
export function byDue(rows) {
  return rows
    .map((t, i) => [t, i])
    .sort(([a, i], [b, j]) => {
      const x = comesUp(a), y = comesUp(b);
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

const daysFrom = (day, today) => {
  const t0 = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const [y, m, d] = day.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - t0) / 86400000);
};

// What a When date says: it waits, or it has come. The server says which (`waiting`); this only words it.
export function whenText(task, today = new Date()) {
  if (!task?.start) return null;
  const n = daysFrom(task.start, today);
  if (!task.waiting) return { waiting: false, text: n === 0 ? "Starts today" : `Started ${task.start}` };
  if (n === 1) return { waiting: true, text: "Starts tomorrow" };
  if (n > 1 && n < 7) return { waiting: true, text: `Starts in ${n} days` };
  return { waiting: true, text: `Starts ${task.start}` };
}

export function whenBody(value) {
  return { start: String(value || "").trim() };
}

export function repeatBody(value) {
  return { repeat: String(value || "") };
}

// The label for a task's cadence, from the server's own list, never a typed one.
export function repeatLabel(task, repeats) {
  if (!task?.repeat) return null;
  return (repeats || []).find((r) => r.key === task.repeat)?.label || task.repeat;
}

// How many repeating tasks are held, against the plan's number; "" until the server has said.
export function repeatHint(when) {
  const held = Number(when?.repeating) || 0, cap = when?.repeat_limit;
  if (cap == null) return held ? `${held} repeating` : "";
  return `${held} of ${cap} repeating tasks${held >= cap ? " — every one keeps going; turn one off to add another" : ""}`;
}

// What ticking a repeating task made, in a sentence.
export function nextText(next) {
  return next?.start ? `Next one is in Upcoming for ${next.start}.` : "";
}
