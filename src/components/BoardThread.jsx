// One thread: what was asked, the replies, and everything a reader can do with each. Every rule is the server's (boardz.py).
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Bell, BellOff, Bookmark, BookmarkCheck, Loader2 } from "lucide-react";
import { api } from "../api.js";
import MemberName from "../MemberName.jsx";
import { dayLabel, messageTime } from "../chat.js";
import { nextVote, pollLeft, replyCount, threadUrl, withQuotes } from "../boardz.js";
import MediaGallery from "./MediaGallery.jsx";
import SendTo from "./SendTo.jsx";
import { Reply } from "./BoardCompose.jsx";

const T = "/api/economy/boardz/thread/", P = "/api/economy/boardz/post/";

/** Something made in another app, opening where it lives. */
export function AboutCard({ about }) {
  if (!about) return null;
  return (
    <a href={about.path} className="block rounded-xl border border-mcz-cyan/30 bg-mcz-cyan/[0.06] p-3 hover:bg-mcz-cyan/10">
      <span className="block text-xs text-white/60">{about.label}{about.by ? ` by @${about.by}` : ""}</span>
      <span className="block break-words font-semibold text-white">{about.title}</span>
    </a>
  );
}

export function Votes({ p, onVote }) {
  const arrow = (v, Icon, label) => (
    <button type="button" aria-label={label} aria-pressed={p.my_vote === v} disabled={p.mine} onClick={() => onVote(p, nextVote(p.my_vote, v))}
            className={`rounded-lg p-2 ${p.my_vote === v ? "text-mcz-cyan" : "text-white/55 hover:text-white"} disabled:opacity-30`}><Icon size={17} /></button>
  );
  return (
    <span className="inline-flex items-center" title={p.mine ? "You can't vote on your own post" : undefined}>
      {arrow(1, ArrowUp, "Useful")}<b className="min-w-[1.5rem] text-center text-sm tabular-nums">{p.score}</b>{arrow(-1, ArrowDown, "Not useful")}
    </span>
  );
}

function Poll({ poll, onVote }) {
  const top = Math.max(1, ...poll.options.map((o) => o.votes || 0));
  return (
    <div className="space-y-2">
      {poll.options.map((o, i) => (
        <button key={i} type="button" disabled={poll.closed} aria-pressed={poll.mine === i} onClick={() => onVote(i)}
                className={`relative block w-full overflow-hidden rounded-xl border px-3 py-2.5 text-left text-sm ${poll.mine === i ? "border-mcz-cyan" : "border-white/15 hover:border-white/35"}`}>
          {poll.shown && <span aria-hidden className="absolute inset-y-0 left-0 bg-mcz-cyan/15" style={{ width: `${(100 * o.votes) / top}%` }} />}
          <span className="relative flex justify-between gap-3"><span className="min-w-0 break-words">{poll.mine === i ? "✓ " : ""}{o.text}</span>{poll.shown && <b className="tabular-nums">{o.votes}</b>}</span>
        </button>
      ))}
      <p className="text-xs text-white/60">{poll.total === 1 ? "1 vote" : `${poll.total} votes`}. {pollLeft(poll.closes_at)}. {poll.note}</p>
    </div>
  );
}

export default function BoardThread({ id, spot = 0, meta, onBack }) {
  const [d, setD] = useState(null);
  const [msg, setMsg] = useState("");
  const [to, setTo] = useState(null);
  const [edit, setEdit] = useState(0);
  const [open, setOpen] = useState({});           // folded posts somebody opened
  const [menu, setMenu] = useState(0);
  const landed = useRef(false);

  const load = useCallback((offset = 0) => api(`${T}${id}/?offset=${offset}`)
    .then((x) => setD((cur) => (offset && cur ? { ...x, replies: [...cur.replies, ...x.replies] } : x)))
    .catch((e) => { setMsg(e.message); setD((cur) => cur || { gone: true }); }), [id]);
  useEffect(() => { load(); }, [load]);
  // A notice lands on the reply it is about.
  useEffect(() => {
    if (landed.current || !d?.replies || !spot) return;
    const el = document.getElementById(`board-${spot}`);
    if (el) { landed.current = true; el.scrollIntoView({ block: "center" }); }
    else if (d.next_offset != null) load(d.next_offset);
  }, [d, spot, load]);

  const say = (e) => setMsg(e.message);
  const patch = (body) => api(`${T}${id}/`, { method: "PATCH", body })
    .then((r) => setD((x) => ({ ...x, saved: r.saved, follow: r.follow, thread: { ...x.thread, answer: r.answer, pinned: r.pinned, locked: r.locked } }))).catch(say);
  const vote = (p, value) => api(`${P}${p.id}/vote/`, { method: "POST", body: { value } }).then((r) => {
    const put = (q) => (q.id === r.id ? { ...q, score: r.score, my_vote: r.my_vote } : q);
    setD((x) => ({ ...x, thread: put(x.thread), replies: x.replies.map(put) }));
  }).catch(say);
  async function send(body) {
    const r = await api(`${T}${id}/`, { method: "POST", body: { ...body, ...(to ? { reply_to: to.id } : {}) } });
    setTo(null); setMsg((r.untold || []).join(" "));
    setD((x) => ({ ...x, replies: [...x.replies, { ...r, quote: null }], live: x.live + 1, people: x.people.includes(r.user) ? x.people : [...x.people, r.user] }));
  }
  async function save(p, body) {
    const r = await api(`${P}${p.id}/`, { method: "PATCH", body });
    const put = (q) => (q.id === r.id ? { ...q, ...r } : q);
    setD((x) => ({ ...x, thread: put(x.thread), replies: x.replies.map(put) })); setEdit(0);
  }
  async function del(p, isThread) {
    if (!window.confirm(isThread ? "Delete this thread and every reply in it?" : "Delete this reply?")) return;
    try { await api(`${P}${p.id}/`, { method: "DELETE" }); if (isThread) onBack(); else await load(); } catch (e) { say(e); }
  }
  const report = (p) => api("/api/economy/report/", { method: "POST", body: { item: p.report, reason: "other" } })
    .then(() => setMsg("Reported. The platform owner will look at it.")).catch(say);

  const back = <button type="button" className="re-link inline-flex items-center gap-1.5 py-2 text-sm" onClick={onBack}><ArrowLeft size={15} /> All threads</button>;
  if (!d) return <div>{back}<p className="flex items-center gap-2 text-white/60"><Loader2 className="animate-spin" size={16} /> Loading…</p></div>;
  if (d.gone) return <div>{back}<p className="text-sm text-mcz-gold">{msg}</p></div>;

  const t = d.thread;
  const act = "py-1.5 text-sm text-white/65 hover:text-white";
  const post = (p, isThread) => {
    if (p.deleted) return <article key={p.id} id={`board-${p.id}`} className="px-4 py-3 text-sm italic text-white/50">This reply was deleted.</article>;
    const answer = !isThread && t.answer === p.id;
    return (
      <article key={p.id} id={`board-${p.id}`} className={`space-y-2 px-4 py-4 ${answer ? "bg-emerald-400/[0.07]" : p.new || p.id === spot ? "bg-mcz-cyan/[0.05]" : ""}`}>
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-white/60">
          <MemberName username={p.user} className="text-sm font-semibold text-white/90" /> {dayLabel(p.at)} {messageTime(p.at)}
          {p.edited_by_owner ? " · edited by the platform owner" : p.edited_at ? " · edited" : ""}
          {answer && <b className="text-emerald-300">✓ The answer</b>}{p.new && <b className="text-mcz-cyan">New</b>}
        </p>
        {p.quote && (
          <button type="button" className="block w-full truncate border-l-2 border-white/25 pl-2 text-left text-sm text-white/60"
                  onClick={() => document.getElementById(`board-${p.quote.id}`)?.scrollIntoView({ block: "center" })}>{p.quote.user && `@${p.quote.user}: `}{p.quote.text}</button>
        )}
        {edit === p.id ? <Reply edit={{ ...p, title: isThread ? p.title : "", keep: isThread && !!(t.poll || t.about) }} max={meta.files_max} onSend={(b) => save(p, b)} onCancel={() => setEdit(0)} />
          : p.folded && !open[p.id] ? <button type="button" className={act} onClick={() => setOpen({ ...open, [p.id]: true })}>Folded, because several people found it not useful. Read it anyway.</button>
          : <>
              {p.body && <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">{p.body}</p>}
              {isThread && <AboutCard about={t.about} />}
              {p.items?.length > 0 && <MediaGallery items={p.items} />}
              {isThread && t.poll && <Poll poll={t.poll} onVote={(choice) => api(`${T}${id}/poll/`, { method: "POST", body: { choice } }).then((poll) => setD((x) => ({ ...x, thread: { ...x.thread, poll } }))).catch(say)} />}
            </>}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Votes p={p} onVote={vote} />
          {!t.locked && !isThread && <button type="button" className={act} onClick={() => setTo(p)}>Answer</button>}
          {!isThread && t.mine && <button type="button" className={act} onClick={() => patch({ answer: answer ? null : p.id })}>{answer ? "Not the answer" : "Pick as the answer"}</button>}
          <button type="button" className={act} aria-expanded={menu === p.id} onClick={() => setMenu(menu === p.id ? 0 : p.id)}>More</button>
        </div>
        {menu === p.id && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {p.mine && <button type="button" className={act} onClick={() => { setEdit(p.id); setMenu(0); }}>Edit</button>}
            {p.mine && <button type="button" className={act} onClick={() => del(p, isThread)}>Delete</button>}
            {!p.mine && <button type="button" className={act} onClick={() => report(p)}>Report</button>}
            {isThread && d.moderator && <button type="button" className={act} onClick={() => patch({ pinned: !t.pinned })}>{t.pinned ? "Unpin" : "Pin"}</button>}
            {isThread && d.moderator && <button type="button" className={act} onClick={() => patch({ locked: !t.locked })}>{t.locked ? "Open to replies" : "Close to replies"}</button>}
            <SendTo from="boardz" kind="text" item={{ title: isThread ? t.title : `From “${t.title}”`, text: p.body, link: `${window.location.origin}${threadUrl(id)}${isThread ? "" : `&r=${p.id}`}` }} />
          </div>
        )}
      </article>
    );
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {back}
        <span className="flex items-center gap-1">
          <button type="button" className="inline-flex items-center gap-1.5 p-2 text-sm text-white/75 hover:text-white" aria-pressed={d.follow} onClick={() => patch({ follow: !d.follow })}>
            {d.follow ? <Bell size={15} className="text-mcz-cyan" /> : <BellOff size={15} />} {d.follow ? "Following" : "Follow"}</button>
          <button type="button" className="inline-flex items-center gap-1.5 p-2 text-sm text-white/75 hover:text-white" aria-pressed={d.saved} onClick={() => patch({ saved: !d.saved })}>
            {d.saved ? <BookmarkCheck size={15} className="text-mcz-cyan" /> : <Bookmark size={15} />} {d.saved ? "Saved" : "Save"}</button>
        </span>
      </div>
      <div>
        <p className="text-sm text-white/60">{d.board_label}{t.pinned ? " · Pinned" : ""}{t.locked ? " · Closed to replies" : ""}</p>
        <h3 className="break-words font-display text-2xl font-bold">{t.title}</h3>
      </div>
      <div className="neon-frame">{post(t, true)}</div>
      {d.replies.length > 0 && <p className="text-sm font-semibold">{replyCount(d.live)}{d.next_offset != null ? " here, more below" : ""}</p>}
      {d.replies.length > 0 && <div className="neon-frame divide-y divide-white/10">{withQuotes(d.replies).map((r) => post(r, false))}</div>}
      {d.next_offset != null && <button type="button" className="neon-btn-ghost !w-auto px-4 py-2 text-sm" onClick={() => load(d.next_offset)}>Show more replies</button>}
      {msg && <p role="status" className="text-sm text-mcz-gold">{msg}</p>}
      {t.locked ? <p className="text-sm text-white/65">This thread is closed to new replies.</p>
        : <Reply key={to?.id || 0} people={d.people} to={to} onClear={() => setTo(null)} max={meta.files_max} onSend={send} />}
    </div>
  );
}
