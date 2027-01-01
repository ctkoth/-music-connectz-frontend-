// One posting, open. Somebody else's: answer it. Your own: the people who answered, and picking.
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../../api.js";
import { handOff } from "../../handoff.js";
import MemberName from "../../MemberName.jsx";
import { ANSWERED, answersText, formFrom } from "../../opportunities.js";
import { RatingNumber } from "../Rating.jsx";
import SendTo from "../SendTo.jsx";
import { Failed, ShareLink } from "../lessonz/bits.jsx";
import { Facts, Pay } from "./Card.jsx";
import PostForm from "./PostForm.jsx";

const URL = "/api/economy/opportunitiez/open/";
const soft = "min-h-[40px] text-sm text-white/70 underline disabled:opacity-40";
const write = (who) => handOff("messagez", "messagez-compose", { people: [who] });
const collab = (who, title) => handOff("collabz", "collabz-start", { partner: who, title });

function Answer({ o, meta, onDone }) {
  const [note, setNote] = useState(""), [item, setItem] = useState(""), [posts, setPosts] = useState([]), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { api("/api/economy/postz/?mine=1").then((d) => setPosts((d.posts || []).filter((p) => p.visibility !== "private" && !p.anonymous))).catch(() => {}); }, []);
  const send = async () => {
    setBusy(true); setErr("");
    try { onDone(await api(`${URL}${o.id}/answer/`, { method: "POST", body: { note: note.trim(), item } })); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  return (
    <section className="space-y-3 border-t border-white/15 pt-5" aria-label="Answer">
      <h4 className="font-display text-xl font-bold">Can you do it?</h4>
      <label className="block space-y-1 text-sm text-white/80"><span>Why you? A sentence or two</span><textarea className="neon-input w-full" rows={4} maxLength={meta.note_max} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      {posts.length > 0 ? (
        <label className="block space-y-1 text-sm text-white/80"><span>Show them something you made</span>
          <select className="neon-input w-full" data-nomemo="true" value={item} onChange={(e) => setItem(e.target.value)}><option value="">Nothing for now</option>{posts.map((p) => <option key={p.id} value={`post:${p.id}`}>{p.title || "Untitled"}</option>)}</select>
        </label>
      ) : <p className="text-xs text-white/65">Post something you made on PostZ and you can show it here.</p>}
      <button type="button" className="neon-btn-primary !w-full sm:!w-auto sm:px-10" disabled={busy || note.trim().length < meta.note_min} onClick={send}>I can do it · free</button>
      <p className="text-xs text-white/60">They see your name, these words and your coach score or ratings for this skill, if you have them.</p>
      {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
    </section>
  );
}

function Person({ a, o, busy, onPick }) {
  const chosen = a.status === "chosen", waiting = a.status === "sent" || a.status === "short";
  return (
    <li className={`space-y-2 py-4 ${a.status === "no" ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between gap-4">
        <p className="min-w-0 break-words"><MemberName username={a.by} /> {chosen && <span className="text-sm text-emerald-300">Chosen</span>}{a.status === "short" && <span className="text-sm text-mcz-gold">Shortlisted</span>}{a.status === "no" && <span className="text-sm text-white/65">Passed</span>}</p>
        {a.standing ? <span className="shrink-0 text-right"><RatingNumber value={a.standing.rating} /><span className="block text-xs text-white/60">{a.standing.why}</span></span> : <span className="shrink-0 text-xs text-white/60">Not rated yet</span>}
      </div>
      <p className="whitespace-pre-line break-words text-sm text-white/80">{a.note}</p>
      {a.work && <a className="re-link inline-block py-1 text-sm" href={a.work.path} target="_blank" rel="noopener noreferrer">▶ {a.work.title}</a>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {chosen ? <button type="button" className="neon-btn-primary !w-auto px-5" onClick={() => collab(a.by, o.title)}>Start the collab</button>
          : <button type="button" className="neon-btn-primary !w-auto px-5" disabled={busy} onClick={() => onPick(a, "choose")}>Choose</button>}
        <button type="button" className={soft} onClick={() => write(a.by)}>Message · free</button>
        {a.status === "sent" && <button type="button" className={soft} disabled={busy} onClick={() => onPick(a, "short")}>Shortlist</button>}
        {waiting && <button type="button" className={soft} disabled={busy} onClick={() => onPick(a, "no")}>Pass</button>}
        {!waiting && <button type="button" className={soft} disabled={busy} onClick={() => onPick(a, "undo")}>Undo</button>}
      </div>
    </li>
  );
}

export default function Job({ id, meta, onBack, onChange }) {
  const [o, setO] = useState(null), [err, setErr] = useState(null), [busy, setBusy] = useState(false), [edit, setEdit] = useState(false), [said, setSaid] = useState("");
  const load = () => api(`${URL}${id}/`).then((d) => { setO(d); setErr(null); }).catch(setErr);
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const run = async (fn, words) => { setBusy(true); setErr(null); setSaid(""); try { const d = await fn(); if (d?.id) setO(d); setSaid(words || ""); onChange(); return true; } catch (e) { setErr(e); return false; } finally { setBusy(false); } };
  const patch = (body, words) => run(() => api(`${URL}${id}/`, { method: "PATCH", body }), words);
  const pick = (a, how) => run(() => api(`${URL}${id}/people/${a.id}/`, { method: "POST", body: { do: how } }), { choose: `@${a.by} has been told. Agree the money in CollabZ next.`, short: `@${a.by} has been told.` }[how]);
  const back = <button type="button" className="re-link py-2 text-sm" onClick={onBack}>← Back</button>;
  if (!o) return <div className="space-y-3">{back}{err ? <Failed err={err} onAgain={load} /> : <p className="text-sm text-white/60"><Loader2 size={14} className="mr-1 inline animate-spin" />Loading…</p>}</div>;
  if (edit) return <PostForm meta={meta} id={o.id} start={formFrom(o)} locked={o.answers > 0} onBack={() => setEdit(false)} onDone={(d) => { setO(d); setEdit(false); setSaid("Saved."); onChange(); }} />;
  const mine = o.my_answer, live = mine && mine.status !== "back";
  return (
    <article className="space-y-5">
      {back}
      <header className="space-y-2">
        <h3 className="break-words font-display text-3xl font-extrabold leading-tight">{o.title}</h3>
        <p><Pay o={o} big /></p>
        <p className="break-words text-sm text-white/75"><Facts o={o} /></p>
        <p className="text-sm text-white/65">From <MemberName username={o.by} /></p>
      </header>
      {o.about && <p className="max-w-prose whitespace-pre-line break-words text-white/85">{o.about}</p>}
      {said && <p role="status" className="text-sm text-emerald-300">{said}</p>}
      {err && <p role="alert" className="text-sm text-mcz-ember">{err.message}</p>}
      {o.mine ? (
        <>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <button type="button" className={soft} onClick={() => setEdit(true)}>Change it</button>
            {o.up ? <button type="button" className={soft} disabled={busy} onClick={() => patch({ do: "close" }, "It's down. Nothing is lost.")}>Close it</button>
              : o.status !== "filled" && <button type="button" className={soft} disabled={busy} onClick={() => patch({ do: "open" }, "It's up again.")}>Put it up again · free</button>}
            <button type="button" className={soft} disabled={busy} onClick={async () => { if (window.confirm(`Delete "${o.title}"? The answers go with it.`) && await run(() => api(`${URL}${id}/`, { method: "DELETE" }))) onBack(); }}>Delete</button>
          </div>
          <section className="space-y-1 border-t border-white/15 pt-5" aria-label="Who answered">
            <h4 className="font-display text-xl font-bold">{answersText(o.answers)}</h4>
            {o.people.length ? <ul className="divide-y divide-white/15">{o.people.map((a) => <Person key={a.id} a={a} o={o} busy={busy} onPick={pick} />)}</ul>
              : <p className="text-sm text-white/70">{o.up ? "Nobody yet. Share it where the right people are." : "Nobody answered this one."}</p>}
          </section>
          {o.people.length > 0 && <p className="text-xs text-white/60">{meta.money_note}</p>}
        </>
      ) : live ? (
        <section className="space-y-2 border-t border-white/15 pt-5">
          <h4 className="font-display text-xl font-bold">{ANSWERED[mine.status]}</h4>
          <p className="whitespace-pre-line break-words text-sm text-white/75">{mine.note}</p>
          {["short", "chosen"].includes(mine.status) && <button type="button" className="neon-btn-primary !w-auto px-5" onClick={() => write(o.by)}>Message @{o.by} · free</button>}
          {mine.status !== "chosen" && <button type="button" className={`${soft} block`} disabled={busy} onClick={() => run(() => api(`${URL}${id}/answer/`, { method: "DELETE" }), "Taken back.").then((ok) => ok && load())}>Take it back</button>}
        </section>
      ) : o.up ? <Answer o={o} meta={meta} onDone={(d) => { setO(d); setSaid("Sent. You'll get a bell if they pick you out."); onChange(); }} /> : <p className="text-white/70">{o.ended}.</p>}
      <div className="flex flex-wrap items-center gap-4 border-t border-white/15 pt-4">
        {o.up && <ShareLink path={o.path} title={o.title} />}
        {o.up && <SendTo from="opportunitiez" kind="text" item={{ title: o.title, item: `job:${o.id}`, text: o.title, link: `${window.location.origin}${o.path}` }} />}
        {!o.mine && <Report id={o.id} />}
      </div>
    </article>
  );
}

function Report({ id }) {
  const [said, setSaid] = useState("");
  const go = () => window.confirm("Report this posting to Music ConnectZ? Use it for a scam, abuse, or work that isn't what it says.") && api("/api/economy/report/", { method: "POST", body: { item: `job:${id}`, reason: "other" } }).then(() => setSaid("Reported. Thank you.")).catch((e) => setSaid(e.message));
  return said ? <span role="status" className="text-sm text-white/70">{said}</span> : <button type="button" className={soft} onClick={go}>Report</button>;
}
