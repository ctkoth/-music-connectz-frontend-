import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { api } from "../api.js";
import { STARTERS, moves, settled } from "../nextMove.js";
import { goToTab } from "../goto.js";
import { loadSkips, settingsSeen } from "../onboardMarks.js";
import { openMove } from "../openMove.js";
import { IN_SHELL } from "../standalone.js";
import AppIcon from "./AppIcon.jsx";

// The first steps as a checklist, in order: Settings, ZodiacZ, PersonaZ, PersonalitieZ, SkillZ, PostZ. A box is ticked only by what the
// server holds, never by a tap, and the list goes away once they all are. On ProfileZ the OnboardZ picture
// heads it and stays when the list is gone, so there is always a way back in. `state` is for a screen that already has those answers;
// `onPick` is what a tap does there. Without them the list reads them itself, again whenever `refresh` changes (a save just landed).
export default function StartChecklist({ state: given = null, refresh = "", onPick = openMove }) {
  const [read, setRead] = useState(null);
  const own = !given;
  useEffect(() => {
    if (!own || IN_SHELL) return undefined;
    let on = true;
    Promise.all([api("/api/auth/onboard/complete/"), api("/api/economy/profile/")])
      .then(([o, p]) => { if (on && o?.progress) setRead({ progress: o.progress, personality: p?.personality, birthday: p?.birthday, personas: p?.personas, settings: settingsSeen(), skipped: loadSkips() }); })
      .catch(() => {});   // unread is not "nothing done": show no boxes rather than wrong ones
    return () => { on = false; };
  }, [own, refresh]);
  const state = given || read;
  if (IN_SHELL || (given && !state?.progress)) return null;
  const list = state?.progress ? moves(state).slice(0, STARTERS) : [];
  const done = list.filter((m) => m.done).length;
  const finished = list.every(settled);
  if (given && finished) return null;
  const next = list.find((m) => !settled(m));
  return (
    <section className="neon-frame space-y-2 p-3" data-tour="start-checklist" aria-label="Your start checklist">
      {own ? (
        <button type="button" onClick={() => goToTab("onboardz")} aria-label="Open OnboardZ" data-tour="open-onboardz"
          className="flex w-full items-center gap-3 rounded-2xl p-1 text-left transition active:scale-[0.98]">
          <AppIcon app="onboardz" className="h-20 w-20" />
          <span className="min-w-0 flex-1 text-sm font-extrabold text-white">{!list.length ? "Start here" : finished ? (done === list.length ? "🎉 All done" : "You're set up") : "Your checklist"}</span>
          {list.length > 0 && <span className="text-lg font-extrabold text-mcz-cyan">{done}/{list.length}</span>}
          <span className="shrink-0 text-sm font-bold text-mcz-cyan">Open →</span>
        </button>
      ) : (
        <p className="flex items-center justify-between px-1 text-sm font-extrabold text-white">
          Your checklist <span className="text-mcz-cyan">{done}/{list.length}</span>
        </p>
      )}
      {!finished && <ol className="space-y-1.5">
        {list.map((m) => (
          <li key={m.key}>
            <button type="button" onClick={() => onPick(m)} aria-label={`${m.title}${m.done ? ", done" : ""}`}
              className={`flex w-full items-center gap-3 rounded-2xl border p-1.5 pr-3 text-left transition active:scale-[0.98] ${
                m === next ? "border-mcz-cyan bg-mcz-cyan/10 shadow-neon" : "border-white/10 bg-white/[0.03] hover:border-white/30"}`}>
              <span aria-hidden="true" className={`ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 ${
                m.done ? "border-emerald-400 bg-emerald-400 text-black" : "border-white/40"}`}>{m.done && <Check size={18} strokeWidth={4} />}</span>
              <AppIcon app={m.app} className="h-14 w-14" />
              <span className={`min-w-0 flex-1 text-sm font-bold ${m.done ? "text-white/50 line-through" : "text-white"}`}>{m.title}</span>
              {m.skipped && <span className="shrink-0 text-xs text-white/60">Skipped</span>}
              {m === next && <span className="shrink-0 text-sm font-bold text-mcz-cyan">{m.cta} →</span>}
            </button>
          </li>
        ))}
      </ol>}
    </section>
  );
}
