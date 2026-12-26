// Sit the vocals (StatZ, or the daily sample): one press balances every track around the lead vocal and clears the words (sitVocals.js). It
// acts for the member, so it is StatZ's; it runs on this device and costs nothing. It is done at once, said move by move, and one Undo
// takes all of it back. Pressing it again measures the tracks without its own effects, so it never stacks.
import { useState } from "react";
import { StatzSample, useStatzTrial } from "../components/StatzSample.jsx";
import { ROLES, guessRole } from "../mastering/multitrack.js";
import { reads } from "./automation.js";
import { MINE, sitVocals, withoutMine } from "./sitVocals.js";

export default function SitVocals({ tracks, measure, apply, undo, onRole, busy }) {
  const { s: statz } = useStatzTrial();
  const allowed = !!(statz?.is_statz || statz?.active);
  const [at, setAt] = useState("");
  const [res, setRes] = useState(null);
  const [err, setErr] = useState("");
  const [all, setAll] = useState(false);
  const roleOf = (t) => t.role || guessRole(t.name);
  const lead = tracks.find((t) => roleOf(t) === "lead");
  const run = async () => {
    setErr(""); setRes(null);
    try {
      const rows = [];
      for (const [i, t] of tracks.entries()) {
        setAt(`Listening to ${t.name} (${i + 1} of ${tracks.length})…`);
        const own = withoutMine(t), { channels, rate } = await measure(own);
        rows.push({ id: t.id, name: t.name, role: roleOf(t), pan: t.pan || 0, follows: reads(t, "volume"), squeezed: own.inserts.some((x) => x.type === "comp" || x.type === "glue"), channels, rate });
      }
      setAt("Balancing…"); await new Promise((ok) => setTimeout(ok, 30));
      const r = sitVocals(rows);
      if (!r) { setErr("The lead vocal is silent, so there is nothing to sit the others against."); return; }
      apply(r.moves); setRes(r);
    } catch (e) { setErr(e.message || "Couldn't measure the tracks."); } finally { setAt(""); }
  };
  return (
    <div className="space-y-2 rounded-xl border border-mcz-gold/40 bg-mcz-gold/[0.06] p-3 text-xs" data-tour="daw-sit">
      <p className="font-semibold text-white">🎤 Sit the vocals — every track, one press</p>
      <p className="text-white/70">Sets every fader around your lead vocal, evens out a jumpy take, clears what covers the words, and leaves room for mastering.</p>
      {!allowed ? (
        <>
          <p className="text-white/60">StatZ's, or try it in the free sample. Faders, EQ and panning by hand stay free.</p>
          <StatzSample what="Sit the vocals" />
        </>
      ) : lead ? (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="neon-btn-primary !w-auto px-4 !py-2" disabled={busy || !!at} onClick={run}>{at ? "Working…" : tracks.some((t) => (t.inserts || []).some((x) => String(x.id).startsWith(MINE))) ? "Sit them again" : "Sit the vocals"}</button>
          <span className="text-white/60">Lead: <b className="text-white" data-ugc="true">{tracks.filter((t) => roleOf(t) === "lead").map((t) => t.name).join(", ")}</b> · on this device · <span className="text-emerald-300">no credits</span> · one Undo takes it back.</span>
        </div>
      ) : (
        <label className="flex flex-wrap items-center gap-2 text-white/80">Which track is the lead vocal?
          <select className="neon-input min-w-0 !w-auto !py-1" data-nomemo="true" value="" onChange={(e) => onRole(e.target.value, "lead")}>
            <option value="">Pick it…</option>{tracks.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
      )}
      {at && <p role="status" className="text-white/70">{at}</p>}
      {err && <p role="alert" className="text-mcz-ember">{err}</p>}
      {res && (
        <div className="space-y-1.5" role="status">
          <p className="text-emerald-300">Done. Press Play and listen.{res.clear ? ` Where words are heard, the voice ${res.clear.now >= 0 ? "sits" : "is"} ${Math.abs(res.clear.now)} dB ${res.clear.now >= 0 ? "over" : "under"} everything else while it sings${res.clear.now > res.clear.was ? `, ${Math.round((res.clear.now - res.clear.was) * 10) / 10} dB clearer than faders alone` : ""}.` : ""}</p>
          <p><button type="button" className="re-btn !w-auto px-3 !py-1" onClick={() => { undo(); setRes(null); }}>Undo it all</button>
            <button type="button" className="ml-3 underline text-white/70" aria-expanded={all} onClick={() => setAll((v) => !v)}>{all ? "Hide what it did" : "What it did, and why"}</button></p>
          {all && <ul className="space-y-1 text-white/75">{res.moves.map((m) => <li key={m.id}><b className="text-white" data-ugc="true">{m.name}</b> <span className="text-white/50">({(ROLES[roleOf(tracks.find((t) => t.id === m.id) || m)] || ROLES.other).label})</span>: {m.why.join(" ")}</li>)}{res.left.map((x) => <li key={x}>{x}</li>)}</ul>}
          <p className="text-white/50">It goes by measurement, so your ear has the last word: nudge any fader from here. A track's part (lead, bass, drums…) comes from its name or its menu.</p>
        </div>
      )}
    </div>
  );
}
