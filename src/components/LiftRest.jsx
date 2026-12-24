// BodieZ: a rest time that stays with a lift. `useLiftRests` is one read shared by every card, the timer and the routine
// estimates; `LiftRest` is the control. The steps and the sentence are the server's; an older server serves none and nothing shows.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { ownRest, restBody, restSteps, restText } from "../liftRest.js";

let cache = null, inflight = null;
const listeners = new Set();
const tell = () => listeners.forEach((f) => f());

export function useLiftRests() {
  const [info, setInfo] = useState(cache);
  useEffect(() => {
    const sync = () => setInfo(cache);
    listeners.add(sync);
    if (cache) sync();
    else {
      inflight = inflight || api("/api/economy/bodiez/lift-rests/").then((r) => { cache = r; tell(); }).catch(() => {}).finally(() => { inflight = null; });
    }
    return () => { listeners.delete(sync); };
  }, []);
  return info;
}

/** Saves one lift's rest and tells every card. Throws with the server's sentence. */
export async function saveLiftRest(exerciseId, value) {
  const out = await api(`/api/economy/bodiez/exercises/${exerciseId}/rest/`, { method: "PUT", body: restBody(value) });
  const rests = { ...(cache?.rests || {}) };
  if (out.seconds) rests[String(exerciseId)] = out.seconds; else delete rests[String(exerciseId)];
  cache = { ...(cache || {}), rests };
  tell();
}

export default function LiftRest({ exerciseId, name = "" }) {
  const info = useLiftRests();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  if (!info?.steps) return null;
  const own = ownRest(info.rests, exerciseId);
  const change = async (e) => {
    setBusy(true); setErr("");
    try { await saveLiftRest(exerciseId, e.target.value); } catch (x) { setErr(x.message || "That didn't save."); } finally { setBusy(false); }
  };
  return (
    <div className="text-[11px]" data-tour="bodiez-lift-rest">
      <label className="inline-flex flex-wrap items-center gap-1.5 text-white/60" title={info.note}>
        ⏱ Rest after this lift
        <select className="neon-input !w-auto !py-1 text-[11px]" data-nomemo="true" disabled={busy} value={own || ""} onChange={change}
                aria-label={`Rest after ${name || "this lift"}`}>
          <option value="">The workout's rest</option>
          {restSteps(info.steps, own).map((s) => <option key={s} value={s}>{restText(s)}, always</option>)}
        </select>
      </label>
      {err && <p role="alert" className="text-mcz-ember">{err}</p>}
    </div>
  );
}
