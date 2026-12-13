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
  return q ? chats.filter((c) => `${c.user} ${c.last}`.toLowerCase().includes(q)) : chats;
};

// The chat list's filters. "Sent by me" is the chats whose last message is mine, so it is the ones waiting on a reply.
export const CHAT_FILTERS = [
  { key: "all", label: "All" },
  { key: "unread", label: "Unread" },
  { key: "sent", label: "Sent by me" },
];
export const filterChats = (chats, filter) =>
  filter === "unread" ? chats.filter((c) => c.unread > 0)
    : filter === "sent" ? chats.filter((c) => c.last_mine === true)
    : chats;
