// SentenceZ's pin, folders, tags and search: wording and request shapes only. Which notes match a search, how many folders a plan
// keeps, what a refusal says and the tag cleaning are the server's (apps/economy/worksaves.py); this file decides none of them.
export const metaUrl = (wid) => `/api/economy/works/sentencez/${wid}/meta/`;

/** The list's address for the filters on screen. A blank filter sends nothing; "none" asks for notes in no folder. */
export function listUrl({ q = "", folder = "all", tag = "", pinned = false } = {}) {
  const p = new URLSearchParams({ app: "sentencez" });
  if (String(q).trim()) p.set("q", String(q).trim());
  if (folder && folder !== "all") p.set("folder", folder);
  if (tag) p.set("tag", tag);
  if (pinned) p.set("pinned", "1");
  return `/api/economy/works/?${p}`;
}

/** Only the fields that changed are sent, so organising one thing can never overwrite another. */
export function metaBody(was, now) {
  const b = {};
  if ((now.pinned ?? was.pinned) !== !!was.pinned) b.pinned = !!now.pinned;
  if (now.folder !== undefined && now.folder !== (was.folder || "")) b.folder = now.folder;
  if (now.tags !== undefined && now.tags.join("\n") !== (was.tags || []).join("\n")) b.tags = now.tags;
  return b;
}

/** "hook, verse 2 #bridge" -> ["hook", "verse 2", "bridge"] (the server cleans again and keeps the first few). */
export const tagsFromText = (t) => String(t || "").split(/[,\n#]/).map((s) => s.trim()).filter(Boolean);

export const filtering = ({ q, folder, tag, pinned }) => !!(String(q || "").trim() || (folder && folder !== "all") || tag || pinned);

/** Whether this device's own list of notes should be shown too: only when nothing narrows by folder, tag or pin. */
export const showLocalOnly = ({ folder, tag, pinned }) => !((folder && folder !== "all") || tag || pinned);

export function foldersLine(held, limit) {
  if (limit == null) return `${held} folders · as many as you like`;
  return `${held} of ${limit} folders`;
}

/** At the number: say it before the press. Every folder stays; only a new name is held. */
export const foldersFull = (held, limit) => limit != null && held >= limit;
