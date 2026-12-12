// Pure helpers for BoardZ. The boards, their wording and every rule are the server's (apps/economy/boardz.py).
export const groupBoards = (boards) => {
  const out = { community: [], services: [] };
  for (const b of boards || []) (out[b.group === "services" ? "services" : "community"]).push(b);
  return out;
};
export const threadCount = (n) => (n === 1 ? "1 thread" : `${n || 0} threads`);
export const replyCount = (n) => (n === 1 ? "1 reply" : `${n || 0} replies`);
export const newThreadBody = (title, body) => ({ title: String(title || "").trim(), body: String(body || "").trim() });
export const canPost = (title, body, titleMax = 120) => {
  const t = String(title || "").trim();
  return t.length >= 3 && t.length <= titleMax && String(body || "").trim().length > 0;
};
