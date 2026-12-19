// Lilith's standing daily rewards: the words around the server's list (pure, runs under plain node). The server decides what, how much and whether.
export function rowLine(q) {
  if (!q) return "";
  if (q.earned) return "Paid today";
  return q.goal > 1 ? `${q.done} of ${q.goal} so far` : "Not yet today";
}
export const leftLine = (e) => (e && Number.isFinite(e.left) ? `${e.left} of ${e.max} left to earn today` : "");
/** A list the server sent, or [] when it sent none (an older server, a failed sweep): the card then shows nothing. */
export const quests = (e) => (Array.isArray(e?.quests) ? e.quests.filter((q) => q && q.key && q.label) : []);

/** Where the member's 🍥 stand against a month of the plans above theirs, from the server's own numbers; "" for the top plan. */
export function towardLine(t) {
  if (!t || !Number.isFinite(t.balance)) return "";
  const n = (x) => Number(x).toLocaleString("en-US");
  if (t.tier === "free") return `You have ${n(t.balance)} 🍥. A month of Premium is ${n(t.premium)} 🍥 and a month of StatZ is ${n(t.statz)} 🍥.`;
  if (t.tier === "premium") return `You have ${n(t.balance)} 🍥. A month of StatZ is ${n(t.statz)} 🍥.`;
  return "";
}
