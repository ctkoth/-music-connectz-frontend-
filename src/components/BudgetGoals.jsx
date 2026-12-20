// BudgetZ wave 4: savings goals. Everything is the server's (`budgetz/goals/`): the plan's number, the note and every refusal.
// Both numbers are the member's own words; nothing here reads a bank or changes In, Out or Left.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { usd } from "../budgetImport.js";

export default function BudgetGoals() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [amt, setAmt] = useState({});
  const run = (p) => p.then((r) => { setD(r); setErr(""); }).catch((e) => setErr(e.message || "That didn't work."));
  useEffect(() => { run(api("/api/economy/budgetz/goals/")); }, []);
  if (!d) return err ? <p className="text-xs text-mcz-ember">{err}</p> : null;
  const full = d.limit != null && d.used >= d.limit;
  return (
    <section className="re-card space-y-2" data-tour="budgetz-goals">
      <p className="text-sm font-semibold text-white">Savings goals <span className="text-emerald-300">· free</span></p>
      <p className="text-[11px] text-white/55">{d.note} {d.limit != null ? `${d.used} of ${d.limit} goals.` : ""}</p>
      {d.goals.map((g) => (
        <div key={g.id} className="rounded-md border border-white/10 p-2 text-xs space-y-1">
          <div className="flex flex-wrap justify-between gap-2"><b>{g.name}</b><span>{usd(g.saved_cents)} of {usd(g.target_cents)}{g.reached ? " ✓" : ` · ${usd(g.left_cents)} to go`}</span></div>
          <div className="h-1.5 rounded bg-white/10"><div className="h-1.5 rounded bg-emerald-400/70" style={{ width: `${Math.min(100, g.pct || 0)}%` }} /></div>
          <div className="flex flex-wrap items-center gap-1.5">
            <input className="neon-input w-24" inputMode="decimal" placeholder="$ amount" value={amt[g.id] || ""} onChange={(e) => setAmt({ ...amt, [g.id]: e.target.value })} />
            {["add", "take"].map((k) => (
              <button key={k} type="button" className="pill text-[11px]" onClick={() => { run(api(`/api/economy/budgetz/goals/${g.id}/`, { method: "PATCH", body: { [k]: amt[g.id] } })); setAmt({ ...amt, [g.id]: "" }); }}>
                {k === "add" ? "Put aside" : "Take back"}
              </button>
            ))}
            <button type="button" className="pill text-[11px]" onClick={() => { if (confirm(`Delete the goal "${g.name}"? Nothing else changes.`)) run(api(`/api/economy/budgetz/goals/${g.id}/`, { method: "DELETE" })); }}>Delete</button>
          </div>
        </div>
      ))}
      {full ? <p className="text-[11px] text-white/60">Your plan's goals are used. Every goal stays; only a new one waits{d.next_tiers ? `. ${d.next_tiers}.` : "."}</p> : (
        <div className="flex flex-wrap items-center gap-1.5">
          <input className="neon-input" placeholder="Goal (new mic)" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
          <input className="neon-input w-24" inputMode="decimal" placeholder="$ target" value={target} onChange={(e) => setTarget(e.target.value)} />
          <button type="button" className="pill text-[11px]" disabled={!name.trim() || !target} onClick={() => { run(api("/api/economy/budgetz/goals/", { method: "POST", body: { name, target } })); setName(""); setTarget(""); }}>Add goal · free</button>
        </div>
      )}
      {err && <p className="text-xs text-mcz-ember">{err}</p>}
    </section>
  );
}
