import { useNavigate } from "react-router-dom";
import { IN_SHELL } from "../standalone.js";
import { categoryOfTab } from "../categoryPaths.js";
import { CHILD_ROUTES } from "../childRoutes.js";
import { presetDirectzFormat } from "../directzPreset.js";
import { goToSpot, spotlight } from "../goto.js";
import { INNER_PAGES, innerPath } from "../innerPages.js";
import { openable } from "../openable.js";
import { rememberParent } from "../parents.js";
import { playHas } from "../playApp.js";
import { pathFor } from "../tabPaths.js";
import { TOOLZ_MENU, flattenApps } from "../toolzMenuData.js";

// What the blueprint puts under SingZ and RapZ that lives in another app.
const COACHED = ["singz", "rapz"];
const BESIDE_COACH = [
  { key: "questz", label: "QuestZ 🗺️", tab: "mimez", target: "questz-filter" },
];
const tabName = (tab) => `${tab[0].toUpperCase()}${tab.slice(1, -1)}Z`;

// The apps inside a main tab, in a row at its top: BattleZ shows Freestyle, 1v1 and Battle Cypher. Each is a link to that
// app's own address. A tab that holds nothing else draws nothing.
export default function InsideTab({ tab }) {
  const navigate = useNavigate();
  const group = categoryOfTab(tab);
  if (IN_SHELL) return null;
  // Parts of the app's own screen, then the apps inside it. An app that draws its own tabs (Lilith, BodieZ) lists none here.
  const parts = (INNER_PAGES[tab] || []).filter((p) => p.label).map((p) => ({ ...p, tab, route: innerPath(tab, p.key) }));
  const elsewhere = COACHED.includes(tab) ? BESIDE_COACH.filter((a) => playHas(a.tab)).map((a) => ({ ...a, route: `${pathFor(a.tab)}?for=${tab}` })) : [];
  const apps = flattenApps(TOOLZ_MENU[group]).filter((a) => !a.soon && a.key !== tab && playHas(a.tab || a.key))
    .map((a) => ({ ...a, tab: a.tab || a.key, route: CHILD_ROUTES.find((r) => r.path === `/${a.key}`)?.path }))
    .filter((a) => a.route || a.tab !== tab || a.target);
  const kids = [...parts, ...elsewhere, ...apps];
  if (!kids.length) return null;
  const open = (a) => {
    if (a.route) { navigate(a.route); if (a.target) spotlight(a.target); return; }
    if (a.preset) presetDirectzFormat(a.preset);   // ReelZ, EpisodeZ and MovieZ are DirectZ opened on their length
    if (group && a.tab !== tab) rememberParent(a.tab, group);
    goToSpot(a.tab, a.target);
  };
  return (
    <nav aria-label={`Inside ${group || tabName(tab)}`} data-tour="inside-tab" className="mb-3 flex gap-2 overflow-x-auto pb-1">
      {kids.map((a) => (
        <a key={a.key} title={a.desc} {...openable(a.route || pathFor(a.tab), () => open(a))}
           className="inline-flex min-h-[2.25rem] shrink-0 items-center rounded-full border border-white/20 px-3 text-[12px] font-semibold text-white hover:bg-white/10">
          {a.label}
        </a>
      ))}
    </nav>
  );
}
