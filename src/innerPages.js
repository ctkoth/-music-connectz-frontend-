// The pages inside an app, each with an address under it: /lilith/today, /bodie/progress, /group/fans (Corey's blueprint).
// Nested, not flat, because two apps have a Today, an Inbox and a Logbook. A child that is an app keeps its own address
// (/freestyle, /arsenal). Only a page the app really has is listed; `at` is the anchor of one that is a part of its screen.
// `icon` is a picture that already spells the page's name; a page without one shows its emoji and its written name.
import { pathFor, slugFor } from "./tabPaths.js";

const pages = (...keys) => keys.map((key) => ({ key }));
const coach = (app, take) => [{ ...take, at: `${app}-take` },
  { key: "progress", label: "Progress 📈", icon: "progress.png", at: `${app}-progress` }, { key: "streakz", label: "StreakZ 🔥", icon: "streakz.png", at: "skillz-streak" },
  { key: "badgez", label: "BadgeZ 🏅", icon: "badgez.png", at: "skillz-badges" }];
export const INNER_PAGES = {
  messagez: [{ key: "inbox" }, { key: "outbox" }, { key: "unread" }],
  groupz: [
    { key: "friends", label: "FriendZ 🙂", icon: "groupz_friendz.png" }, { key: "fans", label: "FanZ 👋🏽", icon: "groupz_fanz.png" }, { key: "partners", label: "PartnerZ 👏🏽", icon: "partnerz.jpg" },
    { key: "blocked", label: "Blocked 🤚🏽", icon: "groupz_blocked.png" }, { key: "custom", label: "Custom ❓", icon: "groupz_custom.png" },
  ].map((p) => ({ ...p, at: `groupz-${p.key}` })),
  lilith: [...pages("inbox", "today", "upcoming", "anytime", "someday", "logbook", "trash"),
    { key: "rewardz", at: "lilith-rewards" }, { key: "automationz", at: "lilith-auto" }],
  bodiez: pages("today", "sessionz", "routinez", "scheduler", "bodymap", "coach", "goals", "recovery", "progress", "stepz", "ai"),
  singz: coach("singz", { key: "bosssongz", label: "Boss SongZ 👑", icon: "bosssongz.png" }),
  rapz: [{ key: "stylez", label: "StyleZ 🎭", icon: "stylez.png", at: "rapz-style" }, ...coach("rapz", { key: "bosstake", label: "Boss Take 👑", icon: "bosstake.png" })],
};

export const innerPath = (tab, key) => `${pathFor(tab)}/${slugFor(key)}`;

const parts = (pathname) => String(pathname || "").toLowerCase().split("/").filter(Boolean);
/** The app a nested address is inside, or null: /lilith/today -> lilith. */
export const innerTabAt = (pathname) => {
  const [first, second] = parts(pathname);
  return (second && Object.keys(INNER_PAGES).find((t) => slugFor(t) === first)) || null;
};
/** The page an address names inside `tab`: its key, "" on the app's own address, null for no such page or another app. */
export const innerAt = (tab, pathname) => {
  const [first, second, more] = parts(pathname);
  if (first !== slugFor(tab)) return null;
  if (!second) return "";
  return (!more && INNER_PAGES[tab]?.find((p) => slugFor(p.key) === second)?.key) || null;
};
