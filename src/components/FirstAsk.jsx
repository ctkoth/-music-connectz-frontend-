// The first thing a new member sees: what do you need? One tap, or two, and they are on the control that gives it to them.
import { useEffect, useRef, useState } from "react";
import { goToSpot } from "../goto.js";
import { MAKES, NEEDS, readNeed, saveNeed } from "../firstNeed.js";
import { addSeeds } from "../yourApps.js";
import AppIcon from "./AppIcon.jsx";

export default function FirstAsk({ name, onLater }) {
  const [making, setMaking] = useState(false);
  // A phone has a screenful above it, and this is the one thing to see.
  const top = useRef(null);
  useEffect(() => { const t = setTimeout(() => top.current?.scrollIntoView({ block: "start" }), 300); return () => clearTimeout(t); }, [making]);
  const go = (need, to) => { saveNeed(window.localStorage, need); addSeeds([to.tab]); goToSpot(to.tab, to.target); };
  return (
    <section ref={top} className="neon-frame scroll-mt-28 space-y-5 p-5" data-tour="first-ask" aria-labelledby="first-ask">
      <h3 id="first-ask" className="font-display text-3xl font-extrabold leading-tight">{making ? "What do you make?" : `Hey ${name}. What do you need?`}</h3>
      {!making ? (
        <div className="space-y-3">
          {NEEDS.map((n) => (
            <button key={n.key} type="button" onClick={() => (n.tab ? go({ key: n.key }, n) : setMaking(true))}
              className="flex min-h-[5rem] w-full items-center gap-4 rounded-2xl border border-white/20 bg-white/[0.04] p-3 text-left transition hover:border-mcz-cyan hover:bg-mcz-cyan/10 active:scale-[0.98]">
              <AppIcon app={n.app} className="h-14 w-14 shrink-0" />
              <span className="min-w-0"><span className="block text-lg font-bold text-white">{n.title}</span><span className="block text-sm text-white/70">{n.line}</span></span>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {MAKES.map((m) => (
              <button key={m.tab} type="button" onClick={() => go({ key: "feedback", make: m.tab }, m)} className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/15 bg-white/[0.04] p-2.5 text-sm font-semibold text-white transition hover:border-mcz-cyan active:scale-95">
                <AppIcon app={m.tab} className="h-16 w-16" />{m.label}
              </button>
            ))}
          </div>
          <button type="button" className="re-link py-2 text-sm" onClick={() => setMaking(false)}>← Back</button>
        </div>
      )}
      <button type="button" className="min-h-[40px] text-sm text-white/65 underline" onClick={() => { saveNeed(window.localStorage, { ...readNeed(window.localStorage), later: true }); onLater(); }}>Set up my profile first</button>
    </section>
  );
}
