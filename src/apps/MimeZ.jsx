// MimeZ — QuestZ, and the SkillZ tree it always had.
//
// This tab used to be a header and the same generic SkillZPanel every app gets.
// It is the quest board now, because the app had a hole shaped exactly like
// one: Energy regenerates from your REACH, so a member with no audience earns
// zero an hour — not slowly, zero — while Energy is what an OCC run, a GameZ
// build and a priced post all cost. Quests are the income that exists before
// reach does.
//
// Every row states what it pays BEFORE it is started, and every row links to
// the control that finishes it rather than to the top of a tab. Both of those
// are the house rules, not decoration.
import { celebrate } from "../celebrate.js";
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Check, Loader2, Flame, Lock, Zap } from "lucide-react";
import { api } from "../api.js";
import { useSay } from "../voice.js";
import { P } from "../phrases.js";
import { asList } from "../shape.js";
import { goToSpot } from "../goto.js";
import { tabMeta } from "../App.jsx";
import { ENERGY } from "../resources.js";
import { questApps, questDoor, questFor } from "../questFilter.js";
import { IconImg } from "../IconImg.jsx";
import BossTake from "./BossTake.jsx";
import ProgressPanel from "./ProgressPanel.jsx";
import { inPlay } from "../playApp.js";
import SkillZPanel from "../skillz/SkillZPanel.jsx";

const SCOPES = [
  ["daily", "Today", "Resets at midnight."],
  ["weekly", "This week", "Resets Monday."],
  ["once", "Milestones", "Once each, ever — this is the on-ramp."],
];

function Bar({ done, target }) {
  const pct = Math.min(100, Math.round((done / Math.max(1, target)) * 100));
  return (
    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
      <div className="h-full rounded-full bg-mcz-gold transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}

function Quest({ q, onClaim, busy, door }) {
  const done = q.done >= q.target;
  return (
    <div className={`rounded-xl border p-3 ${q.claimed
      ? "border-emerald-400/25 bg-emerald-400/[0.04]"
      : done ? "border-mcz-gold/40 bg-mcz-gold/[0.05]"
             : "border-white/[0.08] bg-white/[0.02]"}`}>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="text-[13px] font-semibold text-white">{q.title}</span>
        {/* The gain, up front — green plus, resource emoji, never a bare
            number. A quest whose reward you learn by finishing it is the same
            failure as a price you learn by paying it. */}
        <span className="text-[11px] font-semibold text-emerald-300">
          +{q.energy} {ENERGY}
        </span>
        {q.energy !== q.base_energy && (
          <span className="text-[10px] text-mcz-gold">streak bonus on {q.base_energy}</span>
        )}
        <span className="ml-auto text-[11px] tabular-nums text-white/60">
          {Math.min(q.done, q.target)}/{q.target}
        </span>
      </div>

      <p className="mt-1 text-[11px] leading-relaxed text-white/55">{q.what}</p>
      <p className="mt-0.5 text-[11px] italic leading-relaxed text-white/50">{q.why}</p>
      <Bar done={q.done} target={q.target} />

      <div className="mt-2 flex flex-wrap items-center gap-2">
        {q.claimed ? (
          <span className="flex items-center gap-1 text-[11px] text-emerald-300">
            <Check size={12} /> Claimed
          </span>
        ) : q.capped ? (
          // Not a disabled button. The Energy isn't lost, it's deferred, and
          // saying that is the difference between a limit and a punishment.
          <span className="flex items-center gap-1 text-[11px] text-mcz-ember">
            <Lock size={12} /> Today's ceiling reached — this keeps until tomorrow
          </span>
        ) : q.claimable ? (
          <button className="neon-btn-primary !w-auto px-4 !py-1.5 text-xs"
                  onClick={() => onClaim(q)} disabled={busy}>
            {busy ? <Loader2 size={13} className="animate-spin" /> : <Zap size={13} />}
            {" "}Claim +{q.energy} {ENERGY}
          </button>
        ) : (
          // Every quest is a doorway. Landing on the control beats landing on
          // the tab and leaving somebody to hunt for it.
          <button className="pill !text-[11px] hover:!text-white"
                  onClick={() => goToSpot(door, q.target_anchor)}>
            Take me there →
          </button>
        )}
      </div>
    </div>
  );
}

export default function MimeZ() {
  const talk = useSay();
  const [board, setBoard] = useState(null);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(() => {
    api("/api/economy/questz/").then(setBoard).catch((e) => setMsg(e.message || "Couldn't load quests."));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function claim(q) {
    setBusy(q.id); setMsg("");
    try {
      const r = await api(`/api/economy/questz/${q.id}/claim/`, { method: "POST", body: {} });
      setBoard(r);
      setMsg(talk(P.mimez_claimed(r.energy, q.title)));
      celebrate("energy", Number(r.energy) || 0, { label: "quest done", sound: "quest_done" });
    } catch (e) {
      // The server's real reason, never a cheerful lie. A claim that quietly
      // fails while the screen says "done" is the worst bug class in this app.
      setMsg(e.message || "Couldn't claim that one.");
      load();
    } finally { setBusy(""); }
  }

  // One board for every app; ?for=rapz narrows it, and a coached take then opens RapZ rather than SingZ.
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const every = asList(board?.quests);
  const asked = new URLSearchParams(search).get("for") || "";
  const only = every.some((q) => questFor(q, asked)) ? asked : "";
  const quests = every.filter((q) => questFor(q, only));

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-4">
        <IconImg icon="mimez.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon sm:h-24 sm:w-24" />
        <div className="flex-1">
          <h2 className="sr-only">MimeZ</h2>
          <p className="text-sm text-white/60">Tell it without a word and get it scored.{inPlay() ? "" : ` Quests that pay ${ENERGY} are right below.`}</p>
          <span className="pill mt-1 inline-block">Teen-safe</span>
        </div>
      </header>

      <div data-tour="mimez-take"><BossTake appKey="mimez" /></div>
      <ProgressPanel appKey="mimez" />

      {/* The Play app has the coach and not the quests: most of them finish in apps it does not have. */}
      {!inPlay() && (<>
      <h3 className="font-display text-xl font-extrabold text-white">🗺️ QuestZ</h3>
      {/* Why quests exist at all, in the member's terms. Served by the API so
          this screen and the economy can't tell different stories. */}
      {board?.note && (
        <p className="rounded-lg border border-mcz-cyan/20 bg-mcz-cyan/[0.04] px-3 py-2 text-[12px] leading-relaxed text-white/70">
          {board.note}
        </p>
      )}

      {msg && <p className="rounded-lg bg-white/5 px-3 py-2 text-sm text-mcz-gold">{msg}</p>}

      {board && (
        <div className="re-card flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px]">
          <span className="flex items-center gap-1.5 text-white/70">
            <Flame size={14} className={board.streak_days ? "text-mcz-ember" : "text-white/25"} />
            {board.streak_days
              ? <>{board.streak_days}-day streak · dailies pay ×{board.streak_multiplier}</>
              : <>No streak yet — claim a daily to start one</>}
          </span>
          {board.next_streak_step && (
            <span className="text-white/55">
              {board.next_streak_step - board.streak_days} more day
              {board.next_streak_step - board.streak_days === 1 ? "" : "s"} for the next step
            </span>
          )}
          <span className="ml-auto text-white/60">
            {board.minted_today}/{board.daily_cap} {ENERGY} claimed today
          </span>
        </div>
      )}

      {board === null && !msg ? (
        <p className="flex items-center gap-2 text-white/50">
          <Loader2 className="animate-spin" size={16} /> Loading quests…
        </p>
      ) : (
        <>
        {every.length > 0 && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quests by app" data-tour="questz-filter">
            {["", ...questApps(every, only)].map((k) => (
              <button key={k} type="button" aria-pressed={only === k} onClick={() => navigate(k ? `${pathname}?for=${k}` : pathname, { replace: true })}
                      className={`pill ${only === k ? "text-mcz-cyan ring-1 ring-mcz-cyan" : ""}`}>{k ? tabMeta(k)?.label || k : "All quests"}</button>
            ))}
          </div>
        )}
        {SCOPES.map(([scope, label, note]) => {
          const rows = quests.filter((q) => q.scope === scope);
          if (!rows.length) return null;
          return (
            <div key={scope} className="space-y-2" data-tour={`questz-${scope}`}>
              <div className="flex items-baseline gap-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-widest text-white/60">
                  {label}
                </h3>
                <span className="text-[11px] text-white/30">{note}</span>
              </div>
              {rows.map((q) => (
                <Quest key={q.id} q={q} onClaim={claim} busy={busy === q.id} door={questDoor(q, only)} />
              ))}
            </div>
          );
        })}
        </>
      )}

      </>)}

      {/* The training tree MimeZ always had — lipsync, selfie and dance — kept
          because one of the dailies sends you here to use it. */}
      <div data-tour="skillz-panel">
        <div data-tour="mimez-drills"><SkillZPanel basePath="/api/mimez" accent="#ff2bd1" /></div>
      </div>
    </div>
  );
}
