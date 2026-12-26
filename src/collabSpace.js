// The words and small decisions of a collab's shared storage (components/CollabSpace.jsx, daw/SharedBar.jsx). Pure, so it runs under
// plain node. Whose plan covers it, what fits, whose turn it is and when it ends are all the server's (apps/economy/collabspace.py).

/** 1607.6 -> "1.6 GB", 40 -> "40 MB". */
export const size = (mb) => (mb > 0 && mb < 0.05 ? "under 0.1 MB" : mb >= 1024 ? `${Math.round((mb / 1024) * 10) / 10} GB` : `${mb >= 10 ? Math.round(mb) : Math.round(mb * 10) / 10} MB`);

/** Collabs a member may share into: still going, and they said yes to it. */
export const openDeals = (deals, me) => (deals || []).filter((d) => !["released", "refunded", "cancelled"].includes(d.status)
  && (d.mine || (d.participants || []).some((p) => p.username === me && p.accepted_at)));

export const others = (deal, me) => (deal?.participants || []).map((p) => p.username).filter((u) => u && u !== me);

/** Who covers it and what that means, in one line. */
export function coverLine(cover) {
  if (!cover) return "";
  const who = cover.mine ? "Your" : `@${cover.username}'s`;
  return `${who} ${cover.plan} plan covers this: one file up to ${size(cover.upload_mb)}, ${size(cover.used_mb)} of ${size(cover.limit_mb)} used.`;
}

export const offerLine = (offer, limit) => `Your ${offer.plan} plan covers everybody on this collab: files up to ${size(offer.upload_mb)} each, whoever sends them. `
  + `It sets aside up to ${size(limit)} of your storage (${size(offer.free_mb)} free).`;

/** What a bigger plan would cover, said beside the smaller one's own offer: "Premium covers files up to 1 GB each, …". */
export const biggerLine = (offer) => (offer?.bigger || []).map((b) => `${b.plan} covers files up to ${size(b.upload_mb)} each, ${size(b.most_mb)} in all`).join(". ")
  + (offer?.bigger?.length ? "." : "");

/** Whose turn, from one file's row. */
export function turnLine(f) {
  if (f?.holder?.mine) return f.wanted_by ? `You're working on it. @${f.wanted_by} would like a turn.` : "You're working on it.";
  if (f?.holder) return `@${f.holder.username} is working on it.`;
  return "Free: nobody is working on it.";
}

export function endsLine(iso, now = Date.now()) {
  if (!iso) return "";
  const days = Math.max(0, Math.ceil((new Date(iso) - now) / 86400000));
  return `Nothing new goes in now. What's here stays ${days === 0 ? "until later today" : days === 1 ? "one more day" : `${days} more days`}, so keep your own copy of what you need.`;
}

/** What a shared session's bar should offer, from the server's row and this device's. */
export function barState({ turn, rev, unsent }) {
  if (!turn) return "offline";
  if (turn.holder?.mine) return "mine";
  if (turn.rev > rev && !unsent) return "newer";
  return turn.holder ? "theirs" : "free";
}

/** What ticking it on the new-deal form sets aside: the server's own default (default_mb), so the form says the number before the press. */
export function coverMb(storageMb) {
  const c = [1024, 2048, 5120, 10240].filter((x) => x <= Math.floor((storageMb || 0) / 2));
  return c.length ? c[c.length - 1] : Math.floor((storageMb || 0) / 2);
}
