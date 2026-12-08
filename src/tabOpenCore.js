// The pure half of tabOpen.js (no api import, so plain node can test it).
export const REPORT_EVERY_MS = 30 * 60 * 1000;   // the same tab in the same 30 minutes is one open, not ten

/** Should this tab be reported now, given when it was last reported on this device? */
export function shouldReport(lastAt, now, every = REPORT_EVERY_MS) {
  return !lastAt || now - lastAt >= every;
}

/** Slugs only: lowercase letters, digits, - and _, at most 24. Anything else is not reported. */
export function cleanSlug(key) {
  const k = String(key || "").toLowerCase();
  return /^[a-z0-9_-]{1,24}$/.test(k) ? k : "";
}
