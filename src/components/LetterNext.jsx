import { Link } from "react-router-dom";
import AppIcon from "./AppIcon.jsx";
import JoinLink from "./JoinLink.jsx";
import { nextForLastLetter } from "../personalityApps.js";
import { pathFor } from "../tabPaths.js";
import { playHas } from "../playApp.js";

// The one app a declared last letter points to: Lilith for J, a freestyle for P (personalityApps.js). Nothing when it isn't said.
// A visitor has no account to open an app with, so the same card offers one: their letters are kept, and the pick waits on Home.
export default function LetterNext({ code, member = true, className = "" }) {
  const go = nextForLastLetter(code);
  if (!go || !playHas(go.tab)) return null;
  const inside = <><AppIcon app={go.tab} className="h-16 w-16" /><span className="text-sm font-semibold text-white">{go.why}{member ? " →" : ". Join free"}</span></>;
  const look = `mx-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-mcz-cyan/40 bg-mcz-cyan/10 p-2 text-left text-sm font-semibold text-white transition active:scale-95 hover:bg-mcz-cyan/20 ${className}`;
  return (
    <div data-personality-next={go.tab}>
      {member ? <Link to={pathFor(go.tab)} aria-label={`Open ${go.tab}: ${go.why}`} className={look}>{inside}</Link>
        : <JoinLink className={look}>{inside}</JoinLink>}
    </div>
  );
}
