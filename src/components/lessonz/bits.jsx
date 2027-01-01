// Small pieces the LessonZ screens share.
import { useEffect, useRef, useState } from "react";
import { Star } from "lucide-react";
import { api } from "../../api.js";
import { usd } from "../../beatStore.js";
import { handOff } from "../../handoff.js";
import AddMoney from "../AddMoney.jsx";
import MemberName from "../../MemberName.jsx";
import DateLink from "../DateLink.jsx";

export const chip = (on) => `min-h-[40px] shrink-0 rounded-full border px-4 text-sm transition ${on ? "border-mcz-gold bg-mcz-gold/15 text-white" : "border-white/20 text-white/75 hover:border-white/50"}`;

export const Stars = ({ r }) => (r ? (
  <span className="inline-flex items-center gap-1 text-sm font-semibold text-mcz-gold"><Star size={13} fill="currentColor" aria-hidden="true" />{r.score}<span className="font-normal text-white/60">({r.n})</span></span>
) : <span className="text-xs text-white/55">No reviews yet</span>);

/** The skills as taps, sideways on a phone. "" is all of them. */
export function Skills({ skills, value, onPick }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Skill">
      <button type="button" className={chip(!value)} aria-pressed={!value} onClick={() => onPick("")}>All</button>
      {skills.map((s) => <button key={s.key} type="button" className={chip(value === s.key)} aria-pressed={value === s.key} onClick={() => onPick(value === s.key ? "" : s.key)}>{s.emoji} {s.label}</button>)}
    </div>
  );
}

/** A list that asks again when what it was asked with changes, once the typing stops. A slow old answer never lands on a newer one. No path asks for nothing. */
export function useList(path) {
  const [rows, setRows] = useState(null), [err, setErr] = useState(null), turn = useRef(0);
  const load = () => {
    const mine = ++turn.current;
    return api(path).then((d) => { if (mine === turn.current) { setRows(d); setErr(null); } }).catch((e) => { if (mine === turn.current) setErr(e); });
  };
  useEffect(() => { if (!path) return undefined; const t = setTimeout(load, rows === null ? 0 : 300); return () => clearTimeout(t); }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  return { rows, setRows, err, load };
}

export function Failed({ err, onAgain }) {
  return <p role="alert" className="text-sm text-mcz-ember">{err.message || String(err)} <button type="button" className="re-link" onClick={onAgain}>Try again</button></p>;
}

/** What a refusal needs next: money to add when that is what was missing. */
export function Refused({ err }) {
  if (!err) return null;
  const short = err.data?.short_cents;
  return <div role="alert" className="space-y-2 text-sm text-mcz-ember"><p>{err.message}</p>{short > 0 && <AddMoney need={short} back="lesson" />}</div>;
}

/** What people who had it said, and a place to say so. */
export function Reviews({ of, onSaid }) {
  const [d, setD] = useState(null), [score, setScore] = useState(0), [text, setText] = useState(""), [err, setErr] = useState(null), [busy, setBusy] = useState(false);
  const load = () => api(`/api/lessonz/reviews/?ref=${of}`).then((r) => {
    setD(r); setErr(null);
    const m = r.reviews.find((x) => x.mine);
    if (m) { setScore(m.score); setText(m.text); }
  }).catch(setErr);
  useEffect(() => { load(); }, [of]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return err ? <Failed err={err} onAgain={load} /> : null;
  const mine = d.reviews.find((x) => x.mine);
  const send = async () => {
    setBusy(true); setErr(null);
    try { const r = await api("/api/lessonz/reviews/", { method: "POST", body: { ref: of, score, text } }); onSaid?.(r.summary); await load(); } catch (e) { setErr(e); } finally { setBusy(false); }
  };
  return (
    <section className="space-y-3" aria-label="Reviews">
      <h4 className="text-sm font-semibold">Reviews <Stars r={d.summary} /></h4>
      {d.can_review && (
        <div className="space-y-2 rounded-xl border border-white/15 p-3">
          <p className="text-sm text-white/80">{mine ? "Your review" : "How was it?"}</p>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Score from 1 to 10">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <button key={n} type="button" aria-pressed={score === n} onClick={() => setScore(n)} className={`h-10 w-10 rounded-lg border text-sm ${score === n ? "border-mcz-gold bg-mcz-gold/20 font-bold" : "border-white/20 text-white/75"}`}>{n}</button>)}
          </div>
          <textarea className="neon-input w-full" rows={2} maxLength={500} aria-label="A few words" placeholder="A few words for the next student (optional)" value={text} onChange={(e) => setText(e.target.value)} />
          <button type="button" className="re-btn !w-auto px-4" disabled={!score || busy} onClick={send}>{mine ? "Save my review" : "Post my review"} · free</button>
        </div>
      )}
      {err && <p role="alert" className="text-sm text-mcz-ember">{err.message}</p>}
      <ul className="space-y-2">{d.reviews.map((r) => (
        <li key={r.id} className="break-words text-sm text-white/75"><span className="font-semibold text-mcz-gold">{r.score}/10</span> <MemberName username={r.by} /> · <DateLink day={r.at} />{r.text && <p className="text-white/70">{r.text}</p>}</li>
      ))}</ul>
    </section>
  );
}

export const Price = ({ cents, free = "Free" }) => (cents ? <span className="text-mcz-ember">−{usd(cents)}</span> : <span className="text-emerald-300">{free}</span>);

/** Share a listing's own page. */
export function ShareLink({ path, title }) {
  const [said, setSaid] = useState("");
  const go = async () => {
    const url = `${window.location.origin}${path}`;
    try {
      if (navigator.share) { await navigator.share({ title, url }); return; }
      await navigator.clipboard.writeText(url); setSaid("Link copied");
    } catch (e) { if (e?.name !== "AbortError") setSaid(url); }
  };
  // The same thing as a card in a message (itemcards.py), worked out from its own page.
  const m = path.match(/^\/l\/c(\d+)$|^\/l\/(\d+)$|\?o=(\d+)$/), about = m && (m[1] ? `lesson:${m[1]}` : m[2] ? `offer:${m[2]}` : `job:${m[3]}`);
  return <span className="inline-flex gap-4"><button type="button" className="re-link py-1 text-sm" onClick={go}>{said || "Share"}</button>{about && <button type="button" className="re-link py-1 text-sm" onClick={() => handOff("messagez", "messagez-compose", { title, about })}>Send in a message</button>}</span>;
}
