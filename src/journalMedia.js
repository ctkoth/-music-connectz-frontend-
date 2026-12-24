// Several attachments on one entry, and the page that shows every picture in the diary. Pure, so node can test it.
//
// An entry has always been ALLOWED several attachments by plan, but the composer could add one of each kind and the
// card drew only the first, so the rest were kept and never seen. The plan's number is the server's; this only counts.

const arr = (x) => (Array.isArray(x) ? x : []);

/** An attachment list by kind, in order. Scripts carry words instead of an address; anything with neither is dropped. */
export function byKind(items) {
  const out = { image: [], video: [], audio: [], text: [] };
  for (const it of arr(items)) {
    if (!it || !Object.hasOwn(out, it.type)) continue;
    if (it.type === "text" ? it.lyrics : it.url) out[it.type].push(it);
  }
  return out;
}

/** What an album post holds beyond what its card already draws (one of each kind, by address or by words). */
export function albumExtras(items, media) {
  const m = media || {};
  const used = {};
  return arr(items).filter((it) => {
    if (!it || !["image", "video", "audio", "text"].includes(it.type)) return false;
    const v = it.type === "text" ? it.lyrics : it.url;
    if (!v) return false;
    if (v === m[it.type] && !used[it.type]) { used[it.type] = true; return false; }
    return true;
  });
}

/**
 * How many more attachments fit. An entry that already holds more than the plan's number keeps them all, so an edit's
 * room is measured against whichever is more (the server's own rule). Null when the plan's number is not known yet:
 * then nothing is refused here and the server decides.
 */
export function roomFor({ cap, original = 0, held = 0 } = {}) {
  if (!Number.isInteger(cap)) return null;
  return Math.max(0, Math.max(cap, original) - held);
}

/** Files that fit, and how many were left out, so a pick of twelve into room for four says so. */
export function takeWhatFits(files, room) {
  const list = arr(files);
  const fit = room === null || room === undefined ? list : list.slice(0, room);
  return { fit, left: list.length - fit.length };
}

/** One step earlier (-1) or later (+1). At an edge the same list comes back. */
export function shift(list, i, by) {
  const j = i + by;
  if (!list[i] || !list[j]) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

/** What is sent to the server: its four fields and nothing local (no blob, no key). */
export function sendItems(attached) {
  return arr(attached).map((a) => ({ url: a.url || "", type: a.type, title: a.title || "", lyrics: a.lyrics || "" }));
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Rows under month headings, order kept. The first row of a month opens it. */
export function monthsOf(rows) {
  const out = [];
  for (const r of arr(rows)) {
    const m = /^(\d{4})-(\d{2})/.exec(String(r?.day || ""));
    const label = m ? `${MONTHS[+m[2] - 1] || ""} ${m[1]}`.trim() : "";
    if (!out.length || out[out.length - 1].label !== label) out.push({ label, rows: [] });
    out[out.length - 1].rows.push(r);
  }
  return out;
}

/** The next page below the first, never a repeat (something added in between shifts the page). */
export function joinRows(have, more) {
  const seen = new Set(arr(have).map((r) => r.key));
  return [...arr(have), ...arr(more).filter((r) => !seen.has(r.key))];
}

/** Said before Publish: several of a kind go out together. */
export function albumLine(quote) {
  if (!quote?.album) return "";
  return `All ${quote.attachments} attachments go with it, as an album.`;
}
