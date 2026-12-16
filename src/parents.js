// Back to the parent: every app that lives under a ToolZ category (SingZ under SkillZ, DawZ under StudioZ,
// VideoZ under ToolZ…) carries a button to it at the top, so a member who opened a coach never has to go
// Home and hunt for the group it came from. Pure, and read off the one menu list (toolzMenuData.js), so the
// button and the menu cannot disagree about what a parent holds.
//
// An app may sit under several parents (one app, several doors). The button names the one the member
// OPENED IT FROM when that is known (`rememberParent`), else the most specific one: ToolZ holds nearly
// everything, so it is only the answer when nothing narrower is.
import { TOOLZ_MENU, flattenApps } from "./toolzMenuData.js";

const BROAD = ["ToolZ", "GroupZ"];   // catch-all parents: used only when nothing narrower holds the app
const KEY = (tab) => `mcz_parent_${tab}`;

/** Every category that holds this tab, narrowest first. */
export function parentsOf(tab, menu = TOOLZ_MENU) {
  if (!tab) return [];
  const found = [];
  for (const [cat, data] of Object.entries(menu)) {
    const holds = flattenApps(data).some((a) => !a.category && (a.tab || a.key) === tab);
    if (holds) found.push(cat);
  }
  return [...found.filter((c) => !BROAD.includes(c)), ...found.filter((c) => BROAD.includes(c))];
}

/** The parent to offer for this tab, or null. `remembered` wins only if it really holds the app. */
export function parentFor(tab, remembered, menu = TOOLZ_MENU) {
  const all = parentsOf(tab, menu);
  if (!all.length) return null;
  return remembered && all.includes(remembered) ? remembered : all[0];
}

export function rememberParent(tab, category, storage = typeof sessionStorage !== "undefined" ? sessionStorage : null) {
  try { storage?.setItem(KEY(tab), category); } catch { /* the button still works, on its default */ }
}

export function recalledParent(tab, storage = typeof sessionStorage !== "undefined" ? sessionStorage : null) {
  try { return storage?.getItem(KEY(tab)) || null; } catch { return null; }
}

/** A category named for the app itself (BodieZ holds bodiez) is not the app's parent: its parent is Home. */
export function isSelfParent(tab, parent) {
  return !!tab && !!parent && String(parent).toLowerCase() === String(tab).toLowerCase();
}
