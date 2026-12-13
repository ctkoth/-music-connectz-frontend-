import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Flag, Loader2, Send, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { asList } from "../shape.js";
import { IconImg } from "../IconImg.jsx";
import MemberName from "../MemberName.jsx";
import Empty from "../components/Empty.jsx";
import CharLimit from "../CharLimit.jsx";
import { useCharLimit } from "../limits.js";
import { messageTime, dayLabel } from "../chat.js";
import { canPost, groupBoards, newThreadBody, replyCount, threadCount } from "../boardz.js";

// BoardZ: message boards. The boards, their wording, the age-group wall, blocks, the daily ceiling and every refusal are the
// server's (boardz.py); this draws them. Free, pays nothing, and says so before anything is typed.
export default function BoardZ() {
  const [boards, setBoards] = useState(null);
  const [meta, setMeta] = useState({});
  const [board, setBoard] = useState(null);     // a board key
  const [thread, setThread] = useState(null);   // a thread id
  const [err, setErr] = useState("");

  useEffect(() => {
    api("/api/economy/boardz/").then((d) => { setBoards(asList(d?.boards)); setMeta(d || {}); }).catch((e) => setErr(e.message));
  }, [board]);

  return (
    <div className="space-y-4" data-tour="boardz">
      <header className="flex items-center gap-4">
        <IconImg icon="boardz.png" alt="BoardZ" className="h-16 w-16 rounded-2xl shadow-neon" />
        <div className="min-w-0">
          <h2 className="font-display text-3xl font-extrabold text-mcz-purple" style={{ color: "#a855f7" }}>BoardZ</h2>
          <p className="text-sm text-white/60">{meta.note || "Message boards."}</p>
        </div>
      </header>
      {err && <p className="text-sm text-mcz-gold">{err}</p>}
      {thread ? <Thread id={thread} onBack={() => setThread(null)} />
        : board ? <Board boardKey={board} onBack={() => setBoard(null)} onOpen={setThread} titleMax={meta.title_max || 120} />
        : <BoardList boards={boards} onOpen={setBoard} />}
    </div>
  );
}

function BoardList({ boards, onOpen }) {
  if (!boards) return <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p>;
  const g = groupBoards(boards);
  const section = (title, list) => list.length > 0 && (
    <section className="space-y-2">
      <h3 className="text-xs font-bold uppercase tracking-wide text-white/50">{title}</h3>
      <div className="grid gap-2 sm:grid-cols-2">
        {list.map((b) => (
          <button key={b.key} type="button" onClick={() => onOpen(b.key)} className="neon-frame flex items-start gap-3 p-3 text-left hover:bg-white/5">
            <span className="text-2xl" aria-hidden>{b.emoji}</span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-semibold">{b.label}</span>
                <span className="shrink-0 text-[11px] text-white/45">{threadCount(b.threads)}</span>
              </span>
              <span className="block text-xs text-white/60">{b.about}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
  return <>{section("Working together", g.community)}{section("By service", g.services)}</>;
}

function Board({ boardKey, onBack, onOpen, titleMax }) {
  const [d, setD] = useState(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const cl = useCharLimit();
  const load = useCallback((offset = 0) => api(`/api/economy/boardz/${boardKey}/?offset=${offset}`)
    .then((x) => setD((cur) => (offset && cur ? { ...x, threads: [...cur.threads, ...x.threads] } : x))).catch((e) => setMsg(e.message)), [boardKey]);
  useEffect(() => { setD(null); load(0); }, [load]);

  async function start(e) {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      const r = await api(`/api/economy/boardz/${boardKey}/`, { method: "POST", body: newThreadBody(title, body) });
      setTitle(""); setBody(""); onOpen(r.id);
    } catch (err) { setMsg(err.message); } finally { setBusy(false); }
  }

  return (
    <div className="space-y-3">
      <button type="button" className="re-link inline-flex items-center gap-1 text-xs" onClick={onBack}><ArrowLeft size={13} /> All boards</button>
      {d?.board && <h3 className="text-lg font-bold">{d.board.emoji} {d.board.label} <span className="block text-xs font-normal text-white/60">{d.board.about}</span></h3>}
      <form onSubmit={start} className="neon-frame space-y-2 p-3" data-tour="boardz-new">
        <input className="neon-input" placeholder="Thread title" value={title} maxLength={titleMax} onChange={(e) => setTitle(e.target.value)} aria-label="Thread title" />
        <textarea className="neon-input" rows={3} placeholder="What do you want to say?" value={body}
                  maxLength={cl.unlimited ? undefined : cl.limit} onChange={(e) => setBody(cl.clamp(e.target.value))} aria-label="Thread text" />
        <CharLimit cl={cl} value={body} />
        {msg && <p className="text-sm text-mcz-gold">{msg}</p>}
        <button className="neon-btn-primary !w-auto px-4 py-2 text-sm" disabled={busy || !canPost(title, body, titleMax)}>
          {busy ? <Loader2 className="animate-spin" size={14} /> : <Send size={14} />} Start thread
          <span className="ml-2 text-emerald-300">Free</span>
        </button>
      </form>
      {!d ? <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p>
        : d.threads.length === 0 ? <Empty text="No threads here yet. Start the first one." />
        : (
          <div className="neon-frame divide-y divide-white/5">
            {d.threads.map((t) => (
              <button key={t.id} type="button" onClick={() => onOpen(t.id)} className="block w-full px-3 py-3 text-left hover:bg-white/5">
                <span className="block truncate text-sm font-semibold">{t.title}</span>
                <span className="block text-[11px] text-white/50">@{t.user} · {replyCount(t.replies)} · {dayLabel(t.last_activity)}</span>
              </button>
            ))}
          </div>
        )}
      {d?.next_offset != null && <button type="button" className="neon-btn-ghost !w-auto px-3 py-1.5 text-xs" onClick={() => load(d.next_offset)}>Show older threads</button>}
    </div>
  );
}

function Thread({ id, onBack }) {
  const [d, setD] = useState(null);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const cl = useCharLimit();
  const load = useCallback(() => api(`/api/economy/boardz/thread/${id}/`).then(setD).catch((e) => setMsg(e.message)), [id]);
  useEffect(() => { load(); }, [load]);

  async function reply(e) {
    e.preventDefault();
    setBusy(true); setMsg("");
    try { await api(`/api/economy/boardz/thread/${id}/`, { method: "POST", body: { body: body.trim() } }); setBody(""); await load(); }
    catch (err) { setMsg(err.message); } finally { setBusy(false); }
  }
  async function del(postId, isThread) {
    if (!window.confirm(isThread ? "Delete this thread and every reply in it?" : "Delete this reply?")) return;
    try { await api(`/api/economy/boardz/post/${postId}/`, { method: "DELETE" }); if (isThread) onBack(); else await load(); }
    catch (err) { setMsg(err.message); }
  }
  async function report(ref) {
    try { await api("/api/economy/report/", { method: "POST", body: { item: ref, reason: "other" } }); setMsg("Reported. The platform owner will look at it."); }
    catch (err) { setMsg(err.message); }
  }

  if (!d) return <div className="space-y-2"><button type="button" className="re-link inline-flex items-center gap-1 text-xs" onClick={onBack}><ArrowLeft size={13} /> Back</button>{msg ? <p className="text-sm text-mcz-gold">{msg}</p> : <Loader2 className="animate-spin" size={16} />}</div>;
  const row = (p, isThread) => (
    <article key={p.id} className="space-y-1 px-3 py-3">
      <p className="text-[11px] text-white/50"><MemberName username={p.user} className="text-white/75" /> · {dayLabel(p.at)} {messageTime(p.at)}{p.edited_by_owner && " · edited by the platform owner"}</p>
      <p className="whitespace-pre-wrap break-words text-sm">{p.body}</p>
      <p className="flex gap-3 text-[11px]">
        <button type="button" className="inline-flex items-center gap-1 text-white/45 hover:text-white" onClick={() => report(p.report)}><Flag size={11} /> Report</button>
        {p.mine && <button type="button" className="inline-flex items-center gap-1 text-white/45 hover:text-mcz-ember" onClick={() => del(p.id, isThread)}><Trash2 size={11} /> Delete</button>}
      </p>
    </article>
  );
  return (
    <div className="space-y-3">
      <button type="button" className="re-link inline-flex items-center gap-1 text-xs" onClick={onBack}><ArrowLeft size={13} /> Back to the board</button>
      <h3 className="text-lg font-bold">{d.thread.title}</h3>
      {msg && <p className="text-sm text-mcz-gold">{msg}</p>}
      <div className="neon-frame divide-y divide-white/5">
        {row(d.thread, true)}
        {d.replies.map((r) => row(r, false))}
      </div>
      <form onSubmit={reply} className="neon-frame space-y-2 p-3">
        <textarea className="neon-input" rows={2} placeholder="Reply" value={body} maxLength={cl.unlimited ? undefined : cl.limit}
                  onChange={(e) => setBody(cl.clamp(e.target.value))} aria-label="Reply" />
        <CharLimit cl={cl} value={body} />
        <button className="neon-btn-primary !w-auto px-4 py-2 text-sm" disabled={busy || !body.trim()}>
          {busy ? <Loader2 className="animate-spin" size={14} /> : <Send size={14} />} Reply <span className="ml-2 text-emerald-300">Free</span>
        </button>
      </form>
    </div>
  );
}
