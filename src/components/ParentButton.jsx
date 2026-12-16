import { ChevronLeft } from "lucide-react";
import { IN_SHELL } from "../standalone.js";
import { parentFor, recalledParent } from "../parents.js";
import { handOff } from "../handoff.js";

// "← SkillZ" at the top of SingZ: the way back to the group an app lives in. It opens the parent's own
// screen (the category), not Home, and it is free and leaves nothing behind: the app you were in is where
// you left it. It decides nothing but where to go (parents.js); an app with no parent shows nothing.
export default function ParentButton({ tab }) {
  if (IN_SHELL || tab === "toolz") return null;
  const parent = parentFor(tab, recalledParent(tab));
  if (!parent) return null;
  return (
    <button type="button" data-parent-button={parent} data-tour="parent-button"
            onClick={() => handOff("toolz", null, { category: parent })}
            title={`Back to ${parent}, the group this app is in`}
            className="mb-2 inline-flex items-center gap-1 rounded-full border border-mcz-cyan/40 px-3 py-1 text-[12px] font-semibold text-white hover:bg-mcz-cyan/15">
      <ChevronLeft size={14} aria-hidden="true" /> {parent}
    </button>
  );
}
