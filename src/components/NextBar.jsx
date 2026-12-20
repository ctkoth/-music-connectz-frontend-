import { aboutFor } from "../appAbout.js";
import { nextTabs } from "../nextBar.js";

// A closing row under an app that has no doors of its own: where this app leads. Free to press; opens the app.
export default function NextBar({ tab, onOpen, labelOf }) {
  const list = nextTabs(tab, aboutFor(tab), (k) => !!labelOf(k));
  if (!list.length) return null;
  return (
    <nav className="mt-3 flex flex-wrap items-center gap-1.5 rounded-xl border border-mcz-cyan/20 bg-mcz-cyan/[0.04] px-3 py-2 text-[12px]" aria-label="What next" data-next-bar>
      <span className="font-semibold text-white/70">What next:</span>
      {list.map((k) => (
        <button key={k} type="button" onClick={() => onOpen(k)} className="rounded-full border border-mcz-cyan/40 px-2.5 py-0.5 font-semibold text-mcz-cyan hover:bg-mcz-cyan/10">
          {labelOf(k)} →
        </button>
      ))}
    </nav>
  );
}
