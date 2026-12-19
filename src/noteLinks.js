// SentenceZ's [[links]]: wording and request shapes only. Which title is which note, who links back and the rename that carries a
// link along are the server's (apps/economy/worksaves.py); this file decides none of them.
export const linksUrl = (wid) => `/api/economy/works/sentencez/${wid}/links/`;
export const linkText = (title) => `[[${String(title).replace(/[\[\]\n]/g, " ").trim()}]]`;
export const newNoteWid = () => `n${Date.now().toString(36)}`;
/** The body that makes an empty note with this title, so a link to a note that does not exist yet can become one. */
export const createBody = (title, now = Date.now()) => ({ name: String(title).slice(0, 120), updated: now, data: { title: String(title), text: "", html: "" } });
export const outLine = (o) => (o.wid ? `${o.title}` : `${o.title} — no note has this title yet`);
export const countLine = (out, back) => `${out.length} link${out.length === 1 ? "" : "s"} out · ${back.length} linking here`;
