// Words for the plan a member is on (membership/plan/). What can be done, when it ends and what comes back are the server's
// (planz.py); this only says it. Pure, so it runs under plain node.
const day = (iso) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "");
export const usd = (c) => `$${((c || 0) / 100).toFixed(2).replace(/\.00$/, "")}`;

/** "StatZ · $15 a month" */
export function planTitle(p) {
  const price = p.price_cents != null && p.every ? ` · ${usd(p.price_cents)} a ${p.every}` : "";
  return `${p.founding && p.tier === "statz" ? "Founding " : ""}${p.label}${price}`;
}

/** What happens next, in one line. */
export function planLine(p) {
  if (p.past_due) return "Your last payment didn't go through. Change your card to keep the plan.";
  if (p.cancelled) return `Cancelled. Yours until ${day(p.ends_at)}, then Free. You won't be charged again.`;
  if (p.renews_at) return `Renews ${day(p.renews_at)}.`;
  if (p.ends_at) return `Yours until ${day(p.ends_at)}. ${p.note}`;
  return p.note || "";
}

const days = (n) => (n >= 1 ? `${n} day${n === 1 ? "" : "s"} left` : "Last day");

/** The ways out, each with what it does said before it is pressed. Inside the ten days the money comes back; after, it doesn't. */
export function waysOut(p) {
  const out = [];
  if (p.refund?.eligible) {
    out.push({ key: "refund", label: "Cancel and get my money back",
      says: `Full refund to your card, and you go back to Free now. ${days(p.refund.days_left)} to do this.` });
  }
  if (p.can_cancel) {
    out.push({ key: "cancel", label: p.refund?.eligible ? "Stop it renewing instead" : "Cancel my plan",
      says: `You keep it until ${day(p.renews_at) || "the end of what you've paid for"}, then go back to Free. No refund, and you won't be charged again.` });
  }
  return out;
}

/** What a member on Premium is told on the StatZ card before paying the usual price. */
export function upgradeLine(p) {
  if (p?.how !== "card" || p.tier !== "premium") return "";
  const left = p.unused_cents > 0 ? ` The ${usd(p.unused_cents)} left on it comes off your next StatZ payment.` : "";
  return `Your Premium stops when StatZ starts, so you never pay for both.${left}`;
}

/** The upgrade buttons (membership/upgrade/), cheapest first: what goes now, and what comes after. */
export function upgradeChoices(o) {
  return Object.entries(o?.plans || {}).sort(([, a], [, b]) => a.cents - b.cents).map(([plan, p]) => ({
    plan, cents: p.cents, ...(p.then_cents
      ? { now: `−${usd(p.cents)} 💵 first ${plan}`, then: `then ${usd(p.then_cents)} a ${plan}` }
      : { now: `−${usd(p.cents)} 💵 once`, then: "lifetime, nothing after" }),
    was: p.cents < p.difference_cents ? usd(p.difference_cents) : "",
  }));
}
