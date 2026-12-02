// "Send to the coach", beside the DAW's "Bounce the mix": one press bounces the mix (or reuses a bounce that still matches the
// session), saves it to FileZ, and opens the chosen coach with the file already loaded. The coach reads a take by its upload id,
// which is why the save is part of the press — and why the storage it uses is said on the button, before it is pressed.
// The coach's own price (components/CoachCost.jsx, from GET /api/<app>/coach/) sits beside it too, and is charged only when Send
// is pressed in the coach; a mix the coach can't read isn't charged. It decides nothing: the coaches, prices and scores are the server's.
import { useEffect, useState } from "react";
import { Target } from "lucide-react";
import { api } from "../api.js";
import AiEnergy from "./AiEnergy.jsx";
import { Cost } from "./CoachCost.jsx";
import { MIX_COACH, coachOptions, storageLine } from "../sendToCoach.js";

let coachesCache = null;
function useCoaches() {
  const [list, setList] = useState(coachesCache);
  useEffect(() => {
    if (coachesCache) return;
    api("/api/economy/trialdoorz/", { auth: false })
      .then((d) => { coachesCache = Array.isArray(d?.doors) ? d.doors : []; setList(coachesCache); })
      .catch(() => setList([]));
  }, []);
  return list;
}

export default function SendToCoach({ onSend, disabled, reuse, savedAlready, mb }) {
  const coaches = coachOptions(useCoaches());
  const [app, setApp] = useState(MIX_COACH);
  const [price, setPrice] = useState(null);
  useEffect(() => {
    let on = true;
    setPrice(null);
    api(`/api/${app}/coach/`).then((d) => on && setPrice(d)).catch(() => {});
    return () => { on = false; };
  }, [app]);
  const engine = price?.think?.configured ? price?.think?.engine?.key || null : null;
  const chosen = coaches.find((c) => c.app_key === app) || coaches[0];
  return (
    <div className="flex flex-wrap items-center gap-2" data-tour="daw-send-coach">
      <button type="button" className="neon-btn-primary !w-auto px-4" disabled={disabled} onClick={() => onSend(app)}>
        <Target size={14} /> Send to the coach
      </button>
      <select className="neon-input !w-auto py-1 text-xs" aria-label="Which coach" value={app} onChange={(e) => setApp(e.target.value)}>
        {coaches.map((c) => <option key={c.app_key} value={c.app_key}>{c.app_key === MIX_COACH ? `${c.label} — rates the mix` : c.label}</option>)}
      </select>
      <span className="text-[11px] text-white/55">
        <span className={savedAlready ? "text-emerald-300" : "text-mcz-ember"}>{storageLine({ reuse, savedAlready, mb })}</span>
        {" · "}then in {chosen?.label || "the coach"}: <Cost price={price} />{price && <AiEnergy engine={engine} className="ml-1 text-[11px]" />}
        <span className="block text-white/50">
          {reuse ? "Uses the bounce you just made" : "Bounces the mix first"}{savedAlready ? "" : ", saves it to FileZ"} and opens {chosen?.label || "the coach"} with it loaded.
          You're charged only when you press Send there, and a mix the coach can't read isn't charged.
        </span>
      </span>
    </div>
  );
}
