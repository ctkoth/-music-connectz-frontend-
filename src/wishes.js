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
  return { body: { name: f.name, kind: f.kind, note: f.note || "", link: f.link || "", price_cents: price.cents, budget_category: f.budget_category || "", skill: f.skill || "", ...(f.skill_asked ? { skill_asked: true } : {}) } };
}

/** Answering "is it for this skill?": yes sets the skill and ends the question, no only ends it (and stays ended). */
export const answerBody = (skill) => (skill ? { skill, skill_asked: true } : { skill_asked: true });

/** The question itself, from the server's suggestion: "Is it for Singer?" — a guess with its reason, never an assumption. */
export const askLine = (s) => (s && s.skill ? `Is it for ${s.skill}?` : "");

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

/** "▲ +1.2" / "▼ −0.8" / "no change" / "—" (a side with too few to compare). A fall is worded like a rise, never hidden or red. */
export function changeText(n) {
  if (n == null) return "—";
  if (n === 0) return "no change";
  return n > 0 ? `▲ +${n}` : `▼ −${Math.abs(n)}`;
}

/** Years of experience, one decimal; null is "no dates yet", never 0. */
export const yearsText = (y) => (y == null ? "no dates yet" : `${y} yr`);

/** The body that ties a piece to skills and, optionally, says the day it was got (blank clears the day). */
export function skillsBody(name, skills, acquired) {
  const body = { name, skills: [...new Set(skills)] };
  if (acquired !== undefined) body.acquired = acquired || "";
  return body;
}

/** The body for a price you saw: dollars typed → cents, and the shop. A bad or empty price stops it before anything is sent. */
export function priceBody(f) {
  const p = parseDollars(f.price);
  if (p.error) return { error: p.error };
  if (!p.cents) return { error: "Say what price you saw." };
  return { body: { price_cents: p.cents, shop: (f.shop || "").trim().slice(0, 40) } };
}

/** The shops to show first and the ones folded behind "more". The server orders them, most likely first. */
export function splitShops(list, n = 6) {
  const all = Array.isArray(list) ? list : [];
  return { top: all.slice(0, n), rest: all.slice(n) };
}

/** Which of a take's gear-advice products to add, as the request the server reads by index. */
export const fromCoachBody = (takeId, item, product) => ({ take_id: takeId, item, product });

/** Corey's colour paradigm: green is a gain, red a loss, grey is no change (and "too few to compare"). */
export const changeClass = (n) => (n == null || n === 0 ? "text-slate-400" : n > 0 ? "text-emerald-300" : "text-mcz-ember");

/** The coach-score projection for a wish, in words — always with a question mark, always a guess. `null` when the wish names no skill.
 *  A number is said only when the server has one (two or more pieces behind it); otherwise its own reason. */
export function projectionLine(p) {
  if (!p) return null;
  if (p.projected == null) return { head: `Coach score if you get it?`, value: null, text: p.why };
  const v = p.projected;
  return { head: "Coach score if you get it?", value: v, text: `${v > 0 ? `▲ +${v}` : v < 0 ? `▼ −${Math.abs(v)}` : "no change"}? — the middle of how your coach overall moved after ${p.pieces.length} piece${p.pieces.length === 1 ? "" : "s"} you own for ${p.skill}` };
}
