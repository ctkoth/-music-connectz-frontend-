// Tape measurements (bodiez_lifts.py): a part and a length, against the member's own last one. Private, never rated, never a
// body-fat figure — the server's note says so above the form. Inches for a member who uses pounds, centimetres otherwise.
import DateLink from "./DateLink.jsx";
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { fromCm, lenUnit, toCm } from "../liftMath.js";

export default function Measurements({ unit }) {
  const lu = lenUnit(unit);
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [kind, setKind] = useState("waist");
  const [val, setVal] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => api("/api/economy/bodiez/measurements/").then(setD).catch((e) => setErr(e.message || "Measurements didn't load."));
  useEffect(() => { load(); }, []);
  const add = async () => {
    const cm = toCm(val, lu);
    if (cm == null) { setErr(`Type the length in ${lu}.`); return; }
    setBusy(true); setErr("");
    try { await api("/api/economy/bodiez/measurements/", { method: "POST", body: { kind, cm } }); setVal(""); await load(); }
    catch (e) { setErr(e.message || "Couldn't save that."); } finally { setBusy(false); }
  };
  const del = async (id) => {
    try { await api(`/api/economy/bodiez/measurements/${id}/`, { method: "DELETE" }); await load(); } catch (e) { setErr(e.message || "Couldn't delete that."); }
  };
  if (!d) return err ? <p className="text-xs text-mcz-ember">{err}</p> : null;
  const shown = d.parts.filter((p) => p.latest);
  const fmt = (cm) => `${fromCm(cm, lu)} ${lu}`;
  return (
    <div className="re-card space-y-2 text-xs" data-tour="bodiez-measurements">
      <p className="font-semibold text-white">📏 Measurements</p>
      <p className="text-white/55">{d.note}</p>
      <div className="flex flex-wrap items-center gap-2">
        <select className="neon-input !w-auto !py-0.5" data-nomemo="true" value={kind} aria-label="Which part" onChange={(e) => setKind(e.target.value)}>
          {d.parts.map((p) => <option key={p.kind} value={p.kind}>{p.label}</option>)}
        </select>
        <input type="number" min={0} step={0.1} value={val} onChange={(e) => setVal(e.target.value)} className="neon-input !w-20 !py-0.5"
               aria-label={`Length in ${lu}`} onKeyDown={(e) => { if (e.key === "Enter") add(); }} /> {lu}
        <button type="button" className="re-btn !w-auto px-3" disabled={busy || val === ""} onClick={add}>Log it · free</button>
      </div>
      {err && <p className="text-mcz-ember">{err}</p>}
      {shown.length === 0 ? <p className="text-white/45">Nothing logged yet.</p> : (
        <ul className="space-y-1">
          {shown.map((p) => (
            <li key={p.kind} className="rounded bg-white/5 p-1.5">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-semibold text-white">{p.label}</span>
                <span className="text-lg font-extrabold text-white">{fmt(p.latest.cm)}</span>
                {p.change_cm != null && <span className="text-white/70">{p.change_cm > 0 ? "▲ +" : p.change_cm < 0 ? "▼ " : ""}{fromCm(p.change_cm, lu)} {lu} since the first ({p.history.length} logged)</span>}
                <DateLink day={p.latest.at}>{new Date(p.latest.at).toLocaleDateString()}</DateLink>
              </div>
              <details>
                <summary className="cursor-pointer text-white/50">History</summary>
                <ul className="mt-1">
                  {p.history.map((h) => (
                    <li key={h.id} className="flex items-center gap-2 text-white/70">
                      <DateLink day={h.at}>{new Date(h.at).toLocaleDateString()}</DateLink> · {fmt(h.cm)}
                      <button type="button" className="text-white/40 hover:text-mcz-ember" aria-label={`Delete the ${p.label} measurement from ${new Date(h.at).toLocaleDateString()}`} onClick={() => del(h.id)}>✕</button>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
