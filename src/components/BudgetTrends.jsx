// BudgetZ wave 3: the last 3, 6 or 12 months, month by month. Everything is the server's (`budgetz/trends/`): the months, each month's
// in / out / left, every category's spending per month and the note. This only lays it out. Counts and sums, never a verdict: more is
// not good or bad. Closed until opened and fetched only then, so it costs the screen nothing.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { usd } from "../budgetImport.js";
import { MONTH_CHOICES, barPct, categoryLine, monthShort } from "../budgetTrends.js";

export default function BudgetTrends({ month, onMonth, onCategory }) {
  const [open, setOpen] = useState(false);
  const [n, setN] = useState(6);
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!open) return;
    let on = true;
    api(`/api/economy/budgetz/trends/?months=${n}&month=${month}`).then((r) => { if (on) { setD(r); setErr(""); } })
      .catch((e) => { if (on) setErr(e.message || "Couldn't load the trends."); });
    return () => { on = false; };
  }, [open, n, month]);
  const maxOut = d ? Math.max(0, ...d.totals.map((m) => m.spent_cents)) : 0;
  return (
    <details className="re-card" data-tour="budgetz-trends" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer text-sm font-semibold text-white">Month by month · free</summary>
      <div className="mt-2 space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-white/60">
          {MONTH_CHOICES.map((c) => (
            <button key={c} type="button" onClick={() => setN(c)} aria-pressed={n === c}
                    className={`rounded-full border px-2.5 py-0.5 ${n === c ? "border-mcz-cyan text-mcz-cyan" : "border-white/10"}`}>Last {c} months</button>
          ))}
        </div>
        {err && <p className="text-[12px] text-mcz-ember">{err}</p>}
        {d && (
          <>
            <p className="text-[11px] leading-relaxed text-white/55">{d.note}</p>
            <div className="space-y-1">
              {d.totals.map((m) => (
                <div key={m.month} className="space-y-0.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-[12px]">
                    <button type="button" title="See this month's lines" className="text-mcz-cyan underline decoration-dotted underline-offset-2" onClick={() => onMonth?.(m.month)}>{monthShort(m.month)}</button>
                    <span className="text-white/60">
                      <span className="text-emerald-300">+{usd(m.income_cents)}</span> · <span className="text-mcz-ember">−{usd(m.spent_cents)}</span> · left {usd(m.left_cents)}
                      {!m.lines_n && <span className="text-white/40"> · nothing entered</span>}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded bg-white/5" aria-hidden="true">
                    <div className="h-1.5 rounded bg-mcz-cyan/60" style={{ width: `${barPct(m.spent_cents, maxOut)}%` }} />
                  </div>
                </div>
              ))}
            </div>
            {d.categories.length > 0 && (
              <div className="space-y-1.5 border-t border-white/10 pt-2">
                <p className="text-[11px] uppercase tracking-widest text-white/55">Out, by category</p>
                {d.categories.map((c) => (
                  <div key={c.category} className="text-[12px]">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                      <button type="button" title="See these lines in the month above" className="text-mcz-cyan underline decoration-dotted underline-offset-2" onClick={() => onCategory?.(c.category)}>{c.category}</button>
                      <span className="text-white/60">{c.by_month.map(usd).join(" · ")}</span>
                    </div>
                    <p className="text-[11px] text-white/45">{categoryLine(c, d.active_months)}</p>
                  </div>
                ))}
              </div>
            )}
            {!d.categories.length && <p className="text-[12px] text-white/55">No spending entered in these months yet.</p>}
          </>
        )}
      </div>
    </details>
  );
}
