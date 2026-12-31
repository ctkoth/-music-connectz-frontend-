// Send anything to any app: the list, its order, and what each app receives.
//
// Pure, so it runs under plain node. The component is components/SendTo.jsx.
//
// Every app is listed — "nothing is a dead end" means the member decides where a
// thing goes, not us. What this file is honest about is the difference between an
// app that OPENS WITH the thing (it reads the hand-off) and one that only opens:
// `payloadFor` says which, and the screen labels it, so nobody presses "send" and
// lands on an empty screen believing their work went with them.
//
// The order is the member's choice: best fit for this kind of thing, A–Z, last
// used, or most used. Last/most used are counted on THIS device from sends made
// here (localStorage), and the screen says so — it is a convenience, not a record.

// Every coach takes a stored take by id (post, upload or journal entry).
export const COACHES = ["singz", "rapz", "guitarz", "bassz", "keyz", "drumz", "producez", "violinz",
  "flutez", "saxz", "clarinetz", "trumpetz", "songz", "dancez", "actz", "mimez"];
export const DAWS = ["arsenal", "azrael", "trumptoupee", "intuition", "formulawon", "studiodragon", "fruitymobius", "witchcraft"];

const SLOTS = ["audio", "video", "image"];
/** The files in an envelope, by what they are. `url` alone counts only when the thing says what kind it is. */
export function filesOf(item) {
  const out = {};
  for (const k of SLOTS) if (item?.[`${k}_url`]) out[k] = String(item[`${k}_url`]);
  const kind = SLOTS.includes(item?.media_kind) ? item.media_kind : SLOTS.includes(item?.kind) ? item.kind : "";
  if (kind && !out[kind] && item.url) out[kind] = String(item.url);
  return out;
}
const slotUrls = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [`${k}_url`, v]));
const joined = (...parts) => [...new Set(parts.filter(Boolean).map(String))].join("\n\n");

// What each app is handed, in the shape that app reads. Null means it can only be opened. One list, so a new receiver is one
// line, and "Opens with it" can never be said of an app that would drop the thing.
const words = (i) => joined(i.text || i.description, i.link);
const withFiles = (i, f) => (i.title || words(i) || Object.keys(f).length ? { title: i.title || "", description: words(i), ...slotUrls(f) } : null);
const TAKES = {
  postz: withFiles,
  journalz: withFiles,
  collabz: (i, f) => (i.title || Object.keys(f).length ? { title: i.title || "", ...slotUrls(f) } : null),
  boardz: (i, f) => (i.title || words(i) || i.item || i.post_id || Object.keys(f).length
    ? { title: i.title || "", text: i.text || i.description || "", link: i.link || "", item: i.item || (i.post_id ? `post:${i.post_id}` : ""), ...slotUrls(f) } : null),
  // A thing with its own page goes as its card, your own file as the file, and anything else as a link.
  messagez: (i, f) => {
    const about = i.item || (i.post_id ? `post:${i.post_id}` : "");
    if (about) return { title: i.title || "", about };
    const files = i.upload_id ? Object.entries(f).map(([type, url]) => ({ type, url })) : [];
    const d = joined(i.text || i.description, i.link || (files.length ? "" : Object.values(f).find((u) => /^https?:/.test(u))));
    return i.title || d || files.length ? { title: files.length ? "" : i.title || "", description: d, ...(files.length ? { files } : {}) } : null;
  },
  sentenceconnectz: (i) => (i.text || i.description ? { text: i.text || i.description } : null),
  sentencez: (i) => (i.text || i.description ? { title: i.title || "", text: i.text || i.description } : null),
  lilith: (i) => (i.title ? { title: i.title } : null),
  instrumentalconnectz: (i) => (i.text || i.description ? { brief: i.text || i.description } : null),
  imageconnectz: (i) => (i.text || i.description ? { prompt: i.text || i.description } : null),
  videoconnectz: (i) => (i.text || i.description ? { prompt: i.text || i.description } : null),
  animeconnectz: (i) => (i.text || i.description ? { idea: joined(i.title, i.text || i.description) } : null),
  animez: (i, f) => (f.video ? { video: { url: f.video, name: i.title || "Video" } } : null),
  videoz: (i, f) => {
    const items = Object.entries(f).map(([kind, url]) => ({ kind, url, name: i.title || "From another app" }));
    return items.length ? { items } : null;
  },
  imagez: (i, f) => (f.image ? { url: f.image, name: i.title || "Image" } : null),
  characterz: (i, f) => (f.image && i.upload_id ? { upload_id: i.upload_id } : null),
  mixconnectz: (i, f) => (f.audio ? { url: f.audio, title: i.title || "Your track" } : null),
  playlistz: (i) => (i.post_id ? { ...i, kind: "post" } : null),
  battlez: (i) => (i.post_id ? { ...i, kind: "post" } : null),
  occ: (i) => (i.post_id ? { ...i, kind: "post" } : i.journal_id ? { ...i, kind: "journal" } : null),
};
for (const c of COACHES) TAKES[c] = (i) => (i.post_id ? { ...i, kind: "post" } : i.upload_id ? { ...i, kind: "upload" } : i.journal_id ? { ...i, kind: "journal" } : null);
// A picture is an upload too, and no coach can hear one.
for (const c of COACHES) { const go = TAKES[c]; TAKES[c] = (i, f) => (!i.post_id && f.image && !f.audio && !f.video ? null : go(i, f)); }
for (const d of DAWS) TAKES[d] = (i, f) => (f.audio ? { url: f.audio, title: i.title || "Your track" } : null);

/** What `app` is handed for this thing, or null when it can only be opened. */
export const payloadFor = (app, item) => (item && TAKES[app] ? TAKES[app](item, filesOf(item)) : null);
/** Does `app` open WITH this? */
export const carries = (app, item) => payloadFor(app, item) !== null;

// Best fit per kind of thing, most relevant first. Anything not named follows A–Z.
export const FIT = {
  audio: [...COACHES, "postz", "boardz", "mixconnectz", "arsenal", "videoz", "battlez", "playlistz", "distributez",
    "journalz", "messagez", "collabz", "occ"],
  video: ["videoz", "postz", "boardz", "directz", ...COACHES, "battlez", "journalz", "messagez", "occ"],
  image: ["imagez", "postz", "boardz", "videoz", "characterz", "mangaz", "facez", "journalz", "messagez"],
  text: ["sentenceconnectz", "sentencez", "postz", "boardz", "journalz", "messagez", "occ", "collabz"],
  take: [...COACHES, "postz", "boardz", "videoconnectz", "battlez", "journalz", "messagez", "sentenceconnectz"],
  post: ["boardz", ...COACHES, "battlez", "playlistz", "videoconnectz", "journalz", "messagez", "occ"],
};

export const SORTS = [
  { key: "fit", label: "Best fit" },
  { key: "az", label: "A–Z" },
  { key: "last", label: "Last used" },
  { key: "most", label: "Most used" },
];

/** Every tab except `from`, ordered by `sort`. Ties always fall back to A–Z. */
export function rankApps(tabs, { sort = "fit", kind = "", item = null, usage = {}, from = "" } = {}) {
  const fit = FIT[kind] || [];
  const az = (a, b) => a.label.localeCompare(b.label);
  const rows = tabs.filter((t) => t.key !== from && t.key !== "toolz")
    .map((t) => ({ ...t, carries: carries(t.key, item), uses: usage[t.key]?.n || 0, last: usage[t.key]?.last || 0 }));
  const by = {
    az,
    last: (a, b) => b.last - a.last || az(a, b),
    most: (a, b) => b.uses - a.uses || b.last - a.last || az(a, b),
    fit: (a, b) => {
      const ra = fit.indexOf(a.key), rb = fit.indexOf(b.key);
      const fa = ra === -1 ? Infinity : ra, fb = rb === -1 ? Infinity : rb;
      return (fa - fb) || (Number(b.carries) - Number(a.carries)) || az(a, b);
    },
  };
  return rows.sort(by[sort] || by.fit);
}

/** Narrow by a typed search over the label and key. */
export const searchApps = (rows, q) => {
  const n = String(q || "").trim().toLowerCase();
  return n ? rows.filter((r) => r.label.toLowerCase().includes(n) || r.key.includes(n)) : rows;
};

/** Count a send in a usage map (pure; the caller stores it). */
export function bump(usage, app, now = Date.now()) {
  const cur = usage[app] || { n: 0, last: 0 };
  return { ...usage, [app]: { n: cur.n + 1, last: now } };
}
