// Lilith's Logbook in words: finished tasks by day, older pages joined to the ones on screen, and what a line says.
// Pure, tested under plain node. What is finished, what can be reopened and how many there are is the server's
// (apps/economy/lilith_logbook.py).

const localDay = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** The day a finished task was finished, on the member's own clock, or "". */
export const doneDay = (t) => (t?.done_at ? localDay(t.done_at) : "");

/** "Today", "Yesterday", or the date in words. */
export function dayLabel(day, now = new Date()) {
  if (!day) return "";
  const back = (n) => localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - n, 12).toISOString());
  if (day === back(0)) return "Today";
  if (day === back(1)) return "Yesterday";
  const d = new Date(`${day}T12:00:00`);
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", ...(d.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }) });
}

/** Everything seen so far, newest first, once each. `first` is the board's newest page, so it wins over an older copy. */
export function joinLog(first, older) {
  const seen = new Set();
  return [...(first || []), ...(older || [])]
    .filter((t) => t && t.done_at && !seen.has(t.id) && seen.add(t.id))
    .sort((a, b) => (a.done_at === b.done_at ? b.id - a.id : a.done_at < b.done_at ? 1 : -1));
}

/** The address of the next page, or of a search. */
export function logPath(offset = 0, q = "") {
  const p = new URLSearchParams();
  if (offset) p.set("offset", String(offset));
  if (String(q).trim()) p.set("q", String(q).trim());
  const s = p.toString();
  return `/api/economy/lilith/logbook/${s ? `?${s}` : ""}`;
}

/** The button for older ones, saying how many are on screen and that it is free; "" when all of them are. */
export function olderLogLabel(shown, total) {
  return Number.isInteger(total) && total > shown ? `Show older · free (${shown} of ${total} shown)` : "";
}

/** Where a task typed with this tab open goes. The Logbook and the Trash are never where a new one starts. */
export const addsTo = (bucket) => (bucket === "logbook" || bucket === "trash" ? "inbox" : bucket);
