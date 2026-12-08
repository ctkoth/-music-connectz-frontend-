// Paying for a membership with SpinaZ: the words only. Every price, period, discount, seat count and refusal is the
// server's (apps/economy/spinaz_membership.py, GET membership/spinaz/) — this turns them into the line a member reads
// BEFORE they press. It imports nothing that reads import.meta.env so it runs under plain node.
import { SPINAZ } from "./resources.js";

const n = (v) => Number(v || 0).toLocaleString("en-US");
const day = (iso) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const NAME = { premium: "Premium", statz: "StatZ" };

// "−700 🍥": the cost, with the resource, the way the paradigm wants it.
export const costText = (item) => `−${n(item?.cost?.amount ?? item?.spinaz)} ${SPINAZ}`;

// What it buys, in the member's terms: a date, or for good. null when the server sent neither.
export function gainText(item) {
  const g = item?.gain;
  if (!g) return null;
  const name = NAME[g.tier] || g.tier;
  if (g.forever) return `${name} for good`;
  return g.until ? `${name} until ${day(g.until)}` : null;
}

export function replacesLine(item) {
  const d = item?.replaces_days || 0;
  return d > 0 ? `Replaces the ${n(d)} day${d === 1 ? "" : "s"} left on your current plan; those days are not credited.` : "";
}

// Shown INSTEAD of the price being a surprise: how far short, before anything is pressed.
export const shortLine = (item) => (item?.short > 0 ? `You need ${n(item.short)} more ${SPINAZ}.` : "");

export function currentLine(state) {
  const c = state?.current;
  if (!c) return "";
  if (c.lifetime) return "You have StatZ for good.";
  const name = NAME[c.tier];
  if (c.until && name) return `You're on ${name} until ${day(c.until)}, paid in ${SPINAZ}.`;
  if (c.billed_elsewhere && name) return `Your ${name} plan is billed another way, so it can't be paid in ${SPINAZ} on top.`;
  return "";
}

// The founding plans first (the scarce, cheaper ones), then StatZ, then Premium. The order is the member's saving.
export function groupPlans(items) {
  const list = Array.isArray(items) ? items : [];
  const founding = list.filter((i) => i.founding);
  const rest = list.filter((i) => !i.founding);
  return [
    { key: "founding", title: "Founding 50", rows: founding },
    { key: "statz", title: "StatZ", rows: rest.filter((i) => i.tier === "statz") },
    { key: "premium", title: "Premium", rows: rest.filter((i) => i.tier === "premium") },
  ].filter((g) => g.rows.length);
}

// The one sentence a button's confirm shows: the exact price and what it buys, so a large purchase is read first.
export const confirmText = (item) =>
  `${costText(item)} for ${gainText(item) || item.label}. ${item.replaces_days > 0 ? replacesLine(item) + " " : ""}It is not refunded.`;
