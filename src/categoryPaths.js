// A ToolZ category's own address: /tool/<slug>, the same slug rule every tab uses (SkillZ -> /tool/skill). Nested, because
// eight categories share a name with an app that already owns the top-level address (/battle is BattleZ itself).
import { TOOLZ_MENU } from "./toolzMenuData.js";
import { pathFor, slugFor } from "./tabPaths.js";

export const categoryPath = (key) => `${pathFor("toolz")}/${slugFor(key.toLowerCase())}`;

/** The category an address names: its key, null for /tool itself, undefined for a name that is no category. */
export function categoryAt(pathname, menu = TOOLZ_MENU) {
  const [, tool, slug, ...rest] = String(pathname || "").replace(/\/+$/, "").toLowerCase().split("/");
  if (`/${tool}` !== pathFor("toolz") || !slug) return null;
  return rest.length ? undefined : Object.keys(menu).find((k) => slugFor(k.toLowerCase()) === slug);
}
