// JournalZ wave 1 — several journals and stars. The server decides everything (the plan's count, whose shelf is
// whose, what a delete does); this only builds the request and words what came back, so a number moved on the
// server reads right here without a client release.

/** The query a list read sends. `shelf` is "" (all), "main", or a journal id; `starred` narrows to the member's stars. */
export function listParams({ view = "mine", q = "", tag = "", mood = "", shelf = "", starred = false, day = "", place = "", person = "", has = "", offset = 0 } = {}) {
  const p = new URLSearchParams({ view });
  if (String(q).trim()) p.set("q", String(q).trim());
  if (tag) p.set("tag", tag);
  if (String(place).trim()) p.set("place", String(place).trim());
  if (String(person).trim()) p.set("person", String(person).trim().replace(/^@/, ""));
  if (mood) p.set("mood", mood);
  // Entries that carry a picture, a recording, a video or a script, and where the next page of older ones starts.
  if (has) p.set("has", has);
  if (Number.isInteger(offset) && offset > 0) p.set("offset", String(offset));
  // One calendar day, picked on the calendar. The server reads `day` as that exact date.
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(day))) p.set("day", day);
  // Shelves and stars are the author's own housekeeping, so a tagged-in view never carries them.
  if (view !== "tagged") {
    if (shelf) p.set("journal", String(shelf));
    if (starred) p.set("starred", "1");
  }
  return p;
}

/** What a composer sends for `journal`: "" means the main journal. Always sent, so moving an entry back to main works. */
export function journalValue(shelf) {
  return shelf && shelf !== "main" ? Number(shelf) : "";
}

/** The shelf a new entry opens on: the one the member is looking at, never a guess. */
export function composerShelf(shelf) {
  return shelf && shelf !== "main" ? String(shelf) : "";
}

/** "2 of 3 journals beside your main one" / "no limit". Null limit is unlimited, never zero. */
export function quotaLine(s) {
  if (!s) return "";
  const used = Number(s.used) || 0;
  return s.limit == null ? `${used} journals beside your main one · as many as you like`
    : `${used} of ${s.limit} journals beside your main one`;
}

/** Whether a NEW journal can be made. Over the count a member keeps every journal and can edit them; only a new one is held. */
export function canMake(s) {
  return !!s && (s.limit == null || (Number(s.used) || 0) < s.limit);
}

/** What deleting says before it is pressed — the entries are never lost, and that is the first thing said. */
export function deleteWarning(j) {
  const n = Number(j?.entries) || 0;
  if (!n) return `Delete “${j?.name}”? It is empty.`;
  return `Delete “${j?.name}”? Its ${n} entr${n === 1 ? "y" : "ies"} will move to your main journal — nothing you wrote is deleted.`;
}

/** The star's toggle body: only the field that changes, so a re-save cannot overwrite anything else. */
export function starBody(entry) {
  return { entry_id: entry.id, starred: !entry.starred };
}

const TONE = {
  cyan: "border-mcz-cyan/60 text-mcz-cyan",
  pink: "border-pink-400/60 text-pink-300",
  gold: "border-mcz-gold/60 text-mcz-gold",
  green: "border-emerald-400/60 text-emerald-300",
  violet: "border-violet-400/60 text-violet-300",
  orange: "border-orange-400/60 text-orange-300",
};
/** A colour name from the server's closed list to classes; anything else gets the neutral. */
export const toneFor = (c) => TONE[c] || "border-white/30 text-white/70";
