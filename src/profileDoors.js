// What ProfileZ holds, read off the one menu list so the screen, the ToolZ menu and the back button cannot disagree.
import { TOOLZ_MENU, flattenApps } from "./toolzMenuData.js";

/** The children of ProfileZ, in menu order, without ProfileZ itself. */
export function profileChildren(menu = TOOLZ_MENU) {
  const data = menu.ProfileZ;
  if (!data) return [];
  return flattenApps(data)
    .filter((a) => !a.category && (a.tab || a.key) !== "profilez")
    .map((a) => ({ key: a.tab || a.key, label: a.label, desc: a.desc }));
}
