// Sonday's table, timeline and calendar: pure, so they are tested under node.
//
// The rule every view follows: a date is one the member typed. A card with no
// date is listed as "No date", never placed on today or on its created day,
// and a card with only a due date is one day — never stretched back to a start
// nobody gave it. Dates are YYYY-MM-DD strings and are compared as calendar
// days (UTC arithmetic), so a time zone can never move a card by one.

const DAY = 86400000;

export function dayNum(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY);
}

export function isoOf(n) {
  return new Date(n * DAY).toISOString().slice(0, 10);
}

export function todayIso(now = new Date()) {
  const p = (x) => String(x).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

// The span a card covers, or null when it has no date at all.
export function spanOf(card) {
  const s = dayNum(card.start_date), d = dayNum(card.due_date);
  if (s == null && d == null) return null;
  if (s != null && d != null) return { start: Math.min(s, d), end: Math.max(s, d), single: s === d, open: false };
  if (d != null) return { start: d, end: d, single: true, open: false };
  // a start with no due date: it began, and nobody said when it ends
  return { start: s, end: s, single: true, open: true };
}

export const SORTS = {
  position: { label: "Board order" },
  title: { label: "Title" },
  column: { label: "Column" },
  start_date: { label: "Start" },
  due_date: { label: "Due" },
  updated_at: { label: "Last changed" },
};

// Sort, with cards missing the sorted value LAST in either direction (never as
// a zero that would put them first).
export function sortCards(cards, key, dir, columns = []) {
  const colPos = new Map(columns.map((c) => [c.id, c.position]));
  const val = (c) => {
    if (key === "column") return colPos.has(c.column) ? colPos.get(c.column) : null;
    if (key === "title") return (c.title || "").toLowerCase();
    const v = c[key];
    return v == null || v === "" ? null : v;
  };
  const sign = dir === "desc" ? -1 : 1;
  return [...cards].sort((a, b) => {
    const x = val(a), y = val(b);
    if (x == null && y == null) return (a.position - b.position) || (a.id - b.id);
    if (x == null) return 1;
    if (y == null) return -1;
    if (x < y) return -sign;
    if (x > y) return sign;
    return (a.position - b.position) || (a.id - b.id);
  });
}

// filter: { q, column, color, when } — when is "", "overdue", "week", "none".
export function filterCards(cards, f = {}, today = todayIso()) {
  const words = (f.q || "").toLowerCase().split(/\s+/).filter(Boolean);
  const t = dayNum(today);
  return cards.filter((c) => {
    if (f.column && String(c.column) !== String(f.column)) return false;
    if (f.color && (c.color || "") !== f.color) return false;
    const hay = `${c.title || ""} ${c.description || ""}`.toLowerCase();
    if (words.some((w) => !hay.includes(w))) return false;
    const due = dayNum(c.due_date);
    if (f.when === "overdue") return due != null && due < t;
    if (f.when === "week") {
      const sp = spanOf(c);
      return !!sp && sp.start <= t + 6 && sp.end >= t;
    }
    if (f.when === "none") return !spanOf(c);
    return true;
  });
}

// The agreed plan for a card, as a span, or null when it was never agreed.
// Same rules as spanOf: a plan with only a due date is one day, never stretched.
export function baselineSpanOf(card) {
  return spanOf({ start_date: card.baseline_start, due_date: card.baseline_due });
}

// The slip, in words: "3 days late", "on the plan", "2 days early". Only the
// due date is judged (it is the promise); null means there is nothing to compare.
// A negative number of days is early, and that is said as early, not as a fault.
export function slipWords(card) {
  const n = card.due_slip_days;
  if (n == null || typeof n !== "number") return null;
  if (n === 0) return "on the plan";
  const d = Math.abs(n);
  return `${d} ${d === 1 ? "day" : "days"} ${n > 0 ? "late" : "early"}`;
}

// Timeline: one row per dated card, laid on a day range that covers them all
// (padded a day each side, at least two weeks so one card is not a full-width bar).
export function timeline(cards, today = todayIso()) {
  const dated = [], undated = [];
  for (const c of cards) {
    const sp = spanOf(c);
    if (sp) dated.push({ card: c, ...sp }); else undated.push(c);
  }
  if (!dated.length) return { rows: [], undated, from: null, to: null, days: 0, today: null };
  // The agreed plan is drawn on the same chart, so it counts toward the range too.
  const plans = dated.map((r) => baselineSpanOf(r.card)).filter(Boolean);
  let from = Math.min(...dated.map((r) => r.start), ...plans.map((p) => p.start)) - 1;
  let to = Math.max(...dated.map((r) => r.end), ...plans.map((p) => p.end)) + 1;
  if (to - from + 1 < 14) to = from + 13;
  const days = to - from + 1;
  dated.sort((a, b) => (a.start - b.start) || (a.end - b.end) || (a.card.id - b.card.id));
  const rows = dated.map((r) => {
    const plan = baselineSpanOf(r.card);
    return {
      ...r,
      left: (r.start - from) / days,
      width: (r.end - r.start + 1) / days,
      plan: plan ? { left: (plan.start - from) / days, width: (plan.end - plan.start + 1) / days } : null,
      slip: slipWords(r.card),
    };
  });
  const t = dayNum(today);
  return { rows, undated, from: isoOf(from), to: isoOf(to), days,
    today: t >= from && t <= to ? (t - from + 0.5) / days : null };
}

// Month ticks for the timeline's header: [{label, left}] at each 1st inside the range.
export function monthTicks(fromIso, toIso) {
  const from = dayNum(fromIso), to = dayNum(toIso);
  if (from == null || to == null) return [];
  const days = to - from + 1, out = [];
  const d = new Date(from * DAY);
  let y = d.getUTCFullYear(), m = d.getUTCMonth();
  out.push({ label: monthLabel(y, m, true), left: 0 });
  for (;;) {
    m += 1; if (m > 11) { m = 0; y += 1; }
    const n = Math.round(Date.UTC(y, m, 1) / DAY);
    if (n > to) break;
    out.push({ label: monthLabel(y, m, m === 0), left: (n - from) / days });
  }
  return out;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function monthLabel(y, m, withYear) {
  return withYear ? `${MONTHS[m]} ${y}` : MONTHS[m];
}

// Calendar: a Monday-first grid of weeks for the month, each day with the cards
// DUE that day. A card is on its due date; a card with only a start is on its
// start (said as "starts"). Cards with neither are returned as undated.
export function calendarMonth(cards, year, month) {
  const first = Math.round(Date.UTC(year, month, 1) / DAY);
  const last = Math.round(Date.UTC(year, month + 1, 1) / DAY) - 1;
  const lead = (new Date(first * DAY).getUTCDay() + 6) % 7;   // Monday = 0
  const gridStart = first - lead;
  const trail = 6 - ((new Date(last * DAY).getUTCDay() + 6) % 7);
  const gridEnd = last + trail;
  const byDay = new Map(), undated = [];
  for (const c of cards) {
    const due = dayNum(c.due_date), start = dayNum(c.start_date);
    const n = due != null ? due : start;
    if (n == null) { undated.push(c); continue; }
    if (!byDay.has(n)) byDay.set(n, []);
    byDay.get(n).push({ card: c, starts: due == null });
  }
  const weeks = [];
  for (let w = gridStart; w <= gridEnd; w += 7) {
    const week = [];
    for (let n = w; n < w + 7; n++) {
      week.push({ iso: isoOf(n), day: new Date(n * DAY).getUTCDate(), inMonth: n >= first && n <= last,
        items: byDay.get(n) || [] });
    }
    weeks.push(week);
  }
  const inMonth = [...byDay.entries()].filter(([n]) => n >= first && n <= last).reduce((s, [, v]) => s + v.length, 0);
  return { weeks, undated, label: monthLabel(year, month, true), inMonth };
}

export const VIEW_KEYS = ["board", "table", "timeline", "calendar"];
