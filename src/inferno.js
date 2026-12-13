// Pure helpers for InfernoZ's swipe. Who is shown, matching and every refusal are the server's (inferno.py).
export const THRESHOLD = 90;                     // px a card must travel sideways to count as an answer
export const decide = (dx, threshold = THRESHOLD) => (dx >= threshold ? "like" : dx <= -threshold ? "pass" : null);
export const tilt = (dx) => Math.max(-18, Math.min(18, dx / 12));
export const stamp = (dx) => Math.min(1, Math.abs(dx) / THRESHOLD);   // 0..1, how sure the drag already looks
export const intentLabels = (keys, all) => (keys || []).map((k) => (all || []).find((i) => i.key === k)).filter(Boolean);
export const likesLine = (left, max) => (left == null ? "" : left === 0 ? `You have used your ${max} likes for today. Passing is not limited.` : `${left} likes left today`);
