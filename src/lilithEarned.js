// Lilith's "she ticked it for you" popup: which notifications to show (pure, runs under plain node).
export const KIND = "lilith_done";
/** Unread lilith_done notifications not already popped up this session, oldest first, at most `max` at once. */
export function pickNew(list, seen = [], max = 3) {
  return (Array.isArray(list) ? list : [])
    .filter((n) => n && n.kind === KIND && !n.read && n.id != null && !seen.includes(n.id) && String(n.text || "").trim())
    .sort((a, b) => a.id - b.id)
    .slice(0, max);
}
