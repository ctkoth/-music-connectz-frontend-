// "Somebody is waiting for a first answer": the words and which one to show. Who is waiting, who fits and what it pays are the server's
// (unanswered.py). Pure, tested.
const KEY = "mcz_answer_skips", KEEP = 50;

export const readSkips = (store) => { try { const v = JSON.parse(store.getItem(KEY) || "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; } catch { return []; } };
export const addSkip = (store, item) => { const v = [item, ...readSkips(store).filter((x) => x !== item)].slice(0, KEEP); try { store.setItem(KEY, JSON.stringify(v)); } catch { /* blocked: offered again next time */ } return v; };

/** The one to show: the server's order, minus the ones passed on here. */
export const pick = (waiting, skips = []) => (Array.isArray(waiting) ? waiting : []).find((w) => w?.item && w.username && !skips.includes(w.item)) || null;

const SAYS = {
  post: ["is waiting for a first opinion", "See it"],
  board: ["asked something and nobody has answered", "Answer"],
  job: ["needs somebody who does what you do", "See the job"],
};
export function answerWords(w) {
  const [says, cta] = SAYS[w.kind] || SAYS.post;
  return { who: `@${w.username}${w.new ? ", new here," : ""} ${says}`, title: w.title || "", cta };
}
/** [[amount, resource key]] for what answering pays. Nothing that pays 0 is named. */
export const answerPays = (w) => ["energy", "spinaz"].map((k) => [Number(w?.pays?.[k]) || 0, k]).filter(([n]) => n > 0);
export const waited = (h) => (h < 48 ? `${h} hours` : `${Math.floor(h / 24)} days`);
