import { useEffect, useState } from "react";
import { api } from "../api.js";
import { waited } from "../firstAnswer.js";
import { notifTarget } from "../notifTarget.js";
import { openTarget } from "../openTarget.js";

// The owner's: does anybody answer, how fast, and who is still waiting. Every figure and the note are the server's.
export default function AnswersCard({ days }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let on = true;
    setErr("");
    api(`/api/economy/answers/?days=${days}`).then((r) => on && setD(r)).catch((e) => on && setErr(e.message || "Couldn't load who is waiting."));
    return () => { on = false; };
  }, [days]);
  return (
    <section className="re-card space-y-2" data-tour="funnelz-answers">
      <h3 className="font-bold text-white">Does anybody answer?</h3>
      {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
      {d && (
        <>
          <p className="text-sm text-white/80">
            <b className="text-xl text-mcz-cyan">{d.pct == null ? "—" : `${d.pct}%`}</b> answered within a day ({d.in_a_day} of {d.day_old})
            {d.median_hours != null && <> · first answer after <b className="text-white">{d.median_hours} h</b> in the middle</>}
          </p>
          {d.waiting.length === 0 ? <p className="text-sm text-emerald-300">Nobody is waiting.</p> : (
            <ul className="space-y-1.5">
              {d.waiting.map((w) => {
                const t = notifTarget({ item_id: w.item }), cls = "flex w-full items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-left text-sm hover:border-mcz-cyan/50";
                const row = (
                  <>
                    <span className="min-w-0 flex-1"><b className="text-white">@{w.username}</b> <span className="text-white/80 [overflow-wrap:anywhere]" data-ugc="true">{w.title}</span>
                      <span className="block text-[12px] text-white/60">Waiting {waited(w.hours)} · {w.asked} asked</span></span>
                    <span className="shrink-0 text-mcz-cyan">Open →</span>
                  </>
                );
                return <li key={w.item}>{t?.href ? <a href={t.href} className={cls}>{row}</a> : <button type="button" className={cls} onClick={() => t && openTarget(t)}>{row}</button>}</li>;
              })}
            </ul>
          )}
          <p className="text-[11px] text-white/55">{d.note}</p>
        </>
      )}
    </section>
  );
}
