// BudgetZ wave 6: category rules. Everything that decides is the server's (`budgetz/catrules/`): which lines a rule would take, the plan's
// number, the note and every refusal. A rule only moves a line still in Other, and changes the category and nothing else.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { problem, ruleBody, takesLine, applyLine, appliedLine, canApply, applyBody } from "../budgetCatRules.js";

export default function BudgetCatRules({ cats = [], onChange = () => {} }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [contains, setContains] = useState("");
  const [category, setCategory] = useState("");
  const [kind, setKind] = useState("");
  const [prev, setPrev] = useState(null);
  const [done, setDone] = useState("");
  const run = (p) => p.then((r) => { setD(r); setErr(""); setPrev(null); setDone(""); }).catch((e) => setErr(e.message || "That didn't work."));
  useEffect(() => { run(api("/api/economy/budgetz/catrules/")); }, []);
  if (!d) return err ? <p className="text-xs text-mcz-ember">{err}</p> : null;
  const full = d.limit != null && d.used >= d.limit;
  const stop = problem({ contains, category });
  const preview = () => api("/api/economy/budgetz/catrules/apply/", { method: "POST", body: applyBody(true) })
    .then((r) => { setPrev(r); setDone(""); setErr(""); }).catch((e) => setErr(e.message || "That didn't work."));
  const apply = () => api("/api/economy/budgetz/catrules/apply/", { method: "POST", body: applyBody(false) })
    .then((r) => { setPrev(null); setDone(appliedLine(r)); setErr(""); api("/api/economy/budgetz/catrules/").then(setD).catch(() => {}); onChange(); })
    .catch((e) => setErr(e.message || "That didn't work."));
  return (
    <details className="re-card text-xs" data-tour="budgetz-catrules" open={d.used > 0 || undefined}>
      <summary className="cursor-pointer text-sm font-semibold text-white">Category rules <span className="text-emerald-300">· free</span>
        <span className="ml-2 font-normal text-white/50">{d.limit != null ? `${d.used} of ${d.limit}` : `${d.used}`}{d.unfiled ? ` · ${d.unfiled} line${d.unfiled === 1 ? "" : "s"} in Other` : ""}</span></summary>
      <div className="mt-2 space-y-2">
        <p className="text-[11px] leading-relaxed text-white/55">{d.note}</p>
        {d.rules.map((r, i) => (
          <div key={r.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-white/10 p-2">
            <span className="min-w-0 flex-1 basis-40">
              <span className="text-white/60">note has</span> <b className="break-all text-white">“{r.contains}”</b> <span className="text-white/60">→</span> <b className="text-mcz-cyan">{r.category}</b>
              {r.kind && <span className="text-white/50"> · {r.kind_label}</span>}
              <span className="block text-[11px] text-white/45">{takesLine(r)}</span>
            </span>
            <span className="flex items-center gap-1">
              <button type="button" className="pill text-[11px]" disabled={i === 0} aria-label={`Move the ${r.contains} rule up`} onClick={() => run(api(`/api/economy/budgetz/catrules/${r.id}/`, { method: "PATCH", body: { move: "up" } }))}>▲</button>
              <button type="button" className="pill text-[11px]" disabled={i === d.rules.length - 1} aria-label={`Move the ${r.contains} rule down`} onClick={() => run(api(`/api/economy/budgetz/catrules/${r.id}/`, { method: "PATCH", body: { move: "down" } }))}>▼</button>
              <button type="button" className="pill text-[11px]" onClick={() => { if (confirm(`Delete the rule for “${r.contains}”? Lines it already filed stay where they are.`)) run(api(`/api/economy/budgetz/catrules/${r.id}/`, { method: "DELETE" })); }}>Delete</button>
            </span>
          </div>
        ))}
        {d.rules.length > 1 && <p className="text-[11px] text-white/45">The first rule that matches wins, so the order matters. ▲ ▼ change it.</p>}
        {full ? <p className="text-[11px] text-white/60">Your plan's rules are used. Every rule stays; only a new one waits{d.next_tiers ? `. ${d.next_tiers}.` : "."}</p> : (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <input className="neon-input" placeholder="Note has… (spotify)" maxLength={40} aria-label="Text the note contains" value={contains} onChange={(e) => setContains(e.target.value)} />
              <input className="neon-input" list="budgetz-catrule-cats" placeholder="File under…" maxLength={40} aria-label="Category to file under" value={category} onChange={(e) => setCategory(e.target.value)} />
              <datalist id="budgetz-catrule-cats">{cats.filter((c) => c !== "Other").map((c) => <option key={c} value={c} />)}</datalist>
              <select data-nomemo="true" className="neon-input !w-auto" aria-label="Which lines" value={kind} onChange={(e) => setKind(e.target.value)}>
                {d.kinds.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
              </select>
              <button type="button" className="pill text-[11px]" disabled={!!stop} title={stop || ""}
                      onClick={() => { run(api("/api/economy/budgetz/catrules/", { method: "POST", body: ruleBody({ contains, category, kind }) })); setContains(""); setCategory(""); setKind(""); }}>Add rule · free</button>
            </div>
            {contains && stop && <p className="text-[11px] text-white/50">{stop}</p>}
          </div>
        )}
        {d.rules.length > 0 && (
          <div className="space-y-1.5 border-t border-white/10 pt-2">
            <p className="text-[11px] text-white/55">{d.apply_note}</p>
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" className="pill text-[11px]" onClick={preview}>See what it would move · free</button>
              {canApply(prev) && <button type="button" className="pill text-[11px]" onClick={apply}>Apply: move {prev.would_move} line{prev.would_move === 1 ? "" : "s"}</button>}
            </div>
            {prev && <p className="text-white/80">{applyLine(prev)}{prev.capped ? " (The newest lines only.)" : ""}</p>}
            {prev && prev.sample?.length > 0 && (
              <ul className="space-y-0.5 text-[11px] text-white/60">
                {prev.sample.map((s) => <li key={s.id}>{s.on} · {s.note || "(no note)"} → <b className="text-mcz-cyan">{s.to}</b></li>)}
              </ul>
            )}
            {done && <p className="text-emerald-300">{done}</p>}
          </div>
        )}
        {err && <p className="text-mcz-ember">{err}</p>}
      </div>
    </details>
  );
}
