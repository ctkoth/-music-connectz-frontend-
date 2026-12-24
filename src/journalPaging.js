// Older entries and the attachment filter, in words. Pure, so it is tested under plain node.
// The server decides what is a page, whether another exists and which kinds can be filtered
// (apps/economy/journalz.py); this only joins pages and says what is on screen.

/** Add a newly fetched page below the pages already shown, never showing an entry twice. */
export function mergePage(prev, next) {
  const have = new Set((prev || []).map((e) => e && e.id));
  const fresh = (next || []).filter((e) => e && !have.has(e.id));
  return [...(prev || []), ...fresh];
}

/** Whether something is narrowing the list (so a total of ALL entries would be the wrong number to quote). */
export function narrowed({ q = "", tag = "", mood = "", shelf = "", starred = false, day = "", place = "", person = "", has = "" } = {}) {
  return Boolean(String(q).trim() || tag || mood || shelf || starred || day || place || person || has);
}

/** The line above the list once a page has been cut: how many are showing, and of how many when that is knowable. */
export function showingLine({ shown = 0, more = false, kept = null, filtered = false } = {}) {
  if (!more) return "";
  if (!filtered && Number.isInteger(kept) && kept >= shown) return `Showing the newest ${shown} of ${kept} entries.`;
  return `Showing the newest ${shown} entries that match.`;
}

/** The older-entries button's own label: says it is free and what comes next. Never invents a count it cannot know. */
export function olderLabel({ busy = false } = {}) {
  return busy ? "Loading older entries…" : "Show older entries · free";
}

/** The attachment filter's options from the server's list; an older server (none) offers no filter at all. */
export function hasOptions(kinds) {
  return (Array.isArray(kinds) ? kinds : [])
    .filter((k) => k && typeof k.key === "string" && typeof k.label === "string")
    .map((k) => ({ key: k.key, label: `With ${k.label}` }));
}

/** What an empty list says when a filter is on, so an empty page never reads as an empty diary. */
export function emptyLine({ filtered = false, view = "mine" } = {}) {
  if (view === "tagged") return "Nobody has shared an entry you're in yet.";
  return filtered ? "No entry matches what you've picked. Clear a filter to see more." : "Nothing kept yet. Today is as good a day as any.";
}
