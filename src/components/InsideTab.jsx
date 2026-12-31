import { useNavigate } from "react-router-dom";
import { IN_SHELL } from "../standalone.js";
import { categoryOfTab } from "../categoryPaths.js";
import { CHILD_ROUTES } from "../childRoutes.js";
import { presetDirectzFormat } from "../directzPreset.js";
import { goToSpot, spotlight } from "../goto.js";
import { INNER_PAGES, innerPath } from "../innerPages.js";
import { openable } from "../openable.js";
import { rememberParent } from "../parents.js";
import { inPlay, playHas } from "../playApp.js";
import { pathFor } from "../tabPaths.js";
import { nameInArt, splitMark } from "../appIcons.js";
import AppIcon from "./AppIcon.jsx";
import { IconImg } from "../IconImg.jsx";
import { TOOLZ_MENU, flattenApps } from "../toolzMenuData.js";

// What the blueprint puts under SingZ and RapZ that lives in another app.
const COACHED = ["singz", "rapz"];
const BESIDE_COACH = [
  { key: "questz", label: "QuestZ 🗺️", icon: "questz.png", tab: "mimez", target: "questz-filter" },
];
const tabName = (tab) => `${tab[0].toUpperCase()}${tab.slice(1, -1)}Z`;

// A page's own picture, its emoji when it has none or the picture will not load.
function PageIcon({ icon, mark }) {
  const emoji = <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/5 text-2xl">{mark}</span>;
  return icon ? <IconImg icon={icon} link={false} className="h-[4.5rem] w-[4.5rem] shrink-0 rounded-xl object-cover" fallback={emoji} /> : emoji;
}

// The apps inside a main tab, in a row at its top: BattleZ shows Freestyle, 1v1 and Battle Cypher. Each is a link to that
// app's own address and wears that app's art; a page of this same screen wears its own picture, or its emoji until it has one. A tab that holds nothing else draws nothing.
export default function InsideTab({ tab }) {
  const navigate = useNavigate();
  const group = categoryOfTab(tab);
  if (IN_SHELL) return null;
  // Parts of the app's own screen, then the apps inside it. An app that draws its own tabs (Lilith, BodieZ) lists none here.
  const parts = (INNER_PAGES[tab] || []).filter((p) => p.label).map((p) => ({ ...p, tab, route: innerPath(tab, p.key) }));
  const elsewhere = COACHED.includes(tab) ? BESIDE_COACH.filter(() => !inPlay()).map((a) => ({ ...a, route: `${pathFor(a.tab)}?for=${tab}` })) : [];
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
      {kids.map((a) => {
        const { text, mark } = splitMark(a.label);
        const art = apps.includes(a) ? nameInArt(a.key) : !!a.icon;   // the picture is the title
        return (
          <a key={a.key} title={art ? (a.desc ? `${text}: ${a.desc}` : text) : a.desc} aria-label={text} {...openable(a.route || pathFor(a.tab), () => open(a))}
             className="flex min-h-[5.25rem] w-[5.25rem] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-white/15 bg-white/[0.03] p-1 text-center text-[11px] font-semibold leading-tight text-white transition hover:border-mcz-cyan/60 hover:bg-mcz-cyan/10 active:scale-95">
            {!apps.includes(a)
              ? <PageIcon icon={a.icon} mark={mark || "✨"} />
              : <AppIcon app={a.key} className={art ? "h-[4.5rem] w-[4.5rem]" : "h-11 w-11"} />}
            {!art && <span className="max-w-full [overflow-wrap:anywhere]">{text}</span>}
          </a>
        );
      })}
    </nav>
  );
}
