// "Inside ProfileZ" — ProfileZ is a PARENT, and a parent that cannot show what it holds sends nobody into its children.
// The tiles are read off the one menu list (toolzMenuData.js `ProfileZ`), so this screen, the ToolZ menu and the back button
// at the top of each child cannot disagree about what ProfileZ holds. A new child appears here the day it joins that list.
import { IconImg } from "../IconImg.jsx";
import { goToTab } from "../goto.js";
import { profileChildren } from "../profileDoors.js";

export default function ProfileDoors() {
  const kids = profileChildren();
  if (!kids.length) return null;
  return (
    <section data-tour="profilez-doors" aria-label="Inside ProfileZ" className="space-y-2">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">Inside ProfileZ</p>
      <div className="flex flex-wrap gap-2">
        {kids.map((k) => (
          <button key={k.key} type="button" title={k.desc} onClick={() => goToTab(k.key)}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-2.5 py-1.5 text-left text-xs hover:border-mcz-cyan/60">
            <IconImg icon={`${k.key}.png`} alt="" className="h-6 w-6 rounded" />
            <span className="font-semibold">{k.label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
