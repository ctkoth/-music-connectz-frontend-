// My lessons: the live ones I'm in, on either side, and the recorded ones I unlocked.
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../../api.js";
import { usd } from "../../beatStore.js";
import { handOff } from "../../handoff.js";
import { lengthText, sorted, stateLine, untilText, whenText } from "../../lessons.js";
import DateLink from "../DateLink.jsx";
import MemberName from "../../MemberName.jsx";
import { Failed, Refused, Reviews, useList } from "./bits.jsx";
import { PickTime, WAYS } from "./Live.jsx";
import { LessonCard } from "./Watch.jsx";

const link = (t) => (/^https?:\/\/\S+$/i.test(t) ? t : /^[\w-]+(\.[\w-]+)+\/\S*$/.test(t) ? `https://${t}` : "");

function Move({ b, meta, onDone, onClose }) {
  const [times, setTimes] = useState(null), [at, setAt] = useState(""), [err, setErr] = useState(null);
  useEffect(() => { api(`/api/lessonz/offers/${b.offer}/`).then((o) => setTimes(o.times)).catch(setErr); }, [b.offer]);
  return (
    <div className="space-y-3 rounded-xl border border-white/15 p-3">
      {times ? <PickTime times={times} value={at} onPick={setAt} lead={meta.lead_hours} furthest={meta.furthest_days} /> : !err && <Loader2 size={14} className="animate-spin" />}
      {err && <p role="alert" className="text-sm text-mcz-ember">{err.message}</p>}
      <div className="flex flex-wrap gap-3"><button type="button" className="re-btn !w-auto px-4" disabled={!at} onClick={() => onDone(at)}>Ask for this time · free</button><button type="button" className="py-1 text-sm text-white/60 underline" onClick={onClose}>Keep the old time</button></div>
    </div>
  );
}

function Booking({ b: first, meta, onChanged }) {
  const [b, setB] = useState(first), [open, setOpen] = useState(""), [text, setText] = useState(""), [err, setErr] = useState(null), [busy, setBusy] = useState(false);
  useEffect(() => setB(first), [first]);
  const can = (k) => b.can.includes(k), amt = usd(b.held_cents);
  const act = async (action, body = {}, ask = "") => {
    if (ask && !window.confirm(ask)) return;
    setBusy(true); setErr(null);
    try { setB(await api(`/api/lessonz/bookings/${b.id}/${action}/`, { method: "POST", body })); setOpen(""); setText(""); onChanged(); } catch (e) { setErr(e); } finally { setBusy(false); }
  };
  const show = (k, start = "") => { setText(start); setOpen(open === k ? "" : k); };
  const btn = "re-btn !w-auto px-4", soft = "min-h-[40px] text-sm text-white/65 underline hover:text-white";
  const [way] = WAYS[b.method] || ["Online"], url = link(b.where);
  const soon = b.status === "accepted" && !b.over;
  return (
    <li className="space-y-3 py-4">
      <div className="space-y-1">
        <p className="break-words font-semibold leading-snug">{b.offer_title}</p>
        <p className="text-sm text-white/70">{b.starts_at ? <><DateLink day={b.starts_at}>{whenText(b.starts_at)}</DateLink>{soon && <span className="text-mcz-gold"> · {untilText(b.starts_at, b.ends_at)}</span>}</> : "No time set"} · {lengthText(b.minutes)} · {way}</p>
        <p className="text-sm text-white/70">{b.teacher ? "Student" : "Teacher"}: <MemberName username={b.with} /></p>
        <p className="text-sm text-white/85">{stateLine(b, usd)}</p>
        {b.note && <p className="break-words text-sm text-white/65">“{b.note}”</p>}
        {b.problem && <p className="break-words text-sm text-mcz-ember">What went wrong: {b.problem}</p>}
        {b.where && <p className="break-words text-sm">Where: {url ? <a className="re-link" href={url} target="_blank" rel="noopener noreferrer nofollow">{b.where}</a> : b.where}</p>}
        {soon && !b.where && b.method !== "callz" && <p className="text-xs text-white/60">{b.teacher ? "They don't know where it is yet. Add it below." : "The teacher hasn't said where yet. Message them if it's close."}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {can("accept") && <><button type="button" className="neon-btn-primary !w-auto px-5" disabled={busy} onClick={() => show("accept", b.where)}>Say yes</button><button type="button" className={soft} disabled={busy} onClick={() => act("decline", {}, `Say no? Their ${amt} goes back to them.`)}>Say no</button></>}
        {can("paid") && <button type="button" className="neon-btn-primary !w-auto px-5" disabled={busy} onClick={() => act("paid", {}, `Pay @${b.with} ${amt} now?`)}>It went well, pay them</button>}
        {can("problem") && <button type="button" className={soft} onClick={() => show("problem")}>Something went wrong</button>}
        {soon && b.method === "callz" && <button type="button" className={btn} onClick={() => handOff("callz", "callz-who", { username: b.with })}>Call on CallZ · free during the lesson</button>}
        {(soon || b.status === "requested") && <button type="button" className={soft} onClick={() => handOff("messagez", "messagez-compose", { people: [b.with] })}>Message</button>}
        {can("where") && <button type="button" className={soft} onClick={() => show("where", b.where)}>{b.where ? "Change where" : "Say where"}</button>}
        {can("move") && <button type="button" className={soft} onClick={() => show("move")}>Change the time</button>}
        {can("notes") && (b.over || b.status === "completed") && <button type="button" className={soft} onClick={() => show("notes", b.lesson_notes)}>{b.lesson_notes ? "Edit the notes" : "Write notes for them"}</button>}
        {can("complete") && <button type="button" className={btn} onClick={() => act("complete", {}, `Mark it done? @${b.with} is charged $${b.agreed_total} now.`)}>Done, charge ${b.agreed_total}</button>}
        {can("refund") && <button type="button" className={soft} onClick={() => act("refund", {}, `Give @${b.with} their ${amt} back? You won't be paid for this lesson.`)}>Give the money back</button>}
        {can("cancel") && <button type="button" className={soft} disabled={busy} onClick={() => act("cancel", {}, b.teacher ? `Cancel it? Their ${amt} goes back to them.` : b.cancel_pays_teacher ? `It's less than a day away, so the teacher keeps your ${amt}. Cancel anyway?` : `Cancel it? Your ${amt} comes back.`)}>Cancel{b.cancel_pays_teacher ? <span className="text-mcz-ember"> · −{amt}</span> : ""}</button>}
        {b.money === "paid" && b.status === "completed" && !b.teacher && <button type="button" className={soft} onClick={() => show("review")}>Review it</button>}
      </div>
      {(open === "accept" || open === "where") && (
        <div className="space-y-2">
          <input className="neon-input w-full" maxLength={300} autoFocus aria-label="Where" placeholder={b.method === "in_person" ? "Address" : b.method === "callz" ? "Anything they need to know (optional)" : "Link to the video call"} value={text} onChange={(e) => setText(e.target.value)} />
          <p className="text-xs text-white/60">Only @{b.with} sees this.{open === "accept" && b.method !== "callz" ? " You can add it later." : ""}</p>
          <button type="button" className={btn} disabled={busy} onClick={() => act(open, { where: text })}>{open === "accept" ? "Yes, it's on" : "Save"}</button>
        </div>
      )}
      {open === "problem" && (
        <div className="space-y-2">
          <textarea className="neon-input w-full" rows={2} maxLength={500} autoFocus aria-label="What went wrong" placeholder="What happened?" value={text} onChange={(e) => setText(e.target.value)} />
          <p className="text-xs text-white/60">Your {amt} stays on hold. The teacher can give it back, or we look at it and decide.</p>
          <button type="button" className={btn} disabled={busy || text.trim().length < 10} onClick={() => act("problem", { problem: text })}>Hold the money</button>
        </div>
      )}
      {open === "notes" && <div className="space-y-2"><textarea className="neon-input w-full" rows={5} maxLength={4000} autoFocus aria-label="Notes for the student" placeholder="What you covered, and what to practise before next time" value={text} onChange={(e) => setText(e.target.value)} /><button type="button" className={btn} disabled={busy} onClick={() => act("notes", { notes: text })}>Send the notes · free</button></div>}
      {open === "move" && <Move b={b} meta={meta} onClose={() => setOpen("")} onDone={(at) => act("move", { starts_at: at })} />}
      {open === "review" && <Reviews of={b.ref} />}
      {b.lesson_notes && open !== "notes" && (
        <details className="text-sm" open={!b.teacher}><summary className="cursor-pointer py-1 text-white/75">Notes from the lesson</summary><p className="whitespace-pre-line break-words text-white/80">{b.lesson_notes}</p>
          {!b.teacher && <button type="button" className="re-link py-1" onClick={() => handOff("journalz", "journalz-composer", { title: b.offer_title, description: b.lesson_notes })}>Keep in JournalZ</button>}</details>
      )}
      <Refused err={err} />
    </li>
  );
}

export default function Mine({ meta, data, err, load, onOpen, onFind }) {
  const bought = useList("/api/lessonz/posts/?bought=1"), [side, setSide] = useState("");
  const rows = data ? sorted([...data.as_student, ...data.as_teacher]) : [], both = data?.as_student.length > 0 && data?.as_teacher.length > 0;
  const shown = rows.filter((b) => !side || (side === "teach") === b.teacher), nothing = data && !rows.length && bought.rows && !bought.rows.length;
  return (
    <div className="space-y-6">
      {err && <Failed err={err} onAgain={load} />}
      {!data && !err && <p className="text-sm text-white/60"><Loader2 size={14} className="mr-1 inline animate-spin" />Loading…</p>}
      {both && <div className="flex gap-4 text-sm" role="group" aria-label="Which lessons">{[["", "All"], ["learn", "I'm learning"], ["teach", "I'm teaching"]].map(([k, l]) => <button key={k} type="button" aria-pressed={side === k} className={`min-h-[40px] ${side === k ? "font-semibold text-white underline decoration-mcz-gold decoration-2 underline-offset-8" : "text-white/65"}`} onClick={() => setSide(k)}>{l}</button>)}</div>}
      {shown.length > 0 && <ul className="divide-y divide-white/10 border-y border-white/10">{shown.map((b) => <Booking key={b.id} b={b} meta={meta} onChanged={load} />)}</ul>}
      {bought.err && <Failed err={bought.err} onAgain={bought.load} />}
      {bought.rows?.length > 0 && <section className="space-y-3"><h3 className="font-semibold">Recorded lessons you have</h3><div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3">{bought.rows.map((p) => <LessonCard key={p.id} p={p} skill={meta.skills.find((s) => s.key === p.skill)} onOpen={onOpen} />)}</div></section>}
      {nothing && <p className="text-sm text-white/70">Nothing here yet. <button type="button" className="re-link" onClick={onFind}>Find a lesson</button></p>}
    </div>
  );
}
