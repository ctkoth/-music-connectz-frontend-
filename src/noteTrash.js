// SentenceZ's Trash and earlier versions: wording and request shapes only. The 30 days, the plan's number of versions, which
// version rolls off and every refusal are the server's (apps/economy/worksaves.py); this file decides none of them.
export const WORKS = "/api/economy/works/sentencez";

export const trashUrl = () => "/api/economy/works/?app=sentencez&trash=1";
export const restoreUrl = (wid) => `${WORKS}/${wid}/restore/`;
export const foreverUrl = (wid) => `${WORKS}/${wid}/?forever=1`;
export const versionsUrl = (wid) => `${WORKS}/${wid}/versions/`;
export const versionUrl = (wid, id) => `${WORKS}/${wid}/versions/${id}/`;
export const versionRestoreUrl = (wid, id) => `${WORKS}/${wid}/versions/${id}/restore/`;

export const deleteConfirm = (name, days = 30) =>
  `Move "${name}" to the Trash? You can restore it for ${days} days, then it is gone.`;
export const foreverConfirm = (name) => `Delete "${name}" for good? This cannot be undone.`;
export const restoreConfirm = (label) =>
  `Put ${label} back as the note? What is there now is kept as a version first, so you can come back.`;

const dateOf = (ms) => new Date(Number(ms)).toLocaleDateString([], { month: "short", day: "numeric" });
const timeOf = (ms) => new Date(Number(ms)).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
export const when = (ms) => `${dateOf(ms)}, ${timeOf(ms)}`;

/** "Gone on Jan 18" for a trashed note (the server's purge_at), never a made-up day. */
export const goneLine = (purgeAt) => (purgeAt ? `Gone on ${dateOf(purgeAt)} unless you restore it.` : "");

/** What a version is called in a list: the member's label, else "Saved by itself" (automatic) or "Saved by you". */
export const versionName = (v) => (v?.label ? v.label : v?.auto ? "Saved by itself" : "Saved by you");
export const sizeLine = (bytes) => (bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`);

/** A few lines of a version's text, so it can be looked at before it is put back. */
export const excerpt = (data, max = 600) => {
  const t = String(data?.text || "").trim();
  return t.length > max ? `${t.slice(0, max).trimEnd()}…` : t;
};

/** "Keeps 3 versions, 4 more on Premium…" is the server's `next`; this adds the count line before the press. */
export const countLine = (n, limit) => (limit == null ? `${n} saved · your plan keeps as many as you like` : `${n} of ${limit} kept`);
