// The foot of every routine card: "Add 2 exercises: Brolic +1.2 to 7.1/10 · Plan +2.5 to 10/10", the Coach's best option stated BEFORE
// anything is pressed (the cost/gain rule), with a button that saves exactly that list. The server picks and scores
// (bodiez/routines/<id>/add-lifts/); this only reads the best row. It is fetched when the card scrolls into view, not for every
// routine at once, and a failed fetch draws nothing (a hint that errors is worse than none). The full table of options is the
// "Add exercises with the Coach" control above.
import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { bestOption, bestLine } from "../addLifts.js";

export default function AddLiftsLine({ routineId, disabled = false, onApply }) {
  const ref = useRef(null);
  const [data, setData] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (disabled) return undefined;
    let live = true;
    const go = () => api(`/api/economy/bodiez/routines/${routineId}/add-lifts/`).then((d) => { if (live) setData(d); }).catch(() => {});
    if (typeof IntersectionObserver === "undefined" || !ref.current) { go(); return () => { live = false; }; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: "200px" });
    io.observe(ref.current);
    return () => { live = false; io.disconnect(); };
  }, [routineId, disabled]);

  if (disabled) return null;
  const best = bestOption(data);
  const apply = async () => {
    setSaving(true); setMsg("");
    try { setMsg((await onApply(best.exercises)) ? `Saved: ${best.label}.` : "Couldn't save that. Nothing was changed."); }
    catch (e) { setMsg(e?.message || "Couldn't save that. Nothing was changed."); }
    finally { setSaving(false); }
  };
  return (
    <div ref={ref} className="text-[11px]" data-testid="add-lifts-line">
      {best && best.improves && (
        <p className="flex flex-wrap items-center gap-2 text-white/70">
          <span className="font-semibold text-emerald-200">{bestLine(best)}</span>
          <button type="button" className="neon-btn-ghost !w-auto px-3 py-1 text-[11px]" disabled={saving} onClick={apply}>
            {saving ? "Saving…" : `Add ${best.adds}`} <span className="text-white/45">· free</span>
          </button>
        </p>
      )}
      {best && !best.improves && <p className="text-white/45">No exercise the Coach could add would raise this routine's score right now.</p>}
      {msg && <p className="text-amber-200">{msg}</p>}
    </div>
  );
}
