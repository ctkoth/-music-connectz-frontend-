// LessonZ, the part with no screen in it: words for lengths, times and what state a lesson is in. Prices, open times and who may
// press what are the server's (apps/lessonz).
export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** 90 -> "1 h 30 min" */
export function lengthText(min) {
  const h = Math.floor(min / 60), m = min % 60;
  return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ") || "0 min";
}

/** Seconds of video, as somebody deciding whether to start it reads them: "42 min", "1 h 5 min", "50 s". */
export const watchText = (s) => (!s ? "" : s < 60 ? `${s} s` : lengthText(Math.round(s / 60)));

export const clock = (d, tz) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", ...(tz ? { timeZone: tz } : {}) });
const dayKey = (d, tz) => d.toLocaleDateString("en-CA", tz ? { timeZone: tz } : {});
export const dayText = (d, tz) => d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", ...(tz ? { timeZone: tz } : {}) });
export const whenText = (iso, tz) => { const d = new Date(iso); return `${dayText(d, tz)}, ${clock(d, tz)}`; };

/** Open times as days somebody taps: [{ key, label, times: [{ iso, label }] }], on the reader's own clock. */
export function byDay(times, tz) {
  const out = [];
  for (const iso of times || []) {
    const d = new Date(iso), key = dayKey(d, tz);
    let day = out.find((x) => x.key === key);
    if (!day) out.push(day = { key, label: dayText(d, tz), times: [] });
    day.times.push({ iso, label: clock(d, tz) });
  }
  return out;
}

/** "in 3 hours", "in 2 days", "now", "ended". */
export function untilText(starts, ends, now = Date.now()) {
  const a = Date.parse(starts), b = Date.parse(ends);
  if (now >= b) return "ended";
  if (now >= a) return "on now";
  const m = Math.round((a - now) / 60000);
  if (m < 60) return `in ${Math.max(1, m)} min`;
  const h = Math.round(m / 60);
  return h < 36 ? `in ${h} hour${h === 1 ? "" : "s"}` : `in ${Math.round(h / 24)} days`;
}

/** The week as the form edits it (one row a day) from what the server keeps, and back. */
export const weekRows = (weekly) => DAYS.map((_, d) => {
  const r = (weekly || []).find((x) => x.d === d);
  return { on: !!r, from: r?.from || "16:00", to: r?.to || "20:00" };
});
/** `extra`: second stretches of a day, which this form doesn't draw and must not lose. */
export const extraHours = (weekly) => (weekly || []).filter((x, i, all) => all.findIndex((y) => y.d === x.d) !== i);
export const weekBody = (rows, extra = []) => [
  ...rows.flatMap((r, d) => (r.on ? [{ d, from: r.from, to: r.to }] : [])), ...extra.filter((x) => rows[x.d].on)];
export function weekProblem(rows, minutes) {
  for (const [d, r] of rows.entries()) {
    if (!r.on) continue;
    const at = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; };
    if (!(at(r.to) - at(r.from) >= minutes)) return `${DAYS[d]} is too short for a ${lengthText(minutes)} lesson.`;
  }
  return "";
}

/** One line on where a live lesson stands, for the one reading it. */
export function stateLine(b, usd, tz) {
  const amt = usd(b.teacher && b.you_get_cents != null ? b.you_get_cents : b.held_cents);
  if (b.status === "requested") return b.teacher ? `They're waiting for your answer. You'd get ${amt}.` : `Waiting for @${b.with} to say yes. Your ${amt} is held.`;
  if (b.status === "accepted" && b.problem) return b.teacher ? "They said something went wrong. The money waits until it's settled." : "The money is on hold while this is settled.";
  if (b.status === "accepted" && b.money === "held") {
    if (b.over) return b.teacher ? `You get ${amt} on ${whenText(b.pays_at, tz)}, or as soon as they say it went well.` : `How was it? The teacher is paid on ${whenText(b.pays_at, tz)} unless you say something went wrong.`;
    return b.teacher ? `It's on. ${amt} is held for you.` : `It's on. Your ${amt} is held until it has happened.`;
  }
  if (b.status === "accepted") return "It's on.";
  if (b.money === "refunded") return b.teacher ? "Off. The student has their money back." : `Off. ${amt} is back in your wallet.`;
  if (b.status === "cancelled" && b.money === "paid") return b.teacher ? `Cancelled late, so ${amt} was paid to you.` : "Cancelled late, so the teacher was paid.";
  if (b.money === "paid") return b.teacher ? `Done. ${amt} is in your wallet.` : "Done.";
  return { declined: "They couldn't do it.", cancelled: "Cancelled.", completed: "Done." }[b.status] || "";
}

/** My lessons in the order they matter: waiting on you, coming up, waiting on them, then what's over. */
export function sorted(rows, now = Date.now()) {
  const rank = (b) => (b.can.includes("accept") || b.can.includes("paid") ? 0 : b.status === "accepted" && !b.over ? 1 : b.status === "requested" ? 2 : 3);
  return [...rows].sort((a, b) => rank(a) - rank(b) || (rank(a) === 3 ? -1 : 1) * (Date.parse(a.starts_at || 0) - Date.parse(b.starts_at || 0)) || (now ? b.id - a.id : 0));
}
export const waitingOnMe = (rows) => rows.filter((b) => b.can.includes("accept") || b.can.includes("paid")).length;

/** The part to open: where they stopped, else the first not done, else the first. */
export function startAt(parts, kept) {
  const can = parts.filter((p) => p.url);
  return can.find((p) => p.id === kept) || can.find((p) => !p.done) || can[0] || null;
}
export const nextPart = (parts, id) => { const i = parts.findIndex((p) => p.id === id); return parts.slice(i + 1).find((p) => p.url) || null; };

export const lessonQuery = (f) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v !== "" && v != null && v !== false) q.set(k, v === true ? "1" : String(v).trim());
  const s = q.toString();
  return s ? `?${s}` : "";
};
/** "12.50" -> 1250, "" or junk -> null. */
export function centsOf(text) {
  const t = String(text ?? "").trim().replace(/^\$/, "");
  return /^\d{1,5}(\.\d{1,2})?$/.test(t) ? Math.round(parseFloat(t) * 100) : null;
}
/** What one live lesson costs, in cents, as the form shows it before it is saved. The server works it out again. */
export const eachCents = (price, mode, minutes) => { const c = centsOf(price); return c == null ? null : mode === "per_hour" ? Math.round(c * minutes / 60) : c; };
/** A file's name without its ending or underscores, for the title box. */
export const nameOf = (file) => String(file || "").replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, 120);
