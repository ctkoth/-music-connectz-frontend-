// SentenceZ share: the words around the server's answers (pure, runs under plain node). The server decides every number and refusal.
export const shareUrl = (origin, link) => (link?.path ? `${String(origin || "").replace(/\/$/, "")}${link.path}` : "");
export function countLine(st) {
  if (!st) return "";
  if (st.limit == null) return `${st.used} shared as links · as many as you like`;
  return `${st.used} of ${st.limit} notes shared as links${st.next ? ` · ${st.next}` : ""}`;
}
/** "Now 6.2 → about 8.0 with the fixes" from the coach's own numbers; "" when it did not estimate a gain (never invented). */
export function changeLine(res) {
  const now = Number(res?.score_exact), pot = Number(res?.potential);
  if (!Number.isFinite(now) || !Number.isFinite(pot) || pot <= now) return "";
  return `Now ${now.toFixed(1)}/10 → about ${pot.toFixed(1)}/10 if the fixes land. That is the coach's estimate, not a promise: the real change is measured when you rate the fixed words.`;
}
/** After a re-read: "+0.9 since your last read (6.2 → 7.1)", signed, one decimal; "" with no earlier read or no number. */
export function movedLine(before, now) {
  const a = Number(before), b = Number(now);
  if (before == null || now == null || !Number.isFinite(a) || !Number.isFinite(b)) return "";
  const d = Math.round((b - a) * 10) / 10;
  return `${d > 0 ? "+" : d < 0 ? "−" : "±"}${Math.abs(d).toFixed(1)} since your last read (${a.toFixed(1)} → ${b.toFixed(1)})`;
}
