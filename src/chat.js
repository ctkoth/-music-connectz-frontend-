// The words a chat list and a thread put on times. Pure, so node can test it.
const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const clock = (d) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const daysAgo = (at, now) => Math.round((day(new Date(now)) - day(new Date(at))) / 86400000);

export function dayLabel(at, now = Date.now()) {
  const n = daysAgo(at, now), d = new Date(at);
  if (n <= 0) return "Today";
  if (n === 1) return "Yesterday";
  if (n < 7) return d.toLocaleDateString("en-US", { weekday: "long" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(d.getFullYear() === new Date(now).getFullYear() ? {} : { year: "numeric" }) });
}

export const messageTime = (at) => clock(new Date(at));

export const listTime = (at, now = Date.now()) => (daysAgo(at, now) <= 0 ? messageTime(at) : dayLabel(at, now));

export const findChats = (chats, query) => {
  const q = String(query || "").trim().replace(/^@/, "").toLowerCase();
  return q ? chats.filter((c) => `${c.user || c.name} ${c.last}`.toLowerCase().includes(q)) : chats;
};

// The chat list's filters. Inbox is the chats where the other side wrote last; Outbox is the ones where the last word is
// mine, so it is the ones waiting on a reply.
export const CHAT_FILTERS = [
  { key: "all", label: "All" },
  { key: "unread", label: "Unread" },
  { key: "inbox", label: "Inbox", icon: "lilith_inbox.png" },
  { key: "outbox", label: "Outbox", icon: "messagez_outbox.png" },
];
export const filterChats = (chats, filter) =>
  filter === "unread" ? chats.filter((c) => c.unread > 0)
    : filter === "inbox" ? chats.filter((c) => c.last_mine === false)
    : filter === "outbox" ? chats.filter((c) => c.last_mine === true)
    : chats;

/** Both kinds of chat in one list, newest first. A row has `user` or `chat`, and that is also how a chat is opened. */
export const chatRows = (d) => [
  ...(d?.conversations || []),
  ...(d?.chats || []).map(({ id, ...c }) => ({ ...c, chat: id })),
].sort((a, b) => (a.at < b.at ? 1 : -1));

export const sameChat = (a, b) => !!a && !!b && (a.chat ? a.chat === b.chat : !b.chat && a.user === b.user);
/** Where one chat is read and written. */
export const chatPath = (c) => (c.chat ? `/api/economy/messages/chats/${c.chat}/` : `/api/economy/messages/?with=${encodeURIComponent(c.user)}`);

/** The address a notice opens: /message?chat=3 or ?with=ann. Null for anything else. */
export function chatFrom(search) {
  const q = new URLSearchParams(search || "");
  const chat = q.get("chat") || "", user = q.get("with") || "";
  return /^\d+$/.test(chat) ? { chat: Number(chat) } : /^\w{1,150}$/.test(user) ? { user } : null;
}

/** What is on screen plus what just came. The newest page moves on as people write, so nothing between two reads is lost. */
export function joinMessages(have, got) {
  const by = new Map((have || []).map((m) => [m.id, m]));
  for (const m of got || []) by.set(m.id, m);
  return [...by.values()].sort((a, b) => a.id - b.id);
}

/** What another app sent here, as a draft: words, files that are the sender's own, a card for something with a page. */
export function draftFrom(p) {
  const d = {
    body: [p?.title && !p.about ? p.title : "", p?.description].filter(Boolean).join("\n\n").slice(0, 4000),
    files: (p?.files || []).filter((f) => f?.url).map((f) => ({ type: f.type, title: f.title || p.title || "", url: f.url })),
    about: p?.about || "", aboutTitle: p?.about ? p.title || "What you sent" : "",
  };
  return d.body || d.files.length || d.about ? d : null;
}

/** Text cut into words and web addresses, so an address can be pressed. The full stop after one is not part of it. */
export function textBits(text) {
  const out = [];
  let at = 0;
  for (const m of String(text || "").matchAll(/https?:\/\/[^\s<>"]+/g)) {
    const url = m[0].replace(/[.,!?;:'")\]]+$/, "");
    if (m.index > at) out.push({ text: text.slice(at, m.index) });
    out.push({ url });
    at = m.index + url.length;
  }
  if (at < String(text || "").length) out.push({ text: text.slice(at) });
  return out;
}

export const mmss = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}m`
  : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
export const peopleLine = (n) => (n === 1 ? "Only you so far" : `${n} people`);
export const kindOfFile = (f) => { const k = (f?.type || "").split("/")[0]; return ["image", "audio", "video"].includes(k) && !/svg/.test(f.type) ? k : "file"; };
