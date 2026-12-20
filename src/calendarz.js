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
