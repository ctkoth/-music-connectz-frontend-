// What members actually open, as counts per tab. Owner-only (FunnelZ). Anonymous by construction: the server stores a
// number per day per tab and nothing that could say who opened it. The fold-away decision is the owner's, so this only shows.
import { goToTab } from "../goto.js";
import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function TabOpens() {
  const [days, setDays] = useState(30);
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let on = true;
    setD(null); setErr("");
    api(`/api/economy/tabopen/summary/?days=${days}`)
      .then((r) => on && setD(r))
      .catch((e) => on && setErr(e.message || "Couldn't load tab opens."));
    return () => { on = false; };
  }, [days]);
  const top = d?.rows?.[0]?.opens || 0;
  return (
    <section className="re-card space-y-2" data-tour="funnelz-tab-opens">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-base font-extrabold text-white">What members open</h3>
        <div className="flex gap-1">
          {[7, 30, 90].map((n) => (
            <button key={n} className={`pill ${days === n ? "pill-on" : ""}`} onClick={() => setDays(n)}>{n}d</button>
          ))}
        </div>
      </div>
      {/* The owner went looking for this, so a failure is said out loud. */}
      {err && <p role="alert" className="text-[12px] text-mcz-ember">{err}</p>}
      {d && (
        <>
          <p className="text-[11px] text-white/60">{d.note}</p>
          {d.rows.length === 0
            ? <p className="text-[12px] text-white/60">Nothing counted in this window yet.</p>
            : (
              <ul className="space-y-1">
                {d.rows.map((r) => (
                  <li key={r.app} className="flex items-center gap-2 text-[12px]">
                    <button type="button" className="w-28 shrink-0 truncate text-left text-mcz-cyan hover:underline" onClick={() => goToTab(r.app)}>{r.app}</button>
                    <span aria-hidden className="h-2 rounded bg-mcz-cyan/60" style={{ width: `${top ? Math.max(2, Math.round((r.opens / top) * 100)) : 0}%`, maxWidth: "55%" }} />
                    <span className="tabular-nums text-white/70">{r.opens.toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            )}
        </>
      )}
    </section>
  );
}
