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

// A reminder: which day it is about and when it goes. The day, the modes, the plan's count and every refusal are the
// server's; this only words them and builds what is sent.
export function remindBody(mode, hour) {
  const body = { remind: String(mode || "") };
  if (mode && Number.isInteger(Number(hour))) body.remind_hour = Number(hour);
  return body;
}

export function hourBody(hour) {
  return { remind_hour: Number(hour) };
}

export function hourLabel(h) {
  const n = Number(h);
  if (!Number.isInteger(n) || n < 0 || n > 23) return "";
  const ampm = n < 12 ? "am" : "pm";
  return `${n % 12 === 0 ? 12 : n % 12}:00 ${ampm}`;
}

export function remindLabel(task, reminds) {
  if (!task?.remind) return null;
  return (reminds || []).find((r) => r.key === task.remind)?.label || task.remind;
}

// What the row and the panel say: "Reminds Dec 20, 9:00 am" or why it is resting.
export function remindText(task) {
  if (!task?.remind) return null;
  if (!task.remind_day) {
    return { resting: true, text: task.remind === "start" ? "Reminder resting: it needs a When date" : "Reminder resting: it needs a due date" };
  }
  return { resting: false, text: `Reminds ${task.remind_day}, ${hourLabel(task.remind_hour)}` };
}

// How many reminders are held, against the plan's number; "" until the server has said.
export function remindHint(when) {
  const held = Number(when?.reminding) || 0, cap = when?.remind_limit;
  if (cap == null) return held ? `${held} with a reminder` : "";
  return `${held} of ${cap} tasks with a reminder${held >= cap ? " — every one keeps firing; turn one off to add another" : ""}`;
}

// Wave 14: snooze a reminder that has gone off. The lengths, whether one is allowed and the time it ends are the server's.
export const snoozeBody = (key) => ({ for: key === "off" ? "off" : String(key || "") });

/** What the panel says about a snooze: null when there is nothing to offer or show. `now` is a Date, for tests. */
export function snoozeText(task, now = new Date()) {
  if (!task?.remind) return null;
  if (task.snoozed_until) {
    const d = new Date(task.snoozed_until);
    if (Number.isNaN(d.getTime())) return null;
    const same = d.toDateString() === now.toDateString();
    const when = same ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      : d.toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" });
    return { snoozed: true, text: `Snoozed until ${when}` };
  }
  return task.can_snooze ? { snoozed: false, text: "This reminder has gone off. Put it off:" } : null;
}

// Wave 4: a repeat can end, and can be counted from the day it is ticked. The server decides what is valid.
export function afterBody(on) {
  return { repeat_after: !!on };
}

export function untilBody(value) {
  return { repeat_until: String(value || "").trim() };
}

// Wave 6: a repeat can be counted. "" clears it; the server refuses anything that is not a whole number 1-365.
export function timesBody(value) {
  return { repeat_times: String(value ?? "").trim() };
}

// The sentence under a repeat's refinements: when it stops, and a warning that this tick is the last one.
export function untilText(task) {
  if (!task?.repeat) return null;
  const n = task.repeat_times, until = task.repeat_until;
  if (n == null && !until) return null;
  const parts = [];
  if (n != null) parts.push(n <= 1 ? "this is the last time" : `${n} times in all, this one included`);
  if (until) parts.push(`until ${until}`);
  const said = parts.join(", ");
  return task.repeat_last ? `Ticking it is the last one: ${said}.` : `Repeats ${said}.`;
}

// Projects: a name for a group of tasks. The count, the refusals and what finishing means are the server's.
export function projectBody(id) {
  return { project: id ? Number(id) : null };
}

// "3 of 7 done": two counts, never a percentage.
export function projectCounts(p) {
  const t = Number(p?.tasks_total) || 0, d = Number(p?.tasks_done) || 0;
  return t ? `${d} of ${t} done` : "no tasks yet";
}

export function projectHint(projects) {
  const held = Number(projects?.open) || 0, cap = projects?.limit;
  if (cap == null) return held ? `${held} open` : "";
  return `${held} of ${cap} open projects${held >= cap ? " — every one stays; finish or delete one to add another" : ""}`;
}

// Headings: sections inside a project. The bound, the note and refusals are the server's.
export function headingBody(id) {
  return { heading: id ? Number(id) : null };
}

export function headingHint(project) {
  const n = (project?.headings || []).length, max = project?.headings_max;
  return max ? `${n} of ${max} headings in this project${n >= max ? " — every one stays; delete one to add another" : ""}` : "";
}

// "Album › Mixing" on a row; the heading alone is never shown without its project.
export function whereText(task) {
  if (!task?.project_name) return "";
  return task.heading_name ? `${task.project_name} › ${task.heading_name}` : task.project_name;
}

// Keep only the rows in a project ("" is everything, "none" is tasks in no project).
export function inProject(rows, project) {
  if (!project) return rows;
  if (String(project).startsWith("area:")) return rows.filter((t) => String(t.area) === String(project).slice(5));
  if (project === "none") return rows.filter((t) => !t.project);
  return rows.filter((t) => String(t.project) === String(project));
}

// Wave 10: tasks of a project in the member's own order. Stable, so tasks never moved (all 0) keep the server's order.
export function byPosition(rows) {
  return rows.map((t, i) => [t, i]).sort((a, b) => ((a[0].position || 0) - (b[0].position || 0)) || (a[1] - b[1])).map((x) => x[0]);
}
export function taskMoveBody(way) {
  return { move: way === "down" ? "down" : "up" };
}

// Wave 11: a task directly in an area (no project). A task in a project reads the project's area, so only a task
// with no project takes one; the server says why when it refuses.
export function areaOfTaskBody(id) {
  return { area: id ? Number(id) : null };
}
export function areaChipText(task) {
  return task?.area_name ? (task.area_direct ? `🗂 ${task.area_name}` : "") : "";
}

// Areas above projects. The plan's count, the note and every refusal are the server's.
export function areaBody(id) {
  return { area: id ? Number(id) : null };
}

export function areaHint(projects) {
  const n = (projects?.areas || []).length, max = projects?.areas_limit;
  return max ? `${n} of ${max} areas on your plan${n >= max ? " — every one stays; delete one to add another" : ""}` : "";
}

// "Work › Album" on a chip; a project with no area is just its name.
export function projectLabel(p, areas) {
  const a = (areas || []).find((x) => x.id === p?.area);
  return a ? `${a.name} › ${p.name}` : (p?.name || "");
}

// A heading moves one step; the server renumbers and decides what an edge does.
export function moveBody(way) {
  return { move: way === "down" ? "down" : "up" };
}

// Wave 13: This Evening. In Today, tasks marked for the evening sit after the rest of the day (stable, so each
// group keeps its order). Only the server's `evening` flag counts: it is false outside Today.
export function eveningLast(rows) {
  return rows.map((t, i) => [t, i]).sort((a, b) => (!!a[0].evening - !!b[0].evening) || (a[1] - b[1])).map((x) => x[0]);
}
export const firstEvening = (rows) => rows.findIndex((t) => t.evening && !t.done_at);
export const eveningBody = (on) => ({ evening: !!on });
export function eveningText(task) {
  if (task.evening) return "Shown under This evening in Today. Free; it only groups, nothing is paid or ticked.";
  if (task.bucket !== "today") return "Only a task in Today can be for this evening. Move it to Today first.";
  return "Put it after the rest of today. Free; it only groups, nothing is paid or ticked.";
}
