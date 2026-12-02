// "Add exercises with the Coach" on a routine card: the options (1, 2, 3, 4, 6 more lifts), each with the Brolic and Plan
// score it would give and the lifts it would add, ALL BEFORE anything is saved. The server picks and scores
// (GET bodiez/routines/<id>/add-lifts/); Add is the ordinary routine save with the list the option carries, so what is
// previewed is exactly what is saved. Free. A lift you have never logged counts as 1 in Brolic, so the screen says why a
// number falls and why a lift you already train can lift it.
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import { ratingTone } from "../rating.js";
import { applyLine, optionRows } from "../addLifts.js";

// `sessionId` previews a LOGGED session's lifts instead of a routine's (SessionZ); then `applyLabel(adds)` words what Add does
// (a session has no routine to edit, so Add keeps the workout and saves the longer list as a routine).
export default function AddLifts({ routineId, sessionId, disabled = false, onApply, applyLabel }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(0);
  const [done, setDone] = useState("");

  const [muscle, setMuscle] = useState("");
  const load = async (m = muscle, force = false) => {
    if ((data && !force) || busy) return;
    setBusy(true); setErr("");
    try {
      const base = sessionId != null ? `/api/economy/bodiez/sessions/${sessionId}/add-lifts/` : `/api/economy/bodiez/routines/${routineId}/add-lifts/`;
      setData(await api(m ? `${base}?muscle=${encodeURIComponent(m)}` : base));
    }
    catch (e) { setErr(e.message || "Couldn't work that out. Nothing was changed."); }
    finally { setBusy(false); }
  };
  const apply = async (row) => {
    setSaving(row.adds); setErr("");
    try {
      if (await onApply(row.exercises, row)) setDone(`Saved: ${applyLine(row)}.`);
      else setErr("Couldn't save that. Nothing was changed.");
    } catch (e) { setErr(e.message || "Couldn't save that. Nothing was changed."); }
    finally { setSaving(0); }
  };
  if (disabled) return null;

  const rows = optionRows(data);
  const now = data?.now;
  return (
    <details className="text-[11px] text-white/55" onToggle={(e) => { if (e.currentTarget.open) load(); }} data-testid="add-lifts">
      <summary className="cursor-pointer text-mcz-cyan/80">Add exercises with the Coach <span className="text-white/45">· free · see every score first, by how many new</span></summary>
      <div className="mt-1 space-y-1.5">
        {busy && <p className="inline-flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" /> Picking lifts…</p>}
        {err && <p className="text-amber-200">{err}</p>}
        {done && <p className="font-semibold text-emerald-200">{done}</p>}
        {data && (
          <>
            <p>
              Now: Brolic <b className={`font-semibold ${ratingTone(now.brolic)}`}>{now.brolic ?? "not rated yet"}{now.brolic != null && "/10"}</b>
              {now.title && <> {now.title.emoji} {now.title.name}</>} · Plan <b className="font-semibold text-white/80">{now.plan ?? "–"}{now.plan != null && "/10"}</b>
            </p>
            {data.muscles?.length > 1 && (
              <p className="flex flex-wrap items-center gap-1" data-testid="add-lifts-muscles">
                <span className="text-white/45">From:</span>
                {["", ...data.muscles].map((m) => (
                  <button key={m || "any"} type="button" disabled={busy}
                          className={`rounded-full border px-2 py-0.5 ${(data.muscle || "") === m ? "border-mcz-cyan/60 text-mcz-cyan" : "border-white/15 text-white/60"}`}
                          onClick={() => { setMuscle(m); setDone(""); load(m, true); }}>
                    {m ? (m[0].toUpperCase() + m.slice(1).replace(/_/g, " ")) : "All of this routine's muscles"}
                  </button>
                ))}
              </p>
            )}
            {rows.length === 0 && <p>No other lifts you can do for the muscles in this routine{data.muscle ? " — try another muscle above" : ""}.</p>}
            {rows.map((r) => (
              <div key={r.adds} className="rounded-lg border border-white/10 bg-white/[0.03] p-2">
                <p className="font-semibold text-white/85">{r.label}</p>
                <ul className="mt-0.5 space-y-0.5">
                  {r.lifts.map((l) => (
                    <li key={l.id}>{l.name} <span className={l.trained ? "text-emerald-200/80" : "text-white/45"}>— {l.why}</span></li>
                  ))}
                </ul>
                <p className="mt-1">
                  Brolic <b className={`font-semibold ${ratingTone(r.brolic)}`}>{r.brolic ?? "–"}/10</b>{" "}
                  <span className="text-white/45">{r.brolicChange}</span>
                  {r.title && <span className="ml-1 text-emerald-200">{r.title.emoji} {r.title.name}</span>}
                  {" · "}Plan <b className="font-semibold text-white/80">{r.plan ?? "–"}/10</b>{" "}
                  <span className="text-white/45">{r.planChange}</span>
                </p>
                {r.changes.length > 0 && (
                  <p className="text-[10px] text-white/45">The Planner also: {r.changes.slice(0, 3).join(" ")}{r.changes.length > 3 ? ` (+${r.changes.length - 3} more)` : ""}</p>
                )}
                <button className="neon-btn-ghost !w-auto mt-1 px-3 py-1 text-[11px]" disabled={!!saving} onClick={() => apply(r)}>
                  {saving === r.adds ? "Saving…" : (applyLabel ? applyLabel(r.adds) : `Add ${r.adds} to this routine`)} <span className="text-white/45">· free</span>
                </button>
              </div>
            ))}
            <p className="text-white/45">{data.caveat}</p>
          </>
        )}
      </div>
    </details>
  );
}
