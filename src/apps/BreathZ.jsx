import { useEffect, useRef, useState } from "react";
import { Loader2, Square } from "lucide-react";
import { api } from "../api.js";
import { goToSpot } from "../goto.js";
import { IconImg } from "../IconImg.jsx";
import { RatingRow } from "../components/Rating.jsx";
import { PHASE_WORD, planFor, totalSeconds } from "../breathPlan.js";
import { BUZZ, playCues } from "../breathCues.js";
import { lastDays, ownProblem, ownSeconds, when } from "../breathDays.js";
import { holdScreen } from "../recorder.js";
import BreathTest from "../components/BreathTest.jsx";

const kept = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v === "1"; } catch { return d; } };
const canBuzz = () => typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
const HOURS = Array.from({ length: 24 }, (_, h) => [h, h === 0 ? "12 am" : h < 12 ? `${h} am` : h === 12 ? "12 pm" : `${h - 12} pm`]);

/** A pattern of the member's own. */
function OwnPattern({ d, onSaved }) {
  const [o, setO] = useState({ name: "", in: 4, hold: 0, out: 6, rest: 0, rounds: 8 }), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const full = d.own_limit != null && d.own.length >= d.own_limit, why = ownProblem(o, d.own_min_seconds);
  const box = (k, label, lo, hi) => <label className="text-xs text-white/70">{label}<input type="number" min={lo} max={hi} className="neon-input mt-0.5 !w-20" value={o[k]} onChange={(e) => setO({ ...o, [k]: e.target.value === "" ? "" : Number(e.target.value) })} /></label>;
  const save = async () => { setBusy(true); setErr(""); try { onSaved(await api("/api/economy/breathz/patterns/", { method: "POST", body: o })); setO({ ...o, name: "" }); } catch (e) { setErr(e.message); } setBusy(false); };
  return (
    <details className="rounded-xl border border-white/10 p-3 text-sm" data-tour="breathz-own">
      <summary className="cursor-pointer font-semibold">Make your own pattern <span className="font-normal text-white/60">· free · {d.own_limit == null ? `${d.own.length} kept` : `${d.own.length} of ${d.own_limit} kept`}{d.own_next ? ` · ${d.own_next}` : ""}</span></summary>
      {full ? <p className="mt-2 text-xs text-white/70">Your plan keeps {d.own_limit}. Every one you have stays; delete one to make another.</p> : (
        <div className="mt-2 space-y-2">
          <input className="neon-input" maxLength={30} placeholder="Its name" aria-label="Pattern name" value={o.name} onChange={(e) => setO({ ...o, name: e.target.value })} />
          <div className="flex flex-wrap gap-3">{box("in", "In (s)", 1, 20)}{box("hold", "Hold (s)", 0, 20)}{box("out", "Out (s)", 1, 40)}{box("rest", "Hold (s)", 0, 20)}{box("rounds", "Rounds", 1, 40)}</div>
          <div className="flex flex-wrap items-center gap-3"><button className="re-btn !w-auto px-4" disabled={busy || !!why} onClick={save}>Keep it · free</button><span className="text-xs text-white/60">{o.name.trim() && why ? why : `Lasts ${ownSeconds(o) || 0} seconds`}</span></div>
          {err && <p role="alert" className="text-xs text-mcz-ember">{err}</p>}
        </div>
      )}
    </details>
  );
}

// BreathZ — breath training. Free, because a member who can fix a weakness for
// nothing should be told so, and Breath is the score nothing in the app used to help
// with ("your breath runs out" and then a drill list with no breathing in it).
//
// What it will not do, said on the screen: a timer cannot measure a breath. A
// session earns XP and a streak for turning up and never moves a rating — the
// measurement is the coach's Breath score on the member's takes, shown here beside
// the practice. Patterns, what each is for and why, the minimum that counts and the
// daily number that earn XP are all the server's (/api/economy/breathz/).
export default function BreathZ() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [pick, setPick] = useState(null);
  const [bpm, setBpm] = useState("");
  const [run, setRun] = useState(null);        // { plan, i, started }
  const [done, setDone] = useState(null);      // the server's answer for the session just finished
  const [busy, setBusy] = useState(false);
  const timer = useRef(null);

  const [sound, setSound] = useState(() => kept("mcz_breath_sound", true));
  const [buzz, setBuzz] = useState(() => kept("mcz_breath_buzz", true));
  const flip = (k, v, set) => { set(v); try { localStorage.setItem(k, v ? "1" : "0"); } catch { /* this visit only */ } };
  const quiet = useRef(() => {});                 // stops the sounds and lets the screen go
  const take = (r) => { setD(r); setPick((p) => ([...r.patterns, ...(r.own || [])].some((x) => x.key === p) ? p : r.patterns[0]?.key)); };
  const load = () => api("/api/economy/breathz/").then(take)
    .catch((e) => setErr(e.message));
  useEffect(() => { load(); return () => { clearInterval(timer.current); quiet.current(); }; }, []);

  const all = [...(d?.patterns || []), ...(d?.own || [])], pattern = all.find((p) => p.key === pick);
  const plan = pattern ? planFor(pattern, bpm) : [];

  const remind = (body) => api("/api/economy/breathz/reminder/", { method: "PUT", body }).then(take).catch((e) => setErr(e.message));

  function start() {
    setDone(null); setErr("");
    const started = performance.now() + 50, ends = [], hush = sound ? playCues(plan) : () => {}, dark = holdScreen();
    plan.reduce((t, p) => { ends.push(t + p.seconds); return t + p.seconds; }, 0);
    quiet.current = () => { hush(); dark(); if (canBuzz()) navigator.vibrate(0); quiet.current = () => {}; };
    // One clock for the picture, the sound and the buzz, so they can't drift apart over a session.
    let was = -1;
    const look = () => {
      const t = (performance.now() - started) / 1000, i = ends.findIndex((e) => t < e);
      if (i < 0) { clearInterval(timer.current); quiet.current(); finish(started); return; }
      if (i !== was) { was = i; if (buzz && canBuzz()) navigator.vibrate(BUZZ[plan[i].phase]); }
      setRun({ plan, i, left: Math.max(1, Math.ceil(Math.min(plan[i].seconds, ends[i] - t))) });
    };
    look(); timer.current = setInterval(look, 100);
  }
  function stop() { clearInterval(timer.current); quiet.current(); setRun(null); }

  async function finish(started) {
    setRun(null); setBusy(true);
    try {
      const r = await api("/api/economy/breathz/", { method: "POST", body: {
        pattern: pick, seconds: Math.round((performance.now() - started) / 1000), bpm: Number(bpm) || undefined } });
      setDone(r); load();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }

  const now = run && run.plan[run.i];
  // The circle grows on the in-breath and shrinks on the out-breath over exactly the
  // step's length; a hold leaves it where it is.
  const scale = !now ? 0.6 : now.phase === "in" ? 1 : now.phase === "out" ? 0.55 : undefined;
  const b = d?.breath;

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-4">
        <IconImg icon="breathz.png" alt="BreathZ" className="h-16 w-16 rounded-2xl shadow-neon" />
        <div>
          <h2 className="font-display text-3xl font-extrabold text-mcz-cyan">BreathZ</h2>
          <p className="text-sm text-white/60">Breath training for your next take. Free — always.</p>
        </div>
      </header>

      {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
      {!d && !err && <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p>}

      {d && (
        <>
          <p className="rounded-lg bg-white/5 px-3 py-2 text-[12px] text-white/65">{d.caveat}</p>

          {/* The measurement lives with the coach; this is the practice beside it. */}
          <div className="grid gap-2 sm:grid-cols-2">
            <RatingRow size="lg" value={b?.average} label="Your Breath score on takes"
                       detail={b?.average != null
                         ? (b.recent != null && b.earlier != null ? `Recent ${b.recent} · earlier ${b.earlier} · ${b.takes} takes` : `${b.takes} takes`)
                         : b?.why} />
            <RatingRow size="lg" value={d.streak} label="Day streak"
                       detail={`${d.counted_today} of ${d.counted_per_day} sessions counted today · ${d.xp} XP`} />
          </div>
          <button className="re-link text-[12px]" onClick={() => goToSpot("rapz", "rapz-progress")}>See my Breath history in the coach</button>

          <div className="neon-frame space-y-4 p-4" data-tour="breathz-pacer">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Pick a breathing pattern">
              {all.map((p) => (
                <button key={p.key} aria-pressed={pick === p.key} disabled={!!run} onClick={() => setPick(p.key)}
                        className={`rounded-full border px-3 py-1.5 text-sm transition ${pick === p.key
                          ? "border-mcz-cyan bg-mcz-cyan/15 text-white" : "border-white/15 text-white/70 hover:border-white/40"}`}>
                  {p.label}{p.id ? " ★" : ""}
                </button>
              ))}
            </div>

            {pattern && (
              <div className="space-y-1 text-sm">
                <p className="text-white/85">{pattern.what}</p>
                {pattern.why && <p className="text-[12px] text-white/55">Why: {pattern.why}</p>}
                {pattern.id && !run && <button className="re-link text-[12px]" onClick={() => { if (window.confirm(`Delete “${pattern.label}”? The sessions you did with it stay.`)) api(`/api/economy/breathz/patterns/${pattern.id}/`, { method: "DELETE" }).then(take).catch((e) => setErr(e.message)); }}>Delete this pattern</button>}
                <p className="text-[12px] text-white/60">
                  {pattern.rounds} rounds · about {totalSeconds(plan)}s · {pattern.xp} ⭐ XP when you finish (free)
                </p>
                {pattern.bpm_based && (
                  <label className="flex items-center gap-2 text-[12px] text-white/60">
                    Your tempo
                    <input type="number" min={40} max={220} className="neon-input !w-24" placeholder={String(pattern.bpm_default)}
                           value={bpm} disabled={!!run} onChange={(e) => setBpm(e.target.value)} />
                    BPM
                  </label>
                )}
              </div>
            )}

            <div className="flex flex-col items-center gap-3 py-2">
              <div className="flex h-44 w-44 items-center justify-center">
                <div className="h-44 w-44 rounded-full border-4 border-mcz-cyan/60 bg-mcz-cyan/10 shadow-neon"
                     style={{ transform: scale != null ? `scale(${scale})` : undefined,
                              transition: now ? `transform ${now.seconds}s linear` : "transform 0.4s ease" }} />
              </div>
              <p className="font-display text-2xl font-extrabold text-white" aria-live="polite">
                {now ? PHASE_WORD[now.phase] : busy ? "Logging…" : "Ready when you are"}
              </p>
              {now && <p className="font-display text-4xl font-extrabold tabular-nums text-mcz-cyan" aria-hidden="true">{run.left}</p>}
              {now && <p className="text-[12px] text-white/50">Round {now.round} of {pattern.rounds}</p>}
              <div className="flex flex-wrap justify-center gap-4 text-[12px] text-white/70">
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={sound} disabled={!!run} onChange={(e) => flip("mcz_breath_sound", e.target.checked, setSound)} /> Sound to follow with your eyes closed</label>
                {canBuzz() && <label className="flex items-center gap-1.5"><input type="checkbox" checked={buzz} disabled={!!run} onChange={(e) => flip("mcz_breath_buzz", e.target.checked, setBuzz)} /> Buzz in the hand</label>}
              </div>
              {run
                ? <button className="re-btn !w-auto px-5" onClick={stop}><Square size={14} /> Stop (nothing is logged)</button>
                : <button className="neon-btn-primary !w-auto px-6" disabled={!pattern || busy} onClick={start}>
                    {busy ? <Loader2 className="animate-spin" size={16} /> : null} Start
                  </button>}
            </div>

            {done && (
              <p className="rounded-lg bg-emerald-400/10 px-3 py-2 text-sm text-emerald-300">
                {done.counted ? `Done — +${done.xp_awarded} ⭐ XP, ${done.streak}-day streak.` : done.detail}
                {done.note ? ` ${done.note}` : ""}
              </p>
            )}
          </div>
          {d.own && <OwnPattern d={d} onSaved={(r) => { take(r); setPick(r.own.at(-1)?.key); }} />}
          {d.tests && <BreathTest tests={d.tests} note={d.test_note} onChange={take} />}
          {d.days && (
            <section className="neon-frame space-y-2 p-4 text-sm" data-tour="breathz-days">
              <h3 className="font-display text-lg font-bold">Your last 30 days</h3>
              <div className="grid grid-cols-10 gap-1" role="img" aria-label={`${d.days.length} of the last 30 days had a session`}>
                {lastDays(d.days, d.today).map((x) => <span key={x.day} title={`${when(`${x.day}T12:00:00`)}: ${x.n ? `${x.n} session${x.n === 1 ? "" : "s"}` : "none"}`} className={`flex h-7 items-center justify-center rounded text-[11px] ${x.n ? "bg-mcz-cyan/70 font-bold text-black" : "bg-white/10 text-white/35"}`}>{x.n || Number(x.day.slice(8))}</span>)}
              </div>
              <p className="text-xs text-white/60">{d.days.length ? `You breathed on ${d.days.length} of them, ${d.days.reduce((n, x) => n + x.n, 0)} sessions in all.` : "No session yet. The first one lights today."}</p>
            </section>
          )}
          {d.reminder && (
            <section className="re-card space-y-1.5 text-xs" data-tour="breathz-reminder">
              <label className="flex flex-wrap items-center gap-2 font-semibold text-white"><input type="checkbox" checked={d.reminder.on} onChange={(e) => remind({ on: e.target.checked })} /> Remind me to breathe <span className="text-emerald-300">· free</span>
                {d.reminder.on && <span className="font-normal text-white/70">at <select data-nomemo="true" className="neon-input mx-1 !w-auto" aria-label="Reminder hour" value={d.reminder.hour} onChange={(e) => remind({ hour: Number(e.target.value) })}>{HOURS.map(([h, l]) => <option key={h} value={h}>{l}</option>)}</select> your time</span>}
              </label>
              <p className="text-[11px] text-white/55">{d.reminder.note}</p>
            </section>
          )}
        </>
      )}
    </div>
  );
}
