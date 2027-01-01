import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { api } from "../api.js";
import { addSkip, answerPays, answerWords, pick, readSkips } from "../firstAnswer.js";
import { notifTarget } from "../notifTarget.js";
import { openTarget } from "../openTarget.js";
import { ENERGY, SPINAZ } from "../resources.js";

const EMOJI = { energy: ENERGY, spinaz: SPINAZ };

// One member whose post, thread or job nobody has answered. Nobody waiting, or a failed read, draws nothing: they didn't ask for it.
export default function FirstAnswer() {
  const [waiting, setWaiting] = useState([]);
  const [skips, setSkips] = useState(() => readSkips(window.localStorage));
  useEffect(() => {
    let on = true;
    api("/api/economy/answers/next/").then((d) => { if (on) setWaiting(d?.waiting || []); }).catch(() => {});
    return () => { on = false; };
  }, []);
  const w = pick(waiting, skips), to = w && notifTarget({ item_id: w.item });
  if (!to) return null;
  const { who, title, cta } = answerWords(w), pays = answerPays(w);
  const go = "re-btn re-btn-cyan min-h-[2.75rem] !w-auto shrink-0 px-4 text-sm font-bold active:scale-95";
  return (
    <section data-tour="first-answer" aria-label="Somebody is waiting for an answer"
      className="mx-auto mb-3 flex max-w-xl flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-mcz-gold/40 bg-mcz-gold/[0.07] py-2 pl-3 pr-1.5">
      <div className="min-w-0 flex-1 basis-40 text-sm">
        <p className="text-white [overflow-wrap:anywhere]">🙋 {who}</p>
        {title && <p className="truncate font-bold text-white" data-ugc="true">{title}</p>}
        {pays.length > 0 && <p className="text-[12px] text-white/70">Rate it: {pays.map(([n, k]) => <b key={k} className="mr-1.5 whitespace-nowrap text-emerald-300">+{n} {EMOJI[k]}</b>)}</p>}
      </div>
      <div className="ml-auto flex shrink-0 items-center">
        {to.href ? <a href={to.href} className={go}>{cta} →</a>
          : <button type="button" className={go} onClick={() => openTarget(to)}>{cta} →</button>}
        <button type="button" className="p-2.5 text-white/60 hover:text-white" aria-label="Not this one" title="Not this one" onClick={() => setSkips(addSkip(window.localStorage, w.item))}><X size={16} /></button>
      </div>
    </section>
  );
}
