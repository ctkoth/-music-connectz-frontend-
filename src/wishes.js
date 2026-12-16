// WishlistZ, ReWardZ and EquipmentZ: the small pure decisions — how a price is typed and shown, what a request carries, and
// the sentence a number turns into. Every rule, ceiling, price, goal and refusal is the server's (wishlistz.py, rewardz.py,
// equipmentz.py); nothing here decides who may do what. No imports, so node can test it.

export const dollars = (cents) =>
  cents == null ? "" : `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** A typed price → {cents} | {cents: null} for blank | {error}. "$1,249.50" → 124950. Never guesses at junk. */
export function parseDollars(text) {
  const t = String(text ?? "").trim().replace(/^\$/, "").replace(/[,\s]/g, "");
  if (!t) return { cents: null };
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return { error: "A price is dollars and cents, like 59 or 59.99." };
  const cents = Math.round(Number(t) * 100);
  if (cents > 10_000_000) return { error: "A price has to be $100,000 or less." };
  return { cents };
}

/** The body for a new or edited wish. Only the fields the form holds; a bad price stops it before anything is sent. */
export function wishBody(f) {
  const price = parseDollars(f.price);
  if (price.error) return { error: price.error };
  return { body: { name: f.name, kind: f.kind, note: f.note || "", link: f.link || "", price_cents: price.cents, budget_category: f.budget_category || "" } };
}

/** "3 of 12 wishes" — the plan's number before anything is added (null limit = no ceiling). */
export const wishCount = (used, limit) => (limit == null ? `${used} wishes` : `${used} of ${limit} wishes`);

/** "7 more to go" / "Earned — take it" / "Claimed". */
export function progressLine(r) {
  if (!r) return "";
  if (r.state === "claimed") return "Claimed";
  if (r.state === "earned") return "Earned — it's yours to take";
  const left = Math.max(r.goal - r.done, 0);
  return `${r.done} of ${r.goal} tasks · ${left} more to go`;
}

/** The bar's fill, 0..1 — counts only, never a score. */
export const fill = (r) => (r && r.goal > 0 ? Math.min(r.done / r.goal, 1) : 0);

/** BudgetZ's read on an earned reward, in a sentence; "" when there is none. It says what the month holds, and spends nothing. */
export const budgetLine = (v) => (v ? v.reason : "");

/** The body for making a reward. A wish brings its own title when none is typed. */
export function rewardBody(f) {
  const goal = Number(f.goal);
  if (!Number.isInteger(goal) || goal < 1) return { error: "A goal is a whole number of tasks." };
  const body = { goal, only_verified: !!f.only_verified, note: f.note || "" };
  if (f.title) body.title = f.title;
  if (f.wish) body.wish = Number(f.wish);
  if (!body.title && !body.wish) return { error: "Say what you get, or pick a wish." };
  return { body };
}

/** The body for bringing a wish into gear. The price rides along only when ticked. */
export const importBody = (f) => ({
  wish: f.wish, kind: f.kind, where: f.where || "home", with_price: !!f.with_price,
});

/** Only an http(s) address becomes an anchor: the server cleans it, and this is the second look at the one place it is drawn. */
export const safeHref = (url) => (/^https?:\/\/[^\s<>"]+$/i.test(String(url || "")) ? url : "");
