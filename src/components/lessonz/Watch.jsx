// Recorded lessons: the shelf, and one lesson with its parts, player and price.
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, FileText, Image as ImageIcon, Loader2, Lock, Music2, Play } from "lucide-react";
import { api } from "../../api.js";
import { usd } from "../../beatStore.js";
import { lessonQuery, nextPart, startAt, watchText } from "../../lessons.js";
import MemberName from "../../MemberName.jsx";
import { Failed, Price, Refused, Reviews, ShareLink, Skills, Stars, chip, useList } from "./bits.jsx";

const ICON = { video: Play, audio: Music2, pdf: FileText, image: ImageIcon };
const KEEP = (id) => `mcz_lesson_${id}`;
const kept = (id) => { try { return JSON.parse(localStorage.getItem(KEEP(id)) || "null") || {}; } catch { return {}; } };
const keep = (id, v) => { try { localStorage.setItem(KEEP(id), JSON.stringify(v)); } catch { /* starts from the beginning next time */ } };

export function Cover({ url, skill, className = "" }) {
  const [bad, setBad] = useState(false);
  return url && !bad ? <img src={url} alt="" loading="lazy" onError={() => setBad(true)} className={`aspect-video w-full object-cover ${className}`} />
    : <div aria-hidden="true" className={`grid aspect-video w-full place-items-center bg-gradient-to-br from-mcz-gold/25 to-mcz-pink/20 text-5xl ${className}`}>{skill?.emoji || "🎓"}</div>;
}

export function LessonCard({ p, skill, onOpen }) {
  return (
    <button type="button" onClick={() => onOpen(p.id)} className="neon-frame flex min-w-0 flex-col overflow-hidden text-left transition hover:border-mcz-gold/60">
      <Cover url={p.cover} skill={skill} />
      <span className="flex min-w-0 flex-1 flex-col gap-1 p-3">
        <span className="line-clamp-2 font-semibold leading-snug">{p.title}</span>
        <span className="truncate text-xs text-white/60">@{p.teacher_username}{skill ? ` · ${skill.label}` : ""}</span>
        <span className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-1">
          <Stars r={p.reviews} />
          <span className="text-sm font-semibold">{p.unlocked ? <span className="text-emerald-300">{p.mine ? "Yours" : p.done_n ? `${p.done_n} of ${p.parts_n} done` : "Unlocked"}</span> : <Price cents={p.price_cents} />}</span>
        </span>
        <span className="text-xs text-white/55">{p.parts_n} part{p.parts_n === 1 ? "" : "s"}{p.seconds ? ` · ${watchText(p.seconds)}` : ""}{!p.unlocked && p.free_n && p.price_cents ? ` · ${p.free_n} free to try` : ""}</span>
      </span>
    </button>
  );
}

function Player({ part, onEnded, onAt, from, onStale }) {
  const el = useRef(null), tries = useRef(0);
  // A link is good for six hours; one left open overnight asks for a new one, once.
  const bad = () => { if (tries.current++ < 1) onStale(); };
  const p = { ref: el, src: part.url, controls: true, onEnded, onError: bad, preload: "metadata", className: "w-full",
              onLoadedMetadata: () => { if (from > 5 && el.current && from < el.current.duration - 5) el.current.currentTime = from; },
              onTimeUpdate: () => el.current && onAt(Math.floor(el.current.currentTime)) };
  if (part.kind === "video") return <video {...p} playsInline className="aspect-video w-full rounded-xl bg-black" />;
  if (part.kind === "audio") return <audio {...p} />;
  if (part.kind === "image") return <img src={part.url} alt={part.title || "A page of this lesson"} onError={bad} className="max-h-[70vh] w-full rounded-xl object-contain" />;
  return <a className="re-btn !w-auto px-5" href={part.url} target="_blank" rel="noreferrer">Open the PDF</a>;
}

export function Lesson({ id, skills, onBack, onChanged }) {
  const [p, setP] = useState(null), [err, setErr] = useState(null), [at, setAt] = useState(null), [no, setNo] = useState(null), [busy, setBusy] = useState(false), [saved] = useState(() => kept(id));
  const load = () => api(`/api/lessonz/posts/${id}/`).then((d) => { setP(d); setErr(null); return d; }).catch(setErr);
  useEffect(() => { load().then((d) => d && setAt(startAt(d.parts, saved.part)?.id ?? null)); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p) return <div className="space-y-3"><Back onBack={onBack} />{err ? <Failed err={err} onAgain={load} /> : <p className="text-sm text-white/60"><Loader2 size={14} className="mr-1 inline animate-spin" />Loading…</p>}</div>;
  const skill = skills.find((s) => s.key === p.skill), now = p.parts.find((x) => x.id === at && x.url);
  const done = async (part, on = true) => {
    if (part.done === on) return;
    setP((c) => ({ ...c, done_n: c.done_n + (on ? 1 : -1), parts: c.parts.map((x) => (x.id === part.id ? { ...x, done: on } : x)) }));
    try { await api(`/api/lessonz/parts/${part.id}/`, { method: "POST", body: { done: on } }); onChanged?.(); } catch { load(); }
  };
  const ended = (part) => { done(part); const n = nextPart(p.parts, part.id); if (n) setAt(n.id); };
  const unlock = async () => {
    setBusy(true); setNo(null);
    try {
      const d = await api(`/api/lessonz/posts/${p.id}/unlock/`, { method: "POST", body: { price_cents: p.price_cents } });
      setP(d); onChanged?.();
      if (!now) setAt(startAt(d.parts, null)?.id ?? null);
    } catch (e) { setNo(e); if (e.status === 409) load(); } finally { setBusy(false); }
  };
  return (
    <article className="space-y-5">
      <Back onBack={onBack} />
      {now ? <Player key={`${now.id}:${now.url}`} part={now} from={saved.part === now.id ? saved.at : 0} onStale={load} onEnded={() => ended(now)} onAt={(s) => keep(id, { part: now.id, at: s })} />
        : <Cover url={p.cover} skill={skill} className="rounded-xl" />}
      <header className="space-y-1">
        <h3 className="break-words font-display text-2xl font-extrabold leading-tight">{p.title}</h3>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/65"><span><MemberName username={p.teacher_username} /> · {skill?.label || p.skill} {p.rating_snapshot}/10</span><Stars r={p.reviews} />{p.is_active && p.visibility === "public" && <ShareLink path={`/l/c${p.id}`} title={p.title} />}</p>
        {p.mine && !p.is_active && <p className="text-sm text-mcz-ember">Only you can see this. It's a draft.</p>}
      </header>
      {!p.unlocked && (
        <div className="space-y-2 rounded-xl border border-mcz-gold/40 bg-mcz-gold/5 p-4">
          <button type="button" className="neon-btn-primary !w-full sm:!w-auto sm:px-8" disabled={busy} onClick={unlock}>{p.price_cents ? <>Unlock all {p.parts_n} parts · −{usd(p.price_cents)}</> : <>Start this lesson · free</>}</button>
          {p.price_cents > 0 && <p className="text-xs text-white/65">You pay once and keep it, even if the teacher takes it down.</p>}
          <Refused err={no} />
        </div>
      )}
      <ol className="divide-y divide-white/10 border-y border-white/10">
        {p.parts.map((x, i) => {
          const I = x.url ? ICON[x.kind] || Play : Lock;
          return (
            <li key={x.id} className={`flex items-center gap-2 ${x.id === at ? "bg-white/5" : ""}`}>
              <button type="button" disabled={!x.url} aria-current={x.id === at || undefined} onClick={() => setAt(x.id)} className="flex min-h-[52px] min-w-0 flex-1 items-center gap-3 px-2 text-left disabled:opacity-60">
                <I size={17} className={x.id === at ? "shrink-0 text-mcz-gold" : "shrink-0 text-white/60"} />
                <span className="min-w-0 flex-1 break-words text-sm">{i + 1}. {x.title || { video: "Video", audio: "Recording", pdf: "Pages", image: "Picture" }[x.kind]}</span>
                <span className="shrink-0 text-xs text-white/55">{x.free && !p.unlocked && <span className="mr-2 text-emerald-300">Free</span>}{watchText(x.seconds)}</span>
              </button>
              {x.url && p.unlocked && !p.mine && <button type="button" aria-pressed={x.done} aria-label={x.done ? "Done. Press to undo" : "Mark as done"} onClick={() => done(x, !x.done)} className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${x.done ? "text-emerald-300" : "text-white/35 hover:text-white"}`}><Check size={18} /></button>}
            </li>
          );
        })}
      </ol>
      {p.description && <p className="whitespace-pre-line break-words text-sm text-white/75">{p.description}</p>}
      <Reviews key={String(p.unlocked)} of={`post:${p.id}`} onSaid={(r) => { setP((c) => ({ ...c, reviews: r })); onChanged?.(); }} />
    </article>
  );
}
export const Back = ({ onBack, children = "Back" }) => <button type="button" className="inline-flex min-h-[40px] items-center gap-1 text-sm text-white/70 hover:text-white" onClick={onBack}><ArrowLeft size={16} />{children}</button>;

export default function Watch({ skills, onOpen, onTeach }) {
  const [f, setF] = useState({ q: "", sort: "", skill: "" });
  const { rows, err, load } = useList(`/api/lessonz/posts/${lessonQuery(f)}`);
  const set = (k, v) => setF((c) => ({ ...c, [k]: v }));
  const all = !f.q && !f.skill;
  return (
    <div className="space-y-4">
      <input type="search" className="neon-input w-full" placeholder="What do you want to learn?" aria-label="Search recorded lessons" value={f.q} onChange={(e) => set("q", e.target.value)} />
      <Skills skills={skills} value={f.skill} onPick={(v) => set("skill", v)} />
      <div className="flex gap-2 overflow-x-auto" role="group" aria-label="Order">{[["", "Newest"], ["rated", "Best reviewed"], ["price", "Lowest price"]].map(([k, l]) => <button key={k} type="button" className={chip(f.sort === k)} aria-pressed={f.sort === k} onClick={() => set("sort", k)}>{l}</button>)}</div>
      {err && <Failed err={err} onAgain={load} />}
      {!rows && !err && <p className="text-sm text-white/60"><Loader2 size={14} className="mr-1 inline animate-spin" />Loading…</p>}
      {rows && !rows.length && <p className="text-sm text-white/70">{all ? "No recorded lessons yet. " : "Nothing matches that. "}{all ? <button type="button" className="re-link" onClick={onTeach}>Be the first to post one</button> : <button type="button" className="re-link" onClick={() => setF({ q: "", skill: "", sort: "" })}>Show all of them</button>}</p>}
      {rows && <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3">{rows.map((p) => <LessonCard key={p.id} p={p} skill={skills.find((s) => s.key === p.skill)} onOpen={onOpen} />)}</div>}
    </div>
  );
}
