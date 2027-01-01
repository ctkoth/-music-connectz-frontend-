import { useEffect, useState } from "react";
import { api } from "../api.js";
import { readNeed } from "../firstNeed.js";
import { loadSkips, settingsSeen } from "../onboardMarks.js";
import { openMove } from "../openMove.js";
import { doneMap, justDone, nextMove, startersDone } from "../nextMove.js";
import { SPINAZ } from "../resources.js";
import AppIcon from "./AppIcon.jsx";
import { firstCoach } from "../onboardOrder.js";
import { storedTrialApp } from "../trialToken.js";
import { readSeeds } from "../yourApps.js";

const COACH_NAMES = { singz: "SingZ", rapz: "RapZ", guitarz: "GuitarZ", bassz: "BassZ", keyz: "KeyZ", drumz: "DrumZ", violinz: "ViolinZ", flutez: "FluteZ", saxz: "SaxZ", clarinetz: "ClarinetZ", trumpetz: "TrumpetZ", dancez: "DanceZ", actz: "ActZ", mimez: "MimeZ" };

const fresh = { who: "", at: 0, engage: null, before: null };   // this tab's memory of the last look, per member
const QUESTS_MS = 60_000;   // the quest board is a heavier read than the rest, and this bar is on every screen

async function look(who) {
  if (fresh.who !== who) Object.assign(fresh, { who, at: 0, engage: null, before: null });
  const [o, p] = await Promise.all([api("/api/auth/onboard/complete/"), api("/api/economy/profile/")]);
  const state = { progress: o?.progress, personality: p?.personality || "", birthday: p?.birthday || "", personas: p?.personas || [], settings: settingsSeen(), skipped: loadSkips() };
  if (startersDone(state)) {
    if (Date.now() - fresh.at > QUESTS_MS) {
      const board = await api("/api/economy/lilith/").catch(() => null);
      if (board) Object.assign(fresh, { engage: board.engage, at: Date.now() });
    }
    state.engage = fresh.engage;
  }
  return state;
}

// The path: one picture per move. Lit and ticked when done, glowing when it is the one to do, dim until then. Any can be tapped.
function Path({ all, current }) {
  return (
    <ol className="flex flex-wrap justify-center gap-2" aria-label="Your moves">
      {all.map((m) => (
        <li key={m.key} className="relative">
          <button type="button" onClick={() => openMove(m)} title={m.title} aria-label={`${m.title}${m.done ? ", done" : ""}`}
            className={`block rounded-2xl border-2 p-0.5 transition active:scale-90 ${m.done ? "border-emerald-400" : m.key === current ? "border-mcz-cyan shadow-neon motion-safe:animate-pulse" : "border-white/10 opacity-40 grayscale"}`}>
            <AppIcon app={m.app} className="h-10 w-10" />
          </button>
          {m.done && <span aria-hidden="true" className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400 text-[10px] font-black text-black">✓</span>}
        </li>
      ))}
    </ol>
  );
}

// One thing to do, one button. A failed read shows nothing: a guessed "next move" could send somebody to redo what they did.
export default function NextMove({ compact = false, tab = "", who = "" }) {
  const [state, setState] = useState(null);
  const [won, setWon] = useState([]);
  const coach = firstCoach({ trialApp: storedTrialApp(), seeds: readSeeds(), personas: state?.personas });
  const coachName = COACH_NAMES[coach];
  useEffect(() => {
    let on = true;
    look(who).then((s) => {
      if (!on) return;
      const n = nextMove({ ...s, need: readNeed(window.localStorage), coach, coachName });
      if (n) { setWon(justDone(fresh.before, n.all)); fresh.before = { ...fresh.before, ...doneMap(n.all) }; }
      setState(s);
    }).catch(() => {});
    return () => { on = false; };
  }, [who, coach, coachName]);
  const next = state && nextMove({ ...state, need: readNeed(window.localStorage), coach, coachName });
  if (!next) return null;
  const { move, all, daily, cleared, done, total } = next;
  const pays = move.spinaz ? <span className="whitespace-nowrap font-bold text-emerald-300">+{move.spinaz} {SPINAZ}</span> : null;
  const cheer = won.length > 0 && (
    <p role="status" className="text-sm font-bold text-emerald-300" style={{ animation: "mczpop .5s ease-out" }}>🎉 Done: {won.map((m) => m.title).join(", ")}</p>
  );
  if (compact) {
    // Already there, or on ProfileZ where the checklist says the same: a second button is noise.
    const bar = move.tab !== tab && !(move.inOnboard && tab === "profilez") && (
      <button type="button" data-tour="next-move-bar" onClick={() => openMove(move)}
        className="flex min-h-[3rem] w-full items-center gap-2.5 rounded-2xl border border-mcz-cyan/40 bg-mcz-cyan/[0.08] py-1.5 pl-1.5 pr-3 text-left text-sm font-semibold text-white active:scale-[0.98]">
        <AppIcon app={move.app} className="h-9 w-9" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2"><span className="min-w-0 truncate">{move.title}</span>{pays}</span>
          <span className="mt-1 flex gap-1" aria-label={`${done} of ${total} done`}>
            {all.map((m, i) => <span key={m.key} className={`h-1.5 flex-1 rounded-full ${i < done ? "bg-emerald-400" : "bg-white/15"}`} />)}
          </span>
        </span>
        <span className="shrink-0 text-mcz-cyan">{move.cta} →</span>
      </button>
    );
    return cheer || bar ? <div className="mb-3 space-y-1.5">{cheer}{bar}</div> : null;
  }
  return (
    <section className="neon-frame mx-auto mb-3 max-w-xl space-y-3 p-4 text-center" data-tour="next-move" aria-label="Your next move">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-mcz-cyan">
        {cleared ? (daily ? "🏆 Today's quests cleared" : "🏆 All cleared") : daily ? "Today's quests" : "Your next move"} · {done}/{total}
      </p>
      {cheer}
      <Path all={all} current={move.key} />
      <p className="text-xl font-extrabold text-white">{move.title} {pays}</p>
      <p className="text-sm text-white/70">{move.line}</p>
      <button type="button" className="re-btn re-btn-cyan min-h-[3rem] w-full text-base font-bold active:scale-95" onClick={() => openMove(move)}>
        {move.cta} →
      </button>
    </section>
  );
}
