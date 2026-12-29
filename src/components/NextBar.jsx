import { aboutFor } from "../appAbout.js";
import AppIcon from "./AppIcon.jsx";
import { nameInArt } from "../appIcons.js";
import { nextTabs } from "../nextBar.js";

// A closing row under an app that has no doors of its own: where this app leads. Free to press; opens the app.
export default function NextBar({ tab, onOpen, labelOf }) {
  const list = nextTabs(tab, aboutFor(tab), (k) => !!labelOf(k));
  if (!list.length) return null;
  return (
    <nav className="mt-3 flex flex-wrap items-center gap-1.5 rounded-xl border border-mcz-cyan/20 bg-mcz-cyan/[0.04] px-3 py-2 text-[12px]" aria-label="What next" data-next-bar>
      <span className="font-semibold text-white/70">What next:</span>
      {list.map((k) => (
        <button key={k} type="button" onClick={() => onOpen(k)} aria-label={labelOf(k)} className="inline-flex items-center gap-1.5 rounded-2xl border border-mcz-cyan/40 p-1 font-semibold text-mcz-cyan hover:bg-mcz-cyan/10">
          <AppIcon app={k} className={nameInArt(k) ? "h-16 w-16" : "h-10 w-10"} />{!nameInArt(k) && <span className="pr-1.5">{labelOf(k)} →</span>}
        </button>
      ))}
    </nav>
  );
}
