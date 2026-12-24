import { IconImg, tabMeta } from "../App.jsx";
import { goToSpot } from "../goto.js";

// A suggested app's button: the app's own icon and name, both read off the TABS registry so they match the menus.
export default function AppLink({ tab, tone = "bg-mcz-cyan/10 text-mcz-cyan hover:bg-mcz-cyan/20" }) {
  const meta = tabMeta(tab);
  return (
    <button type="button" className={`inline-flex items-center gap-2 rounded-md px-2 py-1 font-semibold ${tone}`} onClick={() => goToSpot(tab)}>
      <IconImg icon={meta?.icon} alt="" className="h-8 w-8 shrink-0 rounded-lg object-cover" />
      {meta?.label || tab} →
    </button>
  );
}
