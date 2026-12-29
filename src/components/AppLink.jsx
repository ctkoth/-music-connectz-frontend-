import { nameInArt } from "../appIcons.js";
import { IconImg, tabMeta } from "../App.jsx";
import { goToSpot } from "../goto.js";

// A suggested app's button: the app's own icon and name, both read off the TABS registry so they match the menus.
export default function AppLink({ tab, tone = "bg-mcz-cyan/10 text-mcz-cyan hover:bg-mcz-cyan/20" }) {
  const meta = tabMeta(tab);
  return (
    <button type="button" aria-label={meta?.label || tab} className={`inline-flex items-center gap-2 rounded-xl p-1 font-semibold ${tone}`} onClick={() => goToSpot(tab)}>
      <IconImg icon={meta?.icon} alt="" className={`${nameInArt(tab) ? "h-16 w-16" : "h-10 w-10"} shrink-0 rounded-lg object-cover`} />
      {!nameInArt(tab) && <span className="pr-1.5">{meta?.label || tab} →</span>}
    </button>
  );
}
