// Where each member goes — the OWNER's view (FunnelZ). Which tabs each signed-in member opened, where they joined from, and who
// downloaded the app. Navigation only, never content, and the server (memberpath.py) is the lock: anyone else gets a 403.
// A failure is said out loud: the owner went looking for it.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { downloadsLine, fileLabel, fromLabel, lost, stepLine, tabsLine } from "../memberPath.js";

export default function MemberPaths() {
  const [days, setDays] = useState(30);
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState("");
  const [trail, setTrail] = useState(null);
  useEffect(() => {
    let on = true;
    setD(null); setErr("");
    api(`/api/economy/owner/members/path/?days=${days}`).then((r) => on && setD(r)).catch((e) => on && setErr(e.message || "Couldn't load the member paths."));
    return () => { on = false; };
  }, [days]);
  function show(u) {
    if (open === u) { setOpen(""); setTrail(null); return; }
    setOpen(u); setTrail(null);
    api(`/api/economy/owner/members/path/?days=${days}&user=${encodeURIComponent(u)}`).then((r) => setTrail(r.trail || [])).catch(() => setTrail([]));
  }
  const lostOnes = lost(d?.members);
  const dl = d?.downloads || {};
  return (
    <section className="re-card space-y-2" data-tour="funnelz-member-paths">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-base font-extrabold text-white">Where each member goes</h3>
        <div className="flex gap-1">
          {[7, 30, 90].map((n) => <button key={n} className={`pill ${days === n ? "pill-on" : ""}`} onClick={() => setDays(n)}>{n}d</button>)}
        </div>
      </div>
      {err && <p role="alert" className="text-[12px] text-mcz-ember">{err}</p>}
      {d && (
        <>
          <p className="text-[11px] text-white/60">{d.note}</p>
          <div className="rounded-lg bg-white/[0.03] p-2 text-[12px] text-white/75">
            <p className="font-semibold text-white/85">Who downloaded the app</p>
            {Object.keys(dl).length === 0
              ? <p className="text-white/55">Nobody signed in has pressed a download yet (recorded from now on).</p>
              : Object.entries(dl).map(([k, names]) => <p key={k}>{fileLabel(k)}: {names.map((n) => `@${n}`).join(", ")}</p>)}
          </div>
          {lostOnes.length > 0 && (
            <p className="text-[12px] text-amber-300">{lostOnes.length} joined and then opened nothing in this window: {lostOnes.slice(0, 6).map((m) => `@${m.username}`).join(", ")}. These are the ones who did not know what to do.</p>
          )}
          {d.log && (
            <div className="rounded-lg bg-white/[0.03] p-2 text-[12px] text-white/75" data-tour="funnelz-member-log">
              <p className="font-semibold text-white/85">Latest opens by members</p>
              {d.log.length === 0
                ? <p className="text-white/55">No member has opened anything in this window.</p>
                : (
                  <ol className="max-h-72 space-y-0.5 overflow-y-auto">
                    {d.log.map((s, i) => (
                      <li key={i}>{new Date(s.at).toLocaleString()} · <span className="text-mcz-cyan">@{s.username}</span> {stepLine(s)}</li>
                    ))}
                  </ol>
                )}
            </div>
          )}
          <ul className="space-y-1.5">
            {d.members.map((m) => (
              <li key={m.username} className="rounded-lg border border-white/10 p-2 text-[12px]">
                <button type="button" className="flex w-full flex-wrap items-baseline gap-x-2 text-left" onClick={() => show(m.username)}>
                  <span className="font-semibold text-mcz-cyan">@{m.username}</span>
                  <span className="text-white/60">{fromLabel(m)}</span>
                  {downloadsLine(m) && <span className="text-emerald-300">⬇ {downloadsLine(m)}</span>}
                </button>
                <p className="text-white/70">{tabsLine(m)}</p>
                {open === m.username && (
                  <div className="mt-1 border-t border-white/10 pt-1 text-white/70">
                    {trail === null ? "Loading…" : trail.length === 0 ? "No steps in this window."
                      : <ol className="space-y-0.5">{trail.map((s, i) => <li key={i}>{new Date(s.at).toLocaleString()} · {stepLine(s)}</li>)}</ol>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
