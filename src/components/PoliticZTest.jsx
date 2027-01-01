import { useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { api } from "../api.js";
import { spotlight } from "../goto.js";

const URL = "/api/economy/politicz/test/";

function Match({ row, children }) {
  return (
    <li className="rounded-xl border border-white/10 bg-black/30 p-3">
      <p className="flex items-baseline justify-between gap-2 text-sm font-bold text-white">{row.label}<span className="text-mcz-cyan">{row.percent}%</span></p>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-mcz-cyan" style={{ width: `${row.percent}%` }} /></div>
      {row.about && <p className="mt-2 text-xs text-white/75">{row.about}</p>}
      <details className="mt-1.5 text-xs text-white/70">
        <summary className="cursor-pointer py-1">Why? Compared on {row.compared} statements</summary>
        {row.agree.length > 0 && <><p className="mt-1 font-semibold text-emerald-300">You lean the same way on</p><ul className="list-disc pl-5">{row.agree.map((t) => <li key={t}>{t}</li>)}</ul></>}
        {row.differ.length > 0 && <><p className="mt-1 font-semibold text-mcz-ember">You lean apart on</p><ul className="list-disc pl-5">{row.differ.map((t) => <li key={t}>{t}</li>)}</ul></>}
      </details>
      {children}
    </li>
  );
}

// The PoliticZ test, inside PoliticZ on ProfileZ. The statements, the scoring and the platforms are the server's (politicz_quiz.py).
// Answers live in this component and go once to be scored; nobody keeps them. No tracking call belongs in this file.
export default function PoliticZTest({ value, onPick }) {
  const [spec, setSpec] = useState(null);
  const [answers, setAnswers] = useState({});
  const [at, setAt] = useState(0);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [picked, setPicked] = useState("");

  async function start() {
    setBusy(true); setMsg("");
    try { setSpec(await api(URL, { auth: false })); } catch (e) { setMsg(e.message || "Couldn't load the test. Try again."); }
    setBusy(false);
  }
  async function finish(all) {
    setBusy(true); setMsg("");
    try { setResult(await api(URL, { method: "POST", auth: false, body: { answers: all } })); setPicked(""); }
    catch (e) { setMsg(e.message || "Couldn't score it. Your answers are still here, try again."); }
    setBusy(false);
  }
  const again = () => { setAnswers({}); setAt(0); setResult(null); setMsg(""); };
  const pick = (r) => { onPick(r.key); setPicked(r.label); };
  const error = msg && <p role="alert" className="text-xs text-mcz-ember">{msg}</p>;

  if (!spec) {
    return (
      <div className="mt-3 space-y-1" data-tour="politicz-test">
        <button type="button" className="re-btn !w-auto px-4" onClick={start} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" size={15} /> : "🗳️"} Find out where you stand
        </button>
        <p className="text-[11px] text-white/55">Free, and so is the whole result. About 4 minutes: abortion, religion, taxes, immigration, guns and more, then your platform in plain words. Your answers are scored and forgotten: not saved, not shown to anyone.</p>
        {error}
      </div>
    );
  }

  if (result) {
    const use = (r) => (value === r.key
      ? <p className="mt-2 text-xs text-emerald-300">This is your PoliticZ{picked === r.label ? ". Save your profile to keep it." : "."}</p>
      : <button type="button" className="re-btn mt-2 !w-auto px-3 !text-xs" onClick={() => pick(r)}>Use {r.label} as my PoliticZ</button>);
    return (
      <section className="neon-frame mt-3 space-y-3 p-4" data-tour="politicz-test" aria-label="Your PoliticZ test result">
        <p className="text-sm font-bold text-white">Your result <span className="font-normal text-white/60">({result.answered} of {result.of} answered)</span></p>
        {result.middle && <p className="text-sm text-white/80">Most of your answers sit in the middle, so no outlook or party stands out. That is a real answer.</p>}
        {result.platform.length > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-white/60">Your platform</p>
            <dl className="mt-1 divide-y divide-white/10 rounded-xl border border-white/10 bg-black/30 px-3">
              {result.platform.map((t) => (
                <div key={t.topic} className="py-2">
                  <dt className="text-xs font-bold text-mcz-cyan">{t.topic}</dt>
                  {t.wants.map((w) => <dd key={w.text} className="text-sm text-white/85">{w.text}{w.strong && <span className="text-xs text-white/55"> (strongly)</span>}</dd>)}
                  {t.undecided.map((u) => <dd key={u} className="text-xs text-white/55">Neutral on: {u}</dd>)}
                </div>
              ))}
            </dl>
          </div>
        )}
        {result.position && (
          <div>
            <p className="text-sm text-white/80">Left to right, you come out <strong className="text-white">{result.position.label}</strong>.</p>
            {use(result.position)}
          </div>
        )}
        {!result.middle && !result.outlooks.length && <p className="text-sm text-white/80">You mix outlooks: no single one is close to your answers. Your platform above says it better than a label.</p>}
        {result.outlooks.length > 0 && <><p className="text-xs font-semibold uppercase tracking-widest text-white/60">Closest outlooks</p>
          <ul className="space-y-2">{result.outlooks.map((r) => <Match key={r.key} row={r}>{r.can_declare && use(r)}</Match>)}</ul></>}
        {result.parties.length > 0 && <><p className="text-xs font-semibold uppercase tracking-widest text-white/60">US party platforms, closest first</p>
          <ul className="space-y-2">{result.parties.map((r) => <Match key={r.key} row={r} />)}</ul>
          <p className="text-[11px] text-white/55">{result.parties_source}</p></>}
        {picked && (
          <p role="status" className="text-xs text-emerald-300">{picked} is picked. It is private until you choose who may see it.{" "}
            <button type="button" className="re-link" onClick={() => spotlight("save")}>Go to Save →</button></p>
        )}
        <div className="flex flex-wrap gap-4">
          <button type="button" className="re-link inline-flex min-h-[44px] items-center gap-1 text-xs" onClick={again}><RotateCcw size={12} /> Start again</button>
          <button type="button" className="re-link min-h-[44px] text-xs" onClick={() => { again(); setSpec(null); }}>Close</button>
        </div>
      </section>
    );
  }

  const all = spec.statements;
  const q = all[at];
  const count = Object.keys(answers).length;
  const last = at === all.length - 1;
  const answer = (v) => {
    const next = { ...answers, [q.id]: v };
    setAnswers(next);
    if (!last) setAt(at + 1); else if (Object.keys(next).length >= spec.min_answers) finish(next);
  };
  return (
    <section className="neon-frame mt-3 space-y-3 p-4" data-tour="politicz-test" aria-label="PoliticZ test">
      {at === 0 && <p className="text-[11px] text-white/60">{spec.note}</p>}
      <p className="flex flex-wrap items-baseline justify-between gap-2"><span className="text-sm font-bold text-mcz-cyan">{q.topic}</span><span className="text-xs text-white/60">Statement {at + 1} of {all.length}</span></p>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-mcz-cyan transition-all" style={{ width: `${((at + 1) / all.length) * 100}%` }} /></div>
      <p className="min-h-[4.5rem] text-base font-semibold text-white" aria-live="polite">{q.text}</p>
      <div className="grid gap-2" role="group" aria-label="Your answer">
        {spec.choices.map((c) => (
          <button key={c.value} type="button" aria-pressed={answers[q.id] === c.value} disabled={busy} onClick={() => answer(c.value)}
            className={`min-h-[44px] rounded-xl border px-4 text-left text-sm ${answers[q.id] === c.value ? "border-mcz-cyan bg-mcz-cyan/15 text-white" : "border-white/15 bg-black/30 text-white/80 hover:bg-white/5"}`}>{c.label}</button>
        ))}
      </div>
      {error}
      <div className="flex flex-wrap items-center gap-4">
        {at > 0 && <button type="button" className="re-link min-h-[44px] text-xs" onClick={() => setAt(at - 1)}>← Back</button>}
        {!last && <button type="button" className="re-link min-h-[44px] text-xs" onClick={() => setAt(at + 1)}>Skip this one</button>}
        {count >= spec.min_answers
          ? <button type="button" className="neon-btn-primary !w-auto px-5" disabled={busy} onClick={() => finish(answers)}>{busy ? "Scoring…" : "See my result"}</button>
          : last && <span className="text-xs text-white/60">Answer {spec.min_answers - count} more to see a result.</span>}
        <button type="button" className="re-link ml-auto min-h-[44px] text-xs" onClick={() => { again(); setSpec(null); }}>Close</button>
      </div>
    </section>
  );
}
