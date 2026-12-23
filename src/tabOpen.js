// Anonymous counts of which tabs members open, so the owner can see what is used and what is not.
// What is sent is ONE slug ("singz") and nothing else: no id, no username, no device. The server adds one to a
// per-day, per-tab counter. It cannot say who opened anything, which is the point (CLAUDE.md: a count, never a person).
import { api } from "./api.js";
import { memberStep } from "./memberStep.js";

import { REPORT_EVERY_MS, cleanSlug, shouldReport } from "./tabOpenCore.js";

export { REPORT_EVERY_MS, cleanSlug, shouldReport };
const KEY = "mcz_tabopen_sent";
let now_on = "";
/** The tab last opened in this window, for saying which app a download came from. */
export const currentTab = () => now_on;

export function reportTabOpen(key, now = Date.now()) {
  const slug = cleanSlug(key);
  if (!slug) return false;
  now_on = slug;
  try {
    const sent = JSON.parse(sessionStorage.getItem(KEY) || "{}");
    if (!shouldReport(sent[slug], now)) return false;
    sessionStorage.setItem(KEY, JSON.stringify({ ...sent, [slug]: now }));
  } catch { /* storage blocked: report anyway, the server's counter does not care */ }
  // Fire and forget, outside any guard the feature depends on: a failed count must never touch a page.
  api("/api/economy/tabopen/", { method: "POST", body: { app: slug } }).catch(() => {});
  memberStep("tab", slug);   // the owner-only path: the same open, with who
  return true;
}
