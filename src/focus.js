// Focus mode: what this app IS, for now, is an AI coach.
//
// Sixty-odd tabs told a newcomer this was a music coach, a fitness log, a
// dating search, a label, a distributor and a game — and most of them are
// two-sided rooms (collabs, venues, marketplaces) that are empty until there
// are people in them, so every one of them said "nobody's here". The coach
// is the one thing that works for one person on day one, so it leads, and
// everything else is one tap behind "More apps".
//
// HIDDEN, NEVER REMOVED. Every app still routes, still searches from the ⊞
// drawer, and a member's own pins and most-used apps still land in their dock
// whatever is on this list — focus decides what is OFFERED, never what a
// member is allowed to keep using.
//
// Reversible in one line: FOCUS_MODE = false restores the old menus exactly.
export const FOCUS_MODE = true;

// The coaches — the product. Ordered as the home screen shows them.
export const FOCUS_COACHES = ["singz", "rapz", "guitarz", "bassz", "keyz", "drumz", "violinz",
                               "flutez", "saxz", "clarinetz", "trumpetz", "producez", "songz", "dancez", "actz", "mimez"];

// The coach's own side, shown at the end of the coach grid: SkillZ is every coach with its skill
// tree, so it is a coach app and not one of thirteen categories behind "More apps". It is a ToolZ
// CATEGORY (there is no `skillz` tab), so the tile opens that category.
export const FOCUS_COACH_PARENTS = ["SkillZ"];

// PARENTS, led by the home screen: ToolZ (every coach, the practice tools, editors, release & earn)
// and IntelligenceZ (every AI app and what each costs before it is opened). These are the ToolZ
// CATEGORIES (ToolZMenu's TOOLZ_MENU keys), so one tap opens the whole group, not one app in it.
// They were two cards among thirteen behind "More apps"; a parent nobody can find is not one.
export const FOCUS_PARENTS = ["ToolZ", "IntelligenceZ", "SocialiZeZ", "CollabZ", "BattleZ", "VenueZ"];   // Corey's line-up
// The apps a parent opens onto that must still be offered up front in the ⊞ drawer.
const FOCUS_PARENT_APPS = ["intelligencez"];

// What a coached member needs around the coach: somewhere to post the take,
// a profile, messages, a friend to challenge, practice tools the coach's own
// notes link into, and the account screens that make it payable.
export const FOCUS_SUPPORT = [
  "postz", "filez", "profilez", "messagez",
  "metz", "tunerz", "chordz", "breathz", "bookz",
  "membershipz", "onboardz", "logz",
  // Not music, kept on purpose: Corey uses them.
  "bodiez", "lilith",
  "lookmaxz",                  // Corey: up front too; opens for anybody (an example reading, no account or ID)
  "imagez", "dawz", "gamez",   // Corey: up front on the home screen
  "sentencez",                 // Corey: his notes, up front
];

// Corey's home screen: always shown at the top, whatever else folds away. Categories open their screen;
// apps open the app. Order is his.
// SkillZ is the FEATURED tile (HOME_FEATURED), big, above the grid: it is where the coaches live, so SingZ, RapZ,
// GuitarZ and DrumZ are not repeated as tiles beside it (Corey: they belong in SkillZ). They are still one tap in, still
// routed, and an app a member opens often still lands in "Your apps".
export const HOME_FEATURED = "SkillZ";
// Dec 30, Corey's list: ToolZ, IntelligenceZ, SocialiZeZ (PostZ is in it) and CollabZ are the categories,
// ProfileZ the one app. Everything else, including DawZ, BattleZ, VenueZ, MerchZ, BodieZ, ImageZ, GameZ and
// LookZMaxZ, is one tap in "More apps".
export const HOME_PARENTS = ["ToolZ", "IntelligenceZ", "SocialiZeZ", "CollabZ"];
export const HOME_APPS = ["profilez"];

const FOCUS_SET = new Set(["toolz", ...FOCUS_COACHES, ...FOCUS_PARENT_APPS, ...FOCUS_SUPPORT]);

/** Is this tab offered up front? Everything is, with focus mode off. */
export function inFocus(key) {
  return !FOCUS_MODE || FOCUS_SET.has(key);
}
