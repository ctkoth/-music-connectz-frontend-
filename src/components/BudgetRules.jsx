// BudgetZ wave 2: bills and pay that repeat. Decides nothing — the occurrences, their states, what is still due, whether
// auto-posting runs and every refusal are the server's (budgetz_rules.py); budgetRules.js only words and builds.
import { useCallback, useEffect, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { usd } from "../budgetImport.js";
import DateLink from "./DateLink.jsx";
import {
  WEEKDAYS, ruleBody, formProblem, defaultForm, stateWord, dueOccurrences, dueCount, dayText,
  stillDueLine, leftIfPostedLine, autoState,
} from "../budgetRules.js";

const URL = "/api/economy/budgetz/rules/";

export default function BudgetRules({ month, onChange }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(defaultForm());
  const [editing, setEditing] = useState(null);

  const q = `?month=${month}`;
  const load = useCallback(() => api(`${URL}${q}`).then((r) => { setD(r); setErr(""); return r; })
    .catch((e) => { setErr(e.message || "Couldn't load."); return null; }), [q]);
  useEffect(() => { load().then((r) => { if (r?.auto_running) onChange?.(); }); /* eslint-disable-next-line */ }, [load]);

  const run = async (fn) => {
    setBusy(true);
    try { const r = await fn(); if (r) setD(r); setErr(""); onChange?.(); return r; }
    catch (e) { setErr(e.message || "That didn't work."); return null; }
    finally { setBusy(false); }
  };

  const save = (e) => {
    e.preventDefault();
    const problem = formProblem(form);
    if (problem) { setErr(problem); return; }
    run(async () => {
      const r = await api(editing ? `${URL}${editing}/${q}` : `${URL}${q}`, { method: editing ? "PATCH" : "POST", body: ruleBody(form) });
      setForm(defaultForm(r.categories)); setEditing(null); setOpen(false);
      return r;
    });
  };
  const startEdit = (r) => {
    setEditing(r.id); setOpen(true);
    setForm({ kind: r.kind, amount: (r.amount_cents / 100).toFixed(2), category: r.category, note: r.note, cadence: r.cadence,
      day: r.day, starts: r.starts, ends: r.ends || "" });
  };
  const act = (id, kind, on) => run(() => api(`${URL}${id}/${kind}/`, { method: "POST", body: { on } }));
  const postAll = () => run(() => api(`${URL}post-due/`, { method: "POST", body: { month } }));
  const toggle = (r) => run(() => api(`${URL}${r.id}/${q}`, { method: "PATCH", body: { active: !r.active } }));
  const remove = (r) => {
    if (!window.confirm(`Delete the rule "${r.note || r.category}"? The lines it already made stay.`)) return;
    run(async () => { await api(`${URL}${r.id}/`, { method: "DELETE" }); return api(`${URL}${q}`); });
  };
  const setAuto = (on) => run(() => api(`${URL}auto/${q}`, { method: "PUT", body: { on } }));

  if (!d) return err ? <p className="text-[12px] text-mcz-ember">{err}</p> : null;
  const n = dueCount(d.rules);
  const auto = autoState(d);
  const at = d.rules.length >= d.limit;

  return (
    <div className="re-card space-y-2" data-tour="budgetz-rules">
      <p className="text-sm font-semibold text-white">Bills & pay that repeat · free</p>
      <p className="text-[12px] text-white/60">{d.note}</p>

      {!!d.rules.length && (
        <div className="space-y-0.5 text-[12px]">
          <p className="text-white/80">{stillDueLine(d.totals)}</p>
          {!!leftIfPostedLine(d.totals) && <p className="text-white/60">{leftIfPostedLine(d.totals)} <span className="text-white/40">{d.left_note}</span></p>}
        </div>
      )}

      <div className="space-y-1.5">
        {d.rules.map((r) => (
          <div key={r.id} className={`rounded-lg border border-white/5 px-2 py-1.5 text-[12px] ${r.active ? "" : "opacity-60"}`}>
            <div className="flex items-start justify-between gap-2">
              <span className="min-w-0 break-words text-white/80">{r.note || r.category} · {r.category} · {r.when}{r.active ? "" : " · paused"}</span>
              <span className="flex shrink-0 items-center gap-2">
                <span className={r.kind === "income" ? "text-emerald-300" : "text-mcz-ember"}>{r.kind === "income" ? "+" : "−"}{usd(r.amount_cents)}</span>
                <button type="button" aria-label="Delete rule" onClick={() => remove(r)}><Trash2 size={13} className="text-white/55" /></button>
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {r.occurrences.map((o) => (
                <span key={o.on} className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-white/70">
                  <DateLink day={o.on}>{dayText(o.on)}</DateLink> · {stateWord(o.state)}
                  {o.state === "pending" && r.active && (
                    <>
                      <button type="button" disabled={busy} className="text-mcz-cyan underline" onClick={() => act(r.id, "post", o.on)}>Post · free</button>
                      <button type="button" disabled={busy} className="text-white/55 underline" onClick={() => act(r.id, "skip", o.on)}>Skip</button>
                    </>
                  )}
                </span>
              ))}
              {!r.occurrences.length && <span className="text-[11px] text-white/45">Doesn't fall in this month.</span>}
              <button type="button" className="text-[11px] text-white/55 underline" onClick={() => startEdit(r)}>Edit</button>
              <button type="button" disabled={busy} className="text-[11px] text-white/55 underline" onClick={() => toggle(r)}>{r.active ? "Pause" : "Resume"}</button>
            </div>
          </div>
        ))}
        {!d.rules.length && <p className="text-[12px] text-white/55">No rules yet. Rent on the 1st, a retainer every Friday — declare it once.</p>}
      </div>

      {n > 0 && <button className="pill" disabled={busy} onClick={postAll}>Post all due ({n}) · free</button>}

      {!open ? (
        <button type="button" className="pill" disabled={at} onClick={() => { setEditing(null); setForm(defaultForm(d.categories)); setOpen(true); }}>
          {at ? `${d.limit} rules is the most` : "Add a rule · free"}
        </button>
      ) : (
        <form onSubmit={save} className="space-y-2 rounded-lg border border-white/10 p-2">
          <div className="flex flex-wrap gap-2">
            <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })} className="neon-input !w-auto" data-nomemo="true" aria-label="Direction">
              <option value="expense">Money out</option><option value="income">Money in</option>
            </select>
            <input value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} inputMode="decimal" placeholder="$ amount" className="neon-input !w-28" aria-label="Amount" />
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="neon-input !w-auto" data-nomemo="true" aria-label="Category">
              {[...new Set([...(d.categories || []), form.category])].map((c) => <option key={c}>{c}</option>)}
            </select>
            <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} maxLength={120} placeholder="what it is (Rent)" className="neon-input flex-1" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select value={form.cadence} onChange={(e) => setForm({ ...form, cadence: e.target.value, day: e.target.value === "weekly" ? 0 : 1 })} className="neon-input !w-auto" data-nomemo="true" aria-label="How often">
              <option value="monthly">Monthly</option><option value="weekly">Weekly</option>
            </select>
            {form.cadence === "weekly" ? (
              <select value={form.day} onChange={(e) => setForm({ ...form, day: Number(e.target.value) })} className="neon-input !w-auto" data-nomemo="true" aria-label="Weekday">
                {WEEKDAYS.map((w, i) => <option key={w} value={i}>{w}</option>)}
              </select>
            ) : (
              <input type="number" min={1} max={31} value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })} className="neon-input !w-20" aria-label="Day of the month" />
            )}
            <label className="text-[11px] text-white/60">from <input type="date" value={form.starts} onChange={(e) => setForm({ ...form, starts: e.target.value })} className="neon-input !w-auto" /></label>
            <label className="text-[11px] text-white/60">to <input type="date" value={form.ends} onChange={(e) => setForm({ ...form, ends: e.target.value })} className="neon-input !w-auto" /></label>
          </div>
          <div className="flex gap-2">
            <button className="pill" disabled={busy}>{editing ? "Save rule · free" : "Add rule · free"}</button>
            <button type="button" className="pill" onClick={() => { setOpen(false); setEditing(null); }}>Cancel</button>
          </div>
        </form>
      )}

      <div className="space-y-1 border-t border-white/10 pt-2 text-[12px]">
        {auto === "locked" ? (
          <p className="text-white/60">{d.auto_note} <span className="text-white/40">Auto-posting is StatZ.</span></p>
        ) : (
          <label className="flex items-center gap-2 text-white/80">
            <input type="checkbox" checked={d.auto_on} disabled={busy} onChange={(e) => setAuto(e.target.checked)} />
            Post due lines for me when I open BudgetZ <span className="text-white/45">· StatZ</span>
          </label>
        )}
        {auto !== "locked" && <p className={auto === "resting" ? "text-mcz-gold" : "text-white/55"}>{d.auto_note}</p>}
      </div>

      {err && <p className="text-[12px] text-mcz-ember">{err}</p>}
      {busy && <Loader2 className="animate-spin text-white/50" size={14} />}
    </div>
  );
}
