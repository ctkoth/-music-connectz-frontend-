// Pure helpers for CalendarZ. What is on the calendar, who it involves and the search rule are the server's (calendarz.py).
const pad = (n) => String(n).padStart(2, "0");
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// The six-week grid that covers a month, Monday first: the first cell and the last.
export function gridRange(year, month) {            // month 0-11
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7;            // days before the 1st to reach Monday
  const start = new Date(year, month, 1 - lead);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 41);
  return { start, end };
}
export function gridDays(year, month) {
  const { start } = gridRange(year, month);
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return { date: d, key: iso(d), inMonth: d.getMonth() === month };
  });
}
export const dayOf = (e) => String(e.start).slice(0, 10);
export function groupByDay(events) {
  const out = {};
  for (const e of events || []) (out[dayOf(e)] ||= []).push(e);
  return out;
}
export function buildQuery({ start, end, sources, q, member, group }) {
  const p = new URLSearchParams({ from: iso(start), to: iso(end) });
  if (sources && sources.length) p.set("sources", sources.join(","));
  if (String(q || "").trim()) p.set("q", String(q).trim());
  if (String(member || "").trim()) p.set("member", String(member).trim().replace(/^@/, ""));
  if (group) p.set("group", group);
  return p.toString();
}
export const toggleSource = (list, key) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);
export const timeOf = (e) => (e.all_day ? "" : new Date(e.start).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));

// A day handed over by `DateLink`: the month to show and the day to pick. Junk is null, never today.
export function dayFromHandoff(p) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(p?.day || ""));
  return m ? { y: +m[1], m: +m[2] - 1, key: p.day } : null;
}

// ---- wave 1: week view, a member's own events, and the file ----
// The seven days (Monday first) of the week that holds `key` (YYYY-MM-DD). Junk is [].
export function weekOf(key) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ""));
  if (!m) return [];
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
    return { date: x, key: iso(x), inMonth: true };
  });
}
export const shiftDay = (key, n) => {
  const d = weekOf(key)[0]?.date; if (!d) return key;
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n + ((new Date(`${key}T12:00:00`).getDay() + 6) % 7));
  return iso(x);
};
// The window the screen asks for: the month's six-week grid, or just the week.
export const rangeFor = (view, ym, dayKey) => {
  if (view === "week") { const w = weekOf(dayKey); return { start: w[0].date, end: w[6].date }; }
  return gridRange(ym.y, ym.m);
};
// What goes to the server for an own event. Blank times are sent as "" (the server clears them); nothing else is guessed.
export const eventBody = ({ title, day, start, end, note, location, repeat, until, remind }) => ({
  title: String(title || "").trim(), day, start_time: start || "", end_time: end || "", note: String(note || "").trim(),
  location: String(location || "").replace(/\s+/g, " ").trim(),
  repeat: repeat || "", repeat_until: repeat ? until || "" : "", remind: remind || "",
});
// A reason the form cannot be sent yet, in words, or "". The server decides; this only saves a round trip.
export function eventProblem({ title, day, start, end, repeat, until, remind }) {
  if (!String(title || "").trim()) return "Give it a title.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(day || ""))) return "Pick a day.";
  if (repeat && until && until < day) return "The repeat cannot end before the event starts.";
  if (end && !start) return "An end time needs a start time.";
  if (start && end && end <= start) return "The end has to be after the start.";
  return remindProblem(remind, start);
}
// Wave 3: a reminder counts back from a start time. The server's sentences, kept in step so a refusal needs no round trip.
export function remindProblem(remind, start) {
  if ((remind === "hour" || remind === "hours3") && !start) return "An all-day event has no start time to count back from. Choose the morning of the day or the day before, or give the event a start time.";
  if (remind === "morning" && start && start <= "09:00") return "This event starts at or before 9:00, so the morning of it would come after it began. Choose an hour or more before.";
  return "";
}
// Which of the server's reminder choices fit THIS event's start time (the others would be refused), each with its label.
// `short` is the few words beside a choice that is not offered, so a select never grows wider than a phone.
export function remindChoices(reminds, start) {
  return (Array.isArray(reminds) ? reminds : []).map((r) => {
    const ok = !remindProblem(r.key, start);
    return { ...r, ok, short: ok ? "" : r.key === "morning" ? "needs a start after 9:00" : "needs a start time" };
  });
}
// "2 of 3 events with a reminder" against the plan's number; "" until the server has said. Never worded as a loss.
export function remindHint(meta) {
  const held = Number(meta?.reminding) || 0, cap = meta?.remind_limit;
  if (cap == null) return held ? `${held} with a reminder` : "";
  return `${held} of ${cap} events with a reminder${held >= cap ? " — every one keeps firing; turn one off to add another" : ""}`;
}
// The label for a row ("🔔 1 hour before") from the server's list; "" for none.
export function remindLine(remind, reminds) {
  if (!remind) return "";
  return ((Array.isArray(reminds) ? reminds : []).find((r) => r.key === remind) || {}).label || "Reminder";
}
// An occurrence of a repeating event is edited through its SERIES: the form opens on the series' own first day, never on the
// day that was pressed, so saving cannot move the whole series to one Tuesday. `occurrence` is the pressed day, for "take this day out".
export const formFrom = (e) => ({ id: e.event_id || e.id, title: e.title, day: e.series_day || dayOf(e),
  repeat: e.repeat || "", until: e.repeat_until || "", occurrence: e.occurrence || "", start: e.all_day ? "" : String(e.start).slice(11, 16), end: e.end ? String(e.end).slice(11, 16) : "", note: e.note || "", location: e.location || "", remind: e.remind || "" });

// "Every week, to 2026-12-30" for a row or the form, from the server's labels. "" for an event that does not repeat.
export function repeatLine(repeat, until, repeats) {
  if (!repeat) return "";
  const label = ((Array.isArray(repeats) ? repeats : []).find((r) => r.key === repeat) || {}).label || "Repeats";
  return until ? `${label}, to ${until}` : label;
}
// The body that takes one day out of (or puts it back into) a series. `skip` is explicit both ways.
export const skipBody = (day, skip) => ({ day, skip: !!skip });
// Whether the form is looking at one day of a saved series (so it can offer to take that day out).
export const isOccurrenceForm = (f) => !!(f && f.id && f.repeat && f.occurrence);

// Where an event is, as one short line for a row: "📍 Club Nine", or "" for no place. Text only: nothing here looks a place up or sends it anywhere.
export const placeLine = (e) => (e?.location ? `📍 ${e.location}` : "");
