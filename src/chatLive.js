// A chat that feels instant: how often to ask, a message on screen before the server has it, and a reaction the moment it is pressed.
// Pure, tested. The asking is usePulse.js; the one number it asks for is the server's (chatpulse.py).

const S = 1000;
/** How long to wait before asking again. Quick while somebody is talking, slower as it goes quiet, never while the page is hidden. */
export function waitFor({ hidden, quietFor, open, failed = 0 }) {
  if (hidden) return null;
  const calm = !open ? (quietFor < 30 * S ? 4 * S : 10 * S) : quietFor < 60 * S ? 1.2 * S : quietFor < 5 * 60 * S ? 2.5 * S : 6 * S;
  return Math.min(60 * S, calm * 2 ** Math.min(failed, 5));
}

/** What to say about typing: true at most every 3 s while writing, false once when it stops, undefined when there is nothing new to say. */
export function typingSay({ now, lastKey, lastSaid, text }) {
  const writing = !!text && now - lastKey < 4 * S;
  if (writing) return now - lastSaid >= 3 * S ? true : undefined;
  return lastSaid ? false : undefined;
}
export const typingLine = (names, group) => (!names?.length ? "" : !group ? "typing…" : names.length === 1 ? `@${names[0]} is typing…` : names.length === 2 ? `@${names[0]} and @${names[1]} are typing…` : `${names.length} people are typing…`);

let made = 0;
/** A message as it looks while it is on its way. Its id is far past any real one, so it sorts last. */
export function pending(body, { quote, about, aboutTitle, files } = {}, now = Date.now()) {
  return {
    id: 9e15 + (made = (made + 1) % 1e5), sending: true, mine: true, body, at: new Date(now).toISOString(), items: [], about: null,
    going: [aboutTitle && about ? aboutTitle : "", ...(files || []).map((f) => f.title || "A file")].filter(Boolean),
    reply_to: quote ? { from: quote.from, body: quote.body || "a file" } : null, reactions: { counts: {}, mine: "" },
  };
}

/** The reactions after one press, as the server will answer it: the same one again takes it off. */
export function reacted(r, mood) {
  const counts = { ...(r?.counts || {}) }, had = r?.mine || "", next = had === mood ? "" : mood;
  if (had) { counts[had] = (counts[had] || 1) - 1; if (counts[had] <= 0) delete counts[had]; }
  if (next) counts[next] = (counts[next] || 0) + 1;
  return { counts, mine: next };
}

/** Does Enter send? What they chose, or what other chat apps do: yes on a computer, no on a phone, where Enter is the only new line. */
export const enterDefault = (saved, touch) => (saved === "1" ? true : saved === "0" ? false : !touch);
/** Does this key send the message? Enter when it is set to, Shift+Enter never; Ctrl or ⌘ with Enter always. Never while an input
 *  method is still choosing a character (Japanese, Chinese). */
export const sendsNow = (e, enterSends) => e.key === "Enter" && !e.nativeEvent?.isComposing && (e.ctrlKey || e.metaKey || (enterSends && !e.shiftKey));

// What was being written in each chat, kept on this device until it is sent. Newest thirty chats.
const DRAFTS = "mcz_chat_drafts";
export const chatKey = (where) => (where?.chat ? `c${where.chat}` : where?.user ? `u${where.user}` : "");
export function keepDraft(all, key, text) {
  const rest = Object.entries(all || {}).filter(([k]) => k !== key);
  return Object.fromEntries((text.trim() ? [[key, text], ...rest] : rest).slice(0, 30));
}
export const readDrafts = (store) => { try { return JSON.parse(store.getItem(DRAFTS) || "{}") || {}; } catch { return {}; } };
export const saveDraft = (store, key, text) => { try { store.setItem(DRAFTS, JSON.stringify(keepDraft(readDrafts(store), key, text))); } catch { /* blocked: it lasts as long as the page */ } };

/** The first message that came in unread, where the "New" line goes. 0 for none. */
export const firstNew = (messages, unread) => { const theirs = (messages || []).filter((m) => !m.mine && !m.deleted), said = theirs.find((m) => m.read === false); return said ? said.id : unread > 0 && theirs.length ? theirs[Math.max(0, theirs.length - unread)].id : 0; };
/** How many of theirs came after this one. */
export const newSince = (messages, id) => (messages || []).filter((m) => !m.mine && m.id > id).length;
/** A message passed on: its words and its card. Files stay with whoever sent them. */
export const passOn = (m) => (m.about && !m.about.gone ? { title: m.about.title, about: m.about.item, description: m.body } : { description: m.body });

/** Is this the second tap of a double tap on the same message? */
export const doubleTap = (last, id, now) => !!last && last.id === id && now - last.at < 350;
