// Promote a post: the words only. What a campaign pays, what it costs and who may earn are the
// server's (apps/economy/promoz.py) — this turns them into the line a member reads BEFORE they act.
// It imports nothing that reads import.meta.env so it runs under plain node.
import { SPINAZ } from "./resources.js";

const plural = (n, one, many) => (n === 1 ? one : many);

// What a listener sees on the card, before pressing play. null = say nothing.
export function earnLine(promo) {
  if (!promo || promo.mine) return null;
  const bits = [];
  if (promo.listen) bits.push({ gain: promo.listen, what: "for listening 30 seconds" });
  if (promo.comment) bits.push({ gain: promo.comment, what: `for a comment of ${promo.comment_min_chars}+ characters${promo.hold_minutes ? `, held ${promo.hold_minutes} min` : ""}` });
  if (!bits.length) return null;
  const done = new Set(promo.earned || []);
  return {
    eligible: !!promo.eligible,
    why: promo.eligible ? "" : promo.why || "",
    left: promo.left,
    hold: promo.hold_minutes || 0,
    declined: declinedLine(promo),
    bits: bits.map((b, i) => ({ ...b, emoji: SPINAZ, done: done.has(i === 0 ? "listen" : "comment") })),
  };
}

// The owner's receipt of a campaign, in words that name what was counted.
export function statusLine(c) {
  if (!c) return "";
  const people = `${c.people} ${plural(c.people, "member", "members")}`;
  const held = c.held ? `, ${c.held} ${SPINAZ} held for comments` : "";
  const declined = c.declined ? ` ${c.declined} ${plural(c.declined, "comment", "comments")} declined.` : "";
  return `${c.paid} of ${c.budget} ${SPINAZ} paid out to ${people}: ${c.listens} ${plural(c.listens, "listen", "listens")}, ${c.comments} ${plural(c.comments, "comment", "comments")}${held}. ${c.left} ${SPINAZ} left.${declined}`;
}

// "the promoter declined 2 of 5 comments" — shown on the card once any were, so declining everything to take the
// budget back is visible to the next person about to comment. "" when none were.
export function declinedLine(promo) {
  const d = Number(promo?.comments_declined) || 0;
  const t = Number(promo?.comments_total) || 0;
  if (d <= 0 || t <= 0) return "";
  return `The promoter declined ${d} of ${t} ${plural(t, "comment", "comments")}.`;
}

// A budget typed into the box: whole number inside the server's range, or null.
export function cleanBudget(raw, min, max) {
  const n = Math.floor(Number(String(raw).replace(/[^\d]/g, "")));
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

export function genresFrom(text) {
  const out = [];
  for (const g of String(text || "").split(/[,\n]/)) {
    const k = g.trim().toLowerCase().slice(0, 40);
    if (k && !out.includes(k)) out.push(k);
  }
  return out.slice(0, 5);
}

// After a comment or a listen: what the server SAYS it paid out of a promotion. Nothing paid (0, absent,
// not a number) says nothing — the gain was stated before the press, so silence is not a loss to explain.
// A comment is HELD before it pays: say how much and for how long, and that it is paid only if it stands.
export function promoHeldLine(held, minutes) {
  const n = Number(held);
  if (!Number.isFinite(n) || n <= 0) return "";
  const m = Number(minutes) > 0 ? ` for ${Number(minutes)} min` : "";
  return `Promoted post: +${n} ${SPINAZ} held${m}, paid if your comment stands.`;
}

export function promoPaidLine(paid) {
  const n = Number(paid);
  if (!Number.isFinite(n) || n <= 0) return "";
  return `Promoted post: +${n} ${SPINAZ} paid out of its budget.`;
}
