// The strongest and weakest parts of one take, in the words a member reads: "Strongest: Flow 🌊 8 · Weakest: Breath 🫁 4".
// The numbers are the coach's own, and so are the part names (the server's labels). This only finds the highest and the lowest.
// Pure, so it runs under plain node (scoreSummary.test.mjs).

/** {strongest, weakest, even} over the parts this take was given a number for. null when there are fewer than two parts to compare,
 *  and a tie is named as a tie: two parts at the top are both "strongest", never one picked over the other. */
export function scoreSummary(scores, labels = {}) {
  const parts = Object.entries(scores || {})
    .filter(([k, v]) => labels[k] && Number.isFinite(v))
    .map(([k, v]) => ({ key: k, label: labels[k], value: v }));
  if (parts.length < 2) return null;
  const top = Math.max(...parts.map((p) => p.value));
  const low = Math.min(...parts.map((p) => p.value));
  return {
    strongest: parts.filter((p) => p.value === top),
    weakest: parts.filter((p) => p.value === low),
    even: top === low,
  };
}

/** The line a member reads under a take's overall. */
export function summaryLine(sum) {
  if (!sum) return "";
  if (sum.even) return "Every part scored the same.";
  const list = (parts) => parts.map((p) => `${p.label} ${p.value}`).join(", ");
  return `Strongest: ${list(sum.strongest)} · Weakest: ${list(sum.weakest)}`;
}
