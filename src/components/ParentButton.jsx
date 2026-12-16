import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { IN_SHELL } from "../standalone.js";
import { isSelfParent, parentFor, recalledParent } from "../parents.js";
import { handOff } from "../handoff.js";
import { historyReach, noteMove } from "../navReach.js";
import { IconImg } from "../IconImg.jsx";
import { CATEGORY_ICON_KEY } from "../toolzMenuData.js";
import { LOGO } from "../logo.js";

// Where you can go from the top of an app: back and forward through the places you have been, and the
// parent's own icon and name ("SkillZ" over SingZ), which is the way up to the group the app lives in.
// All three are free and leave nothing behind: the app you were in is where you left it. The parent opens
// the category's own screen, not Home. Back and forward are the browser's own history, so they agree with
// the browser's buttons and the phone's back gesture; a button with nowhere to go is dimmed, not hidden,
// so the row does not jump about as you move. An app with no parent shows only the two arrows.
//
// navReach.js says whether either has anywhere to go.
const STEP = "inline-flex h-9 w-9 items-center justify-center rounded-full border border-mcz-cyan/40 text-white hover:bg-mcz-cyan/15 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent";

export default function ParentButton({ tab }) {
  const navigate = useNavigate();
  useLocation(); // re-read the history position after every move
  const type = useNavigationType();
  if (IN_SHELL) return null;
  const ahead = noteMove(window.history.state?.idx, type);
  const { canBack, canForward } = historyReach(window.history.state, ahead);
  const parent = tab === "toolz" ? null : parentFor(tab, recalledParent(tab));
  // BodieZ is a category AND an app, so "up to BodieZ" from BodieZ goes nowhere: its parent is the homepage, drawn as the logo.
  const home = isSelfParent(tab, parent);
  const icon = parent && !home ? CATEGORY_ICON_KEY[parent] : null;
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2" data-tour="app-nav">
      <button type="button" data-nav="back" disabled={!canBack} onClick={() => navigate(-1)}
              title="Back to the screen you were on" aria-label="Back" className={STEP}>
        <ChevronLeft size={18} aria-hidden="true" />
      </button>
      <button type="button" data-nav="forward" disabled={!canForward} onClick={() => navigate(1)}
              title="Forward again" aria-label="Forward" className={STEP}>
        <ChevronRight size={18} aria-hidden="true" />
      </button>
      {home && (
        <button type="button" data-parent-button="home" data-tour="parent-button" onClick={() => navigate("/")}
                title="Up to the homepage, where every app is" aria-label="Up to the homepage"
                className="inline-flex items-center gap-2 rounded-full border border-mcz-cyan/40 py-1 pl-1 pr-3 text-[12px] font-semibold text-white hover:bg-mcz-cyan/15">
          <img src={LOGO} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
          Home
        </button>
      )}
      {parent && !home && (
        <button type="button" data-parent-button={parent} data-tour="parent-button"
                onClick={() => handOff("toolz", null, { category: parent })}
                title={`Up to ${parent}, the group this app is in`}
                aria-label={`Up to ${parent}`}
                className="inline-flex items-center gap-2 rounded-full border border-mcz-cyan/40 py-1 pl-1 pr-3 text-[12px] font-semibold text-white hover:bg-mcz-cyan/15">
          {icon
            ? <IconImg icon={icon} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
            : <span aria-hidden="true" className="pl-2">↑</span>}
          {parent}
        </button>
      )}
    </div>
  );
}
