import { useEffect, useState } from "react";
import { api } from "../api.js";
import { appsFor } from "../beginnerApps.js";
import { aspectApps } from "../aspectApps.js";
import { personalityApps } from "../personalityApps.js";
import { goToSpot } from "../goto.js";

// "Apps for you" on the home screen: the apps that fit the personas the member DECLARED, each with the reason and a button that lands
// on the app. A suggestion only: nothing opens or costs anything until tapped, and no persona just gets the starter four.
export default function AppsForYou() {
  const [names, setNames] = useState(null);
  const [pers, setPers] = useState("");
  const [prof, setProf] = useState({});
  useEffect(() => {
    let live = true;
    api("/api/economy/profile/")
      .then((d) => { if (live) setProf((d && (d.profile || d)) || {});
        if (live) setPers(String((d && (d.personality || d.profile?.personality)) || ""));
        if (live) setNames(((d && (d.personas || d.profile?.personas)) || []).map((p) => (typeof p === "string" ? p : p?.name))); })
      .catch(() => { if (live) setNames([]); });
    return () => { live = false; };
  }, []);
  if (names === null) return null;
  const list = appsFor(names, 6);
  const more = aspectApps(prof).filter((a) => !list.some((x) => x.tab === a.tab));
  const fit = personalityApps(pers).filter((a) => !list.some((x) => x.tab === a.tab));
  return (
    <section className="re-card space-y-1.5" data-tour="home-apps-for-you">
      <p className="text-sm font-bold text-white">Apps for you</p>
      <p className="text-[11px] text-white/55">
        {names.length ? "Picked from the PersonaZ you chose." : "Add a PersonaZ in ProfileZ and this list becomes yours."} Free to open; prices sit beside their buttons.
      </p>
      <ul className="space-y-1">
        {list.map((a) => (
          <li key={a.tab} className="flex flex-wrap items-center gap-2 text-[12px]">
            <button type="button" className="rounded-md bg-mcz-cyan/10 px-2 py-1 font-semibold text-mcz-cyan hover:bg-mcz-cyan/20" onClick={() => goToSpot(a.tab)}>{a.tab} →</button>
            <span className="text-white/70">{a.why}</span>
          </li>
        ))}
      </ul>
      {fit.length > 0 && (
        <div className="space-y-1 border-t border-white/10 pt-1.5" data-apps-by-personality>
          <p className="text-[11px] text-white/55">From the PersonalitieZ you chose. Ways in, not verdicts — neither side of a letter is better.</p>
          {fit.map((a) => (
            <div key={a.tab} className="flex flex-wrap items-center gap-2 text-[12px]">
              <button type="button" className="rounded-md bg-fuchsia-400/10 px-2 py-1 font-semibold text-fuchsia-200 hover:bg-fuchsia-400/20" onClick={() => goToSpot(a.tab)}>{a.tab} →</button>
              <span className="text-white/70">{a.why}</span>
            </div>
          ))}
        </div>
      )}
      {more.length > 0 && (
        <div className="space-y-1 border-t border-white/10 pt-1.5" data-apps-by-aspect>
          <p className="text-[11px] text-white/55">From other things you told us. Only what you chose to add — never religion, politics, health or anything private.</p>
          {more.map((a) => (
            <div key={a.tab} className="flex flex-wrap items-center gap-2 text-[12px]">
              <button type="button" className="rounded-md bg-emerald-400/10 px-2 py-1 font-semibold text-emerald-200 hover:bg-emerald-400/20" onClick={() => goToSpot(a.tab)}>{a.tab} →</button>
              <span className="text-white/70">{a.why}</span>
            </div>
          ))}
        </div>
      )}
      {!pers.replace(/-/g, "") && <button type="button" className="text-[12px] font-semibold text-fuchsia-200" onClick={() => goToSpot("profilez", "personalitiez")}>Set your PersonalitieZ for more →</button>}
      {!names.length && <button type="button" className="text-[12px] font-semibold text-mcz-cyan" onClick={() => goToSpot("profilez", "personas")}>Choose your PersonaZ →</button>}
    </section>
  );
}
