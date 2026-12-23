// BodieZ wave: a note that stays with a lift, and a calendar of trained days. The server decides every figure
// (backend bodiez_notes.py); this words them and lays the month out. Nothing here scores a day.
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export function monthTitle(key) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(key || ""));
  return m && +m[2] >= 1 && +m[2] <= 12 ? `${MONTHS[+m[2] - 1]} ${m[1]}` : "";
}
/** Rows of seven, Monday first, padded with nulls. A day with nothing logged is count 0: a quiet day, not a missed one. */
export function monthGrid(cal) {
  if (!cal || !cal.month || !cal.days_in_month) return [];
  const by = new Map((Array.isArray(cal.days) ? cal.days : []).map((d) => [d.day, d]));
  const cells = Array(Math.max(0, Number(cal.first_weekday) || 0)).fill(null);
  for (let n = 1; n <= cal.days_in_month; n++) {
    const day = `${cal.month}-${String(n).padStart(2, "0")}`, hit = by.get(day);
    cells.push({ n, day, sessions: hit ? hit.sessions : 0, sets: hit ? hit.sets : 0 });
  }
  while (cells.length % 7) cells.push(null);
  const rows = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}
export function dayLabel(c) {
  if (!c.sessions) return `${c.day}: nothing logged`;
  return `${c.day}: ${c.sessions} session${c.sessions === 1 ? "" : "s"}, ${c.sets} set${c.sets === 1 ? "" : "s"}`;
}
export const noteBody = (text) => ({ text: String(text ?? "") });
export function noteCount(text, max) { return `${String(text ?? "").length} / ${max}`; }
