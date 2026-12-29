// Where each member goes — the OWNER's view (FunnelZ). Which apps were opened and what was downloaded, by whom, and where they
// joined from. Navigation only, never content, and the server (memberpath.py) is the lock: anyone else gets a 403.
// A failure is said out loud: the owner went looking for it.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { tierOf } from "../tierColor.js";
import MemberChart, { UseChart } from "./MemberChart.jsx";
import { deviceMark, devicesLine, downloadsLine, fileName, fromLabel, lost, stepLine, tabsLine } from "../memberPath.js";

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
  return (
    <section className="re-card space-y-2" data-tour="funnelz-member-paths">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-base font-extrabold text-white">Apps used and downloads</h3>
        <div className="flex gap-1">
          {[7, 30, 90].map((n) => <button key={n} className={`pill ${days === n ? "pill-on" : ""}`} onClick={() => setDays(n)}>{n}d</button>)}
        </div>
      </div>
      {err && <p role="alert" className="text-[12px] text-mcz-ember">{err}</p>}
      {d && (
        <>
          <h4 className="pt-1 text-sm font-bold text-white">Which apps were used</h4>
          <UseChart rows={d.apps} unit={(n) => (n === 1 ? "open" : "opens")} empty="Nobody has opened an app in this window." />
          <h4 className="pt-1 text-sm font-bold text-white" data-tour="funnelz-downloads">What was downloaded</h4>
          <UseChart rows={d.files} name={(r) => fileName(r.key)} unit={(n) => (n === 1 ? "download" : "downloads")}
                    empty="Nobody signed in has downloaded anything in this window." />
          <h4 className="pt-1 text-sm font-bold text-white">By username</h4>
          <MemberChart members={d.members} count={(m) => m.tabs_total + m.downloads.reduce((s, f) => s + f.times, 0)}
                       unit={(n) => (n === 1 ? "action" : "actions")} empty="Nobody has done anything in this window."
                       detail={(m) => (
                         <ul className="space-y-1 py-1">
                           {m.tabs.map((t) => <li key={t.app}>Opened <span className="text-white">{t.app}</span> {t.opens} {t.opens === 1 ? "time" : "times"}</li>)}
                           {m.downloads.map((f) => <li key={f.file}>Downloaded <span className="text-white">{fileName(f.file)}</span> {f.times} {f.times === 1 ? "time" : "times"}</li>)}
                         </ul>
                       )} />
          <p className="text-[11px] text-white/60">{d.note}</p>
          {lostOnes.length > 0 && (
            <p className="text-[12px] text-amber-300">{lostOnes.length} joined and then opened nothing in this window: {lostOnes.slice(0, 6).map((m) => `@${m.username}`).join(", ")}. These are the ones who did not know what to do.</p>
          )}
          {d.log && (
            <div className="rounded-lg bg-white/[0.03] p-2 text-[12px] text-white/75" data-tour="funnelz-member-log">
              <p className="font-semibold text-white/85">Latest, one by one</p>
              {d.log.length === 0
                ? <p className="text-white/55">Nobody has opened anything in this window.</p>
                : (
                  <ol className="max-h-72 space-y-0.5 overflow-y-auto">
                    {d.log.map((s, i) => (
                      <li key={i}>{new Date(s.at).toLocaleString()} · <span style={{ color: tierOf(s.tier).hex }}>@{s.username}</span> {stepLine(s)} {deviceMark(s)}</li>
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
                  {devicesLine(m) && <span className="text-white/80">{devicesLine(m)}</span>}
                  {downloadsLine(m) && <span className="text-emerald-300">⬇ {downloadsLine(m)}</span>}
                </button>
                <p className="text-white/70">{tabsLine(m)}</p>
                {open === m.username && (
                  <div className="mt-1 border-t border-white/10 pt-1 text-white/70">
                    {trail === null ? "Loading…" : trail.length === 0 ? "No steps in this window."
                      : <ol className="space-y-0.5">{trail.map((s, i) => <li key={i}>{new Date(s.at).toLocaleString()} · {stepLine(s)} {deviceMark(s)}</li>)}</ol>}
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
