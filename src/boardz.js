// Pure helpers for BoardZ. The boards, their wording and every rule are the server's (apps/economy/boardz.py).
export const groupBoards = (boards) => {
  const out = { community: [], services: [] };
  for (const b of boards || []) (out[b.group === "services" ? "services" : "community"]).push(b);
  return out;
};
export const threadCount = (n) => (n === 1 ? "1 thread" : `${n || 0} threads`);
export const replyCount = (n) => (n === 1 ? "1 reply" : `${n || 0} replies`);

/** A title, and something under it: words, a file, a poll with two answers, or a thing from another app. */
export const canPost = (title, d = {}, titleMax = 120) => {
  const t = String(title || "").trim();
  return t.length >= 3 && t.length <= titleMax && hasSomething(d);
};
export const hasSomething = (d) => !!(String(d.body || "").trim() || d.files?.length || pollBody(d.poll) || d.about);

/** {options, days} once two different answers are filled in, else null. */
export function pollBody(poll) {
  const options = (poll?.options || []).map((o) => o.trim()).filter(Boolean);
  return options.length > 1 && new Set(options.map((o) => o.toLowerCase())).size === options.length ? { options, days: poll.days || 7 } : null;
}

export function newThreadBody(title, d, items = []) {
  const poll = pollBody(d.poll);
  return { title: String(title || "").trim(), body: String(d.body || "").trim(), ...(items.length ? { items } : {}), ...(poll ? { poll } : {}), ...(d.about ? { about: d.about } : {}) };
}

/** What another app handed over, as a draft. A thing with its own page goes on as its card, so its file isn't attached twice. */
export function draftFrom(p) {
  const files = p.item ? [] : ["audio", "video", "image"].filter((k) => p[`${k}_url`]).map((k) => ({ type: k, url: p[`${k}_url`], title: p.title || "" }));
  // A card's own address would only repeat it.
  const link = p.item ? "" : p.link || "";
  return { title: String(p.title || "").slice(0, 120), body: [p.text, link].filter(Boolean).join("\n\n"), files, about: p.item || "", aboutTitle: p.item ? p.title || "" : "" };
}

/** Replies in order, each knowing what it answers when that isn't simply the thread. */
export function withQuotes(replies) {
  const by = Object.fromEntries((replies || []).map((r) => [r.id, r]));
  return (replies || []).map((r) => {
    const to = r.reply_to ? by[r.reply_to] : null;
    return { ...r, quote: to ? { id: to.id, user: to.user, text: to.deleted ? "This reply was deleted." : clip(to.body) } : null };
  });
}
const clip = (s, n = 110) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n)}…` : t || "a file"; };

/** The next vote when one arrow is pressed: pressing the one you're on clears it. */
export const nextVote = (mine, pressed) => (mine === pressed ? 0 : pressed);

/** ?t=12&r=34 from an address, or null. */
export function spotFrom(search) {
  const q = new URLSearchParams(search || "");
  const n = (k) => (/^\d{1,12}$/.test(q.get(k) || "") ? Number(q.get(k)) : 0);
  return n("t") ? { thread: n("t"), reply: n("r") } : null;
}
export const threadUrl = (id) => `/board?t=${id}`;

/** "3 days left", from the one end time the server stored. */
export function pollLeft(closesAt, now = Date.now()) {
  const h = (new Date(closesAt).getTime() - now) / 3600000;
  if (!(h > 0)) return "Closed";
  if (h < 1) return "Closes within the hour";
  return h < 48 ? `Closes in ${Math.round(h)} hour${Math.round(h) === 1 ? "" : "s"}` : `Closes in ${Math.round(h / 24)} days`;
}
