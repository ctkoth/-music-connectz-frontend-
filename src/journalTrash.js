// JournalZ wave 7 — the Trash. The server decides everything (the window, the cap, who may restore); this only words it.

/** Whole days between now and the date the server says an entry goes for good. Never negative; null when the date is missing or junk. */
export function daysLeft(purgeAt, now = Date.now()) {
  const t = Date.parse(purgeAt || "");
  if (!Number.isFinite(t)) return null;
  return Math.max(0, Math.ceil((t - now) / 86400000));
}

/** "Gone for good in 12 days" / "Gone for good tomorrow" / "Gone for good today". Says nothing it cannot back. */
export function goneLine(purgeAt, now = Date.now()) {
  const n = daysLeft(purgeAt, now);
  if (n === null) return "";
  if (n <= 0) return "Gone for good today";
  if (n === 1) return "Gone for good tomorrow";
  return `Gone for good in ${n} days`;
}

/** What the delete confirm says: it is a Trash, not an ending, and the post it became is NOT unpublished. */
export function deleteConfirm(day, days = 30, hasPost = false) {
  return `Move the entry for ${day} to the Trash? You can restore it for ${days} days.`
    + (hasPost ? " The post you published from it stays up." : "");
}

/** What "delete for good" and "empty" say, because those two cannot be undone. */
export function foreverConfirm(n = 1) {
  return n === 1
    ? "Delete this entry for good? This can't be undone."
    : `Delete ${n} entries for good? This can't be undone.`;
}

/** A one-line label for a trash row: its title, else the start of its words, else the day. */
export function rowLabel(e) {
  return (e?.title || "").trim() || (e?.snippet || "").trim().slice(0, 60) || e?.day || "Entry";
}
