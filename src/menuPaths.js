// Addresses with the parent first, then the child: /battle/cypher, /skill/sing. Read off the one menu list.
import { TOOLZ_MENU, flattenApps } from "./toolzMenuData.js";
import { parentsOf } from "./parents.js";

const slug = (k) => (k.endsWith("z") && k.length > 2 ? k.slice(0, -1) : k);
export const categorySlug = (cat) => slug(cat.toLowerCase());
const apps = (cat) => flattenApps(TOOLZ_MENU[cat]).filter((a) => !a.category);
const cats = Object.keys(TOOLZ_MENU);

// A tab's address. No parent, or the tab IS its parent (BattleZ under BattleZ): one segment.
export function nestedPath(tab) {
  const parent = parentsOf(tab)[0];
  if (!parent || categorySlug(parent) === slug(tab)) return `/${slug(tab)}`;
  return `/${categorySlug(parent)}/${slug(tab)}`;
}

// The parent's own screen. Where the bare name already belongs to an app (/battle is BattleZ), it is /battle/apps.
export function categoryPath(cat, tabSlugs) {
  const s = categorySlug(cat);
  return tabSlugs.includes(s) ? `/${s}/apps` : `/${s}`;
}

/** Every nested address: { path, category } for a parent screen, { path, tab, kind } for a child. */
export function menuRoutes(tabKeys) {
  const tabSlugs = tabKeys.map(slug);
  const out = new Map();
  for (const cat of cats) {
    const path = categoryPath(cat, tabSlugs);
    out.set(path, { path, category: cat });
  }
  for (const cat of cats) {
    for (const a of apps(cat)) {
      const tab = a.tab || a.key;
      if (!tabKeys.includes(tab) || slug(a.key) === categorySlug(cat)) continue;
      const path = `/${categorySlug(cat)}/${slug(a.key)}`;
      if (!out.has(path)) out.set(path, { path, tab, kind: a.battleKind, preset: a.preset });
    }
  }
  return [...out.values()];
}
