// "What would raise Brolic if I train it more?" — the routine's Brolic rating after N more sessions of it. A lift never logged counts as 1, so a new lift cannot raise
// it (a lift you have not logged counts as 1), so this answers the real question instead: how many more times.
// The server does the arithmetic with the rating's own formula (GET bodiez/routines/<id>/thorough/); this renders it,
// one row per option, and decides nothing. Free, read-only, fetched only when opened.
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import { ratingTone } from "../rating.js";
import { changeText, forecastRows, topNote } from "../thoroughForecast.js";

export default function ThoroughForecast({ routineId, disabled = false }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (data || busy) return;
    setBusy(true); setErr("");
    try { setData(await api(`/api/economy/bodiez/routines/${routineId}/thorough/`)); }
    catch (e) { setErr(e.message || "Couldn't work that out. Nothing was changed."); }
    finally { setBusy(false); }
  };
  if (disabled) return null;

  const rows = forecastRows(data);
  return (
    <details className="text-[11px] text-white/55" onToggle={(e) => { if (e.currentTarget.open) load(); }}
             data-testid="thorough-forecast">
      <summary className="cursor-pointer text-mcz-cyan/80">What would raise Brolic if I train it more? <span className="text-white/45">· free</span></summary>
      <div className="mt-1 space-y-1.5">
        {busy && <p className="inline-flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" /> Working it out…</p>}
        {err && <p className="text-amber-200">{err}</p>}
        {data && (
          <>
            <p>
              A lift you haven't logged counts as 1, so training the routine more is what raises it. Now:{" "}
              <b className={`font-semibold ${ratingTone(data.now)}`}>{data.now ?? "not rated yet"}{data.now != null && "/10"}</b>
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[17rem] text-left">
                <thead className="text-white/45">
                  <tr><th className="py-0.5 pr-2 font-normal">Do it</th><th className="pr-2 font-normal">Same weights</th><th className="font-normal">Going up</th></tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.sessions} className={`border-t border-white/10 ${r.top ? "bg-emerald-400/10" : ""}`}>
                      <td className="py-1 pr-2 text-white/80">{r.label}<span className="block text-[10px] text-white/45">{r.pace}</span></td>
                      <td className="pr-2"><b className={`font-semibold ${ratingTone(r.held)}`}>{r.held}/10</b> <span className="text-white/45">{changeText(r.heldChange)}</span></td>
                      <td><b className={`font-semibold ${ratingTone(r.up)}`}>{r.up}/10</b> <span className="text-white/45">{changeText(r.upChange)}</span>{r.top && " 🏆"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="font-semibold text-emerald-200">{topNote(data)}</p>
            <p className="text-white/45">{data.caveat}</p>
          </>
        )}
      </div>
    </details>
  );
}
