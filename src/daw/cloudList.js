// The pure half of cloud.js (no network, no storage), so it runs under plain node.

/** Source ids in the session that have no upload yet. */
export const sourcesToSend = (session, audio = {}) => Object.keys(session?.sources || {}).filter((id) => !audio[id]);

export const mb = (bytes) => Math.round((bytes / (1024 * 1024)) * 10) / 10;

/**
 * The picker's rows: this device's sessions, plus those on the account that are not here yet or are newer there.
 * Each row says where it stands (`remote`: "only" on the account / "newer" there, `cloud`: kept on the account).
 */
export function mergeLists(local, remote) {
  const byId = new Map(local.map((r) => [r.id, { ...r }]));
  for (const r of remote || []) {
    const mine = byId.get(r.id);
    if (!mine) byId.set(r.id, { ...r, remote: "only", cloud: true });
    else {
      mine.cloud = true; mine.there = true;
      if ((r.opened || 0) > (mine.opened || 0)) mine.opened = r.opened;
      if ((r.opened || 0) >= (mine.opened || 0)) mine.opened_on = r.opened_on;
      if (r.updated > mine.updated) { mine.remote = "newer"; mine.updated = r.updated; }
    }
  }
  return [...byId.values()].sort((a, b) => lastUsed(b) - lastUsed(a));
}

/**
 * Sessions with sound in them that only this device has, last used first: what is sent to the account by itself.
 *
 * Only the OPEN session used to go up, so one made before that existed, or not opened since, never left its device and no other
 * device could say it was missing. Left alone: one the member took off the account, and everything when none of the sessions this
 * device calls "on the account" are on THIS account — that is somebody else signed in on a shared device.
 */
export function leftBehind(rows, skip = "") {
  const kept = rows.filter((r) => r.cloud && r.remote !== "only");
  if (kept.length && !kept.some((r) => r.there)) return [];
  return rows.filter((r) => !r.cloud && !r.shared && !r.optedOut && r.sounds > 0 && r.id !== skip).map((r) => r.id);
}

/** When a session was last opened or edited, on any device. */
export const lastUsed = (r) => Math.max(r.opened || 0, r.updated || 0);

const WHERE = { phone: " on your phone", tablet: " on your tablet", desktop: " on your computer" };
/** "opened 2 hours ago on your phone". The device is named only when the opening is the latest thing that happened to it. */
export function usedLine(r, now = Date.now()) {
  const at = lastUsed(r);
  if (!at) return "";
  const opened = (r.opened || 0) >= (r.updated || 0), min = Math.max(0, Math.round((now - at) / 60000));
  const n = (v, unit) => `${v} ${unit}${v === 1 ? "" : "s"} ago`;
  const ago = min < 1 ? "just now" : min < 60 ? n(min, "minute") : min < 60 * 24 ? n(Math.round(min / 60), "hour") : min < 60 * 24 * 14 ? n(Math.round(min / 1440), "day")
    : `on ${new Date(at).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}`;
  return `${opened ? "opened" : "changed"} ${ago}${opened ? WHERE[r.opened_on] || "" : ""}`;
}

/** The words beside a picker row, so a session from another device is never a surprise. */
export const originNote = (r) => (r.remote === "only" ? " · from your account" : r.remote === "newer" ? " · newer on your account" : r.cloud ? " · on your account" : "");
