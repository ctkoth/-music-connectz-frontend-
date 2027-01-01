// The first question a new member is asked: what do you need? Everything else (settings, a birthday, a persona) waits until they have
// gotten something. Pure, tested. Done is only ever read off the server's `progress`.
const KEY = "mcz_first_need";
export const NEEDS = [
  { key: "feedback", app: "skillz", title: "Feedback on my work", line: "A score and what to fix, in a minute.", done: "score", move: { title: "Get your feedback", line: "Record 10 seconds, or send a file.", cta: "Start" } },
  { key: "people", app: "opportunitiez", title: "Somebody to work with", line: "Say who you need. They come to you.", done: "asked", tab: "opportunitiez", target: "opportunitiez-post", move: { title: "Say who you need", line: "One line and what it pays. Free.", cta: "Say it" } },
  { key: "work", app: "opportunitiez", title: "Work", line: "See who needs what you do, and what it pays.", done: "answered", tab: "opportunitiez", target: "", move: { title: "Find work", line: "Answer one you could do. Free.", cta: "Look" } },
];
/** What they make, and the coach that scores it. */
export const MAKES = [
  ["singz", "Singing"], ["rapz", "Rap"], ["producez", "Beats"], ["songz", "A whole song"], ["guitarz", "Guitar"], ["bassz", "Bass"], ["keyz", "Piano"], ["drumz", "Drums"],
  ["violinz", "Violin"], ["dancez", "Dance"], ["actz", "Acting"], ["designz", "Design"],
].map(([tab, label]) => ({ tab, label, target: tab === "designz" ? "design-coach" : "bosstake-mic" }));

export const readNeed = (store) => { try { const v = JSON.parse(store.getItem(KEY) || "null"); return v && typeof v === "object" ? v : {}; } catch { return {}; } };
export const saveNeed = (store, v) => { try { store.setItem(KEY, JSON.stringify(v)); } catch { /* blocked: asked again next time */ } };

/** Ask somebody who has done nothing yet and hasn't said "later". Not before the server has answered. */
export const shouldAsk = (progress, need) => !!progress && !need?.later && !progress.score && !progress.post && !progress.asked && !progress.answered;
/** Their one next move while that is so: the question, or the thing they picked and haven't done. */
export function needMove(progress, need) {
  if (!shouldAsk(progress, need)) return null;
  const n = NEEDS.find((x) => x.key === need?.key), make = MAKES.find((m) => m.tab === need?.make);
  const to = n && (n.tab ? { tab: n.tab, target: n.target } : make);
  if (!to) return { key: "need", app: "onboardz", title: "What do you need?", line: "One tap and you're there.", cta: "Say", tab: "onboardz", target: "first-ask" };
  return { key: "need", app: to.tab, ...n.move, tab: to.tab, target: to.target };
}
