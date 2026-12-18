// How the PickConnectZ dock's spots are shared. The dock holds the TIER'S number of apps (Free 3, Premium 6, StatZ 12,
// the server's `dock_apps`), in three kinds: the member's own PINS, their MOST USED apps (opened most, kept on this
// device) and their LAST USED app (opened most recently, other than the one on screen). By default two spots are
// most-used and one is last-used; Premium and above choose both numbers.
//
// Defaults make way for a pin: left alone, the automatic spots never take the dock's last spot, so a member always
// has somewhere of their own (Free's three: one pin, one most-used, one last-used). A Premium member who chooses
// their own numbers may spend every spot on automatic ones, because that is their choice.
//
// Nobody loses an app when a number moves: a member holding more pins than their plan has pin spots keeps every one
// (and can unpin), and only a NEW pin is refused. The automatic spots fill only what the pins leave, so the dock never
// shows more than the tier's number unless the member's own pins already do.
export const DEFAULT_MOST_USED = 2;
export const DEFAULT_LAST_USED = 1;
const UNLIMITED_MAX = 12;

const whole = (n) => (Number.isFinite(n) ? Math.max(0, Math.floor(n)) : null);

/**
 * total        the tier's number of dock apps (Infinity for the owner's tier)
 * pinned       how many apps the member has pinned now
 * canCustomize Premium and above may change the two automatic numbers; Free keeps the defaults
 * stored       what the member chose before: { most, last } (either may be missing)
 */
export function dockSlots({ total, pinned = 0, canCustomize = false, stored = null }) {
  const unlimited = !Number.isFinite(total);
  const mine = canCustomize && stored && typeof stored === "object" ? stored : {};
  const chose = { most: whole(mine.most), last: whole(mine.last) };
  let most = chose.most ?? DEFAULT_MOST_USED;
  let last = chose.last ?? DEFAULT_LAST_USED;
  if (!unlimited) {
    most = Math.min(most, total);
    last = Math.min(last, total - most);
    // Defaults leave one spot for a pin; a number the member chose is theirs to spend.
    if (chose.most === null || chose.last === null) {
      const room = Math.max(0, total - 1);
      if (most + last > room) {
        if (chose.most === null) most = Math.max(0, room - last);   // the defaulted number gives way, never the chosen one
        else last = Math.max(0, room - most);
      }
    }
  }
  const pinSpots = unlimited ? Infinity : total - most - last;
  const free = unlimited ? Infinity : Math.max(0, total - pinned);
  const mostShown = Math.min(most, free);
  const lastShown = Math.min(last, free - mostShown);
  // The largest each number may be right now: it cannot squeeze out pins the member holds or the other number.
  const mostMax = unlimited ? UNLIMITED_MAX : Math.max(0, total - pinned - last);
  const lastMax = unlimited ? UNLIMITED_MAX : Math.max(0, total - pinned - most);
  return { most, last, pinSpots, mostShown, lastShown, mostMax, lastMax, canAddPin: pinned < pinSpots };
}

export const clampAuto = (n, max) => Math.min(Math.max(0, Math.floor(n) || 0), max);
