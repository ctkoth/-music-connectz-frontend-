// JournalZ wave 2 — calendar, counts and the tag manager. The server decides every figure (which days have an
// entry, the streaks, what a tag rewrite would touch); this lays them out and builds the request. Nothing here
// scores a day, and words written is not a number this screen has or wants.

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "2026-03" -> "March 2026". Fixed names, never the browser's locale, so the title is the same everywhere. */
export function monthTitle(key) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(key || ""));
  if (!m || +m[2] < 1 || +m[2] > 12) return "";
  return `${MONTHS[+m[2] - 1]} ${m[1]}`;
}

/** "Mar" for a bar label. */
export function monthShort(key) {
  const t = monthTitle(key);
  return t ? t.slice(0, 3) : "";
}

/**
 * The month as rows of seven (Monday first, the server's `first_weekday`), padded with nulls. A cell carries its
 * date, the day number, how many entries it holds and whether any is starred. A day with nothing is count 0 — a
 * quiet day, not a mistake — and a day after `today` is `future`, so it is never offered for writing.
 */
export function monthGrid(cal) {
  if (!cal || !cal.month || !cal.days_in_month) return [];
  const byDay = new Map(asArr(cal.days).map((d) => [d.day, d]));
  const cells = Array(Math.max(0, Number(cal.first_weekday) || 0)).fill(null);
  for (let n = 1; n <= cal.days_in_month; n++) {
    const day = `${cal.month}-${String(n).padStart(2, "0")}`;
    const hit = byDay.get(day);
    cells.push({
      n, day, count: hit ? hit.count : 0, starred: !!(hit && hit.starred),
      today: day === cal.today, future: !!cal.today && day > cal.today,
    });
  }
  while (cells.length % 7) cells.push(null);
  const rows = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}

function asArr(x) { return Array.isArray(x) ? x : []; }

/** What pressing a day does: open its entries, offer to write that day, or nothing (a future day). */
export function dayAction(cell) {
  if (!cell || cell.future) return "none";
  return cell.count > 0 ? "open" : "write";
}

/** Bar widths in percent against the busiest month. A zero month is 0, never a sliver that looks like something. */
export function barPercents(rows, key = "entries") {
  const list = asArr(rows);
  const top = Math.max(0, ...list.map((r) => Number(r[key]) || 0));
  return list.map((r) => (top > 0 ? Math.round(((Number(r[key]) || 0) / top) * 100) : 0));
}

/** "1 entry" / "3 entries". */
export function entriesWord(n) {
  return `${n} ${n === 1 ? "entry" : "entries"}`;
}

/** The request a tag rewrite sends. `dry` is explicit both ways, so a preview can never apply and an apply can never be a preview. */
export function tagBody({ action, tag, to = "", dry }) {
  const body = { action, tag, dry: !!dry };
  if (action === "rename") body.to = to;
  return body;
}

/** Whether the form is ready to ask for a preview: a rename needs a new name that is not the old one. */
export function canPreview({ action, tag, to }) {
  if (!tag) return false;
  if (action === "delete") return true;
  const t = String(to || "").trim().replace(/^#/, "").toLowerCase();
  return !!t && t !== tag;
}

/** A longest-streak line that says what it counts. None, never "0 days", when nothing has been written. */
export function longestLine(stats) {
  if (!stats || !stats.longest_streak) return "";
  const n = stats.longest_streak;
  return `Longest run: ${n} day${n === 1 ? "" : "s"} in a row${stats.longest_streak_ends ? `, ending ${stats.longest_streak_ends}` : ""}.`;
}
