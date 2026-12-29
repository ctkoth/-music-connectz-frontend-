import { useEffect, useState } from "react";
import { api } from "../api.js";
import { goToSpot } from "../goto.js";
import { nextMove } from "../nextMove.js";
import { firstCoach } from "../onboardOrder.js";
import { storedTrialApp } from "../trialToken.js";
import { readSeeds } from "../yourApps.js";

const COACH_NAMES = { singz: "SingZ", rapz: "RapZ", guitarz: "GuitarZ", bassz: "BassZ", keyz: "KeyZ", drumz: "DrumZ", violinz: "ViolinZ", flutez: "FluteZ", saxz: "SaxZ", clarinetz: "ClarinetZ", trumpetz: "TrumpetZ" };

// One thing to do, one button. A failed read shows nothing: a guessed "next move" could send somebody to redo what they did.
export default function NextMove({ compact = false, tab = "" }) {
  const [state, setState] = useState(null);
  useEffect(() => {
    let on = true;
    Promise.all([api("/api/auth/onboard/complete/"), api("/api/economy/profile/")])
      .then(([o, p]) => on && setState({ progress: o?.progress, personality: p?.personality || "" }))
      .catch(() => {});
    return () => { on = false; };
  }, []);
  if (!state) return null;
  const coach = firstCoach({ trialApp: storedTrialApp(), seeds: readSeeds() });
  const next = nextMove({ ...state, coach, coachName: COACH_NAMES[coach] });
  if (!next) return null;
  const { move, done, total, steps } = next;
  if (compact) {
    if (move.tab === tab) return null;   // already there: a button to where you are is noise
    return (
      <button type="button" data-tour="next-move-bar" onClick={() => goToSpot(move.tab, move.target)}
        className="mb-3 flex min-h-[2.75rem] w-full items-center gap-2 rounded-full border border-mcz-cyan/40 bg-mcz-cyan/[0.08] px-4 text-left text-sm font-semibold text-white active:scale-[0.98]">
        <span aria-hidden="true">{move.emoji}</span>
        <span className="min-w-0 flex-1 truncate">Next: {move.title}</span>
        <span className="text-[11px] text-white/55">{done}/{total}</span>
        <span className="text-mcz-cyan">{move.cta} →</span>
      </button>
    );
  }
  return (
    <section className="neon-frame mx-auto mb-3 max-w-xl space-y-3 p-4 text-center" data-tour="next-move" aria-label="Your next move">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-mcz-cyan">Your next move · {done}/{total}</p>
      <div className="flex gap-1.5" aria-hidden="true">
        {steps.map((d, i) => <span key={i} className={`h-2 flex-1 rounded-full ${d ? "bg-mcz-cyan shadow-neon" : "bg-white/15"}`} />)}
      </div>
      <p className="text-4xl" aria-hidden="true">{move.emoji}</p>
      <p className="text-xl font-extrabold text-white">{move.title}</p>
      <p className="text-sm text-white/70">{move.line}</p>
      <button type="button" className="re-btn re-btn-cyan min-h-[3rem] w-full text-base font-bold active:scale-95" onClick={() => goToSpot(move.tab, move.target)}>
        {move.cta} →
      </button>
    </section>
  );
}
