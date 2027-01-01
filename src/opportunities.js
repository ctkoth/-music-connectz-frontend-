// OpportunitieZ words and bodies. Pure, tested. Every list, limit and refusal is the server's.
import { centsFrom } from "./beatStore.js";

export const ANSWERED = { sent: "Sent. Waiting to hear.", short: "👀 You're on their shortlist", chosen: "🎉 They chose you", no: "They went with somebody else" };
export const BLANK = { title: "", skill: "", about: "", way: "online", place: "", pay: "money", amount: "", unit: "job", pct: "", spots: "1", deadline: "" };

const day = (iso) => { const [y, m, d] = String(iso).split("-").map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
export const today = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

/** "Closes today", "Closes in 3 days", or nothing. */
export function closesText(deadline, now = new Date()) {
  if (!deadline) return "";
  const n = day(deadline) - day(today(now));
  return n < 0 ? "Closed" : n === 0 ? "Closes today" : n === 1 ? "Closes tomorrow" : `Closes in ${n} days`;
}
export const whereText = (o) => [o.way_label, o.place].filter(Boolean).join(" · ");
export const spotsText = (n) => (n > 1 ? `${n} people` : "");
export const answersText = (n) => (n === 1 ? "1 answer" : `${n || 0} answers`);
export const roomText = (r) => (!r ? "" : r.limit === null ? "" : `${r.up} of ${r.limit} up${r.full && r.next ? `. ${r.next}.` : ""}`);

/** What stops this form, in words, or "". The server checks again. */
export function formProblem(f, meta) {
  if (!f.skill) return "Pick who you're looking for.";
  if (f.title.trim().length < 6) return "Say what you need in a few words.";
  if (f.pay === "money") { const c = centsFrom(f.amount); if (!c || c < 100) return "Say how much, $1 or more."; }
  if (f.pay === "split" && !(/^\d+$/.test(f.pct) && Number(f.pct) >= 1 && Number(f.pct) <= 100)) return "What percent, from 1 to 100?";
  if (["trade", "free"].includes(f.pay) && !f.about.trim()) return f.pay === "trade" ? "Say what you'll trade, in the details." : "Say what they get out of it, in the details.";
  if (!/^\d+$/.test(f.spots) || Number(f.spots) < 1 || Number(f.spots) > (meta?.spots_max || 20)) return "How many people?";
  return "";
}
export function bodyOf(f) {
  return {
    title: f.title.trim(), skill: f.skill, about: f.about.trim(), way: f.way, place: f.way === "online" ? "" : f.place.trim(), pay: f.pay,
    ...(f.pay === "money" ? { pay_cents: centsFrom(f.amount), pay_unit: f.unit } : {}), ...(f.pay === "split" ? { split_pct: Number(f.pct) } : {}),
    spots: Number(f.spots), deadline: f.deadline || null,
  };
}
export const formFrom = (o) => ({
  title: o.title, skill: o.skill, about: o.about, way: o.way, place: o.place, pay: o.pay, amount: o.pay_cents ? String(o.pay_cents / 100) : "", unit: o.pay_unit || "job",
  pct: o.split_pct ? String(o.split_pct) : "", spots: String(o.spots), deadline: o.deadline || "",
});
/** A profile's "What I Need" note as the start of a posting. */
export const formFromNote = (s) => ({ ...BLANK, title: String(s?.help_needed || ""), about: [s?.status, s?.current_reach, s?.rate && `Rate: ${s.rate}`].filter(Boolean).join("\n") });

/** The question put to the server for the Find list. */
export function findPath(f, offset = 0) {
  const p = new URLSearchParams();
  for (const k of ["q", "skill", "pay", "way", "sort"]) if (String(f[k] || "").trim()) p.set(k, String(f[k]).trim());
  if (f.fit) p.set("fit", "1");
  if (f.saved) p.set("saved", "1");
  if (offset) p.set("offset", String(offset));
  const s = p.toString();
  return `/api/economy/opportunitiez/open/${s ? `?${s}` : ""}`;
}
export const narrowed = (f) => !!(String(f.q || "").trim() || f.skill || f.pay || f.way || f.fit || f.saved || f.sort === "soon");
