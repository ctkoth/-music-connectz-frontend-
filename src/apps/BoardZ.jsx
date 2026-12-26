import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2, PenLine, Search } from "lucide-react";
import { api } from "../api.js";
import { asList } from "../shape.js";
import { IconImg } from "../IconImg.jsx";
import { onHandoff } from "../handoff.js";
import Empty from "../components/Empty.jsx";
import { NewThread } from "../components/BoardCompose.jsx";
import BoardThread, { AboutCard } from "../components/BoardThread.jsx";
import { dayLabel } from "../chat.js";
import { draftFrom, groupBoards, replyCount, spotFrom, threadCount, threadUrl } from "../boardz.js";

// BoardZ: message boards. The boards, their wording, the orders, the age-group wall, blocks, the daily ceiling and every refusal are the
// server's (boardz.py); this draws them. Free, pays nothing, and says so before anything is typed.
export default function BoardZ() {
  const [boards, setBoards] = useState(null);
  const [meta, setMeta] = useState({});
  const [key, setKey] = useState("");                                              // a board, or one of the lists across them
  const [spot, setSpot] = useState(() => spotFrom(window.location.search));        // {thread, reply}
  const [draft, setDraft] = useState(null);                                        // writing a thread
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (spot) return;
    api("/api/economy/boardz/").then((d) => { setBoards(asList(d?.boards)); setMeta(d || {}); setErr(""); }).catch((e) => setErr(e.message));
  }, [spot]);
  useEffect(() => { if (spot && !meta.boards) api("/api/economy/boardz/").then((d) => { setBoards(asList(d?.boards)); setMeta(d || {}); }).catch(() => {}); }, []);     // eslint-disable-line react-hooks/exhaustive-deps
  // The address is the thread's while it is open, so it can be copied and Back in the browser leaves it.
  // Beside another app (PaneZ) the address is that app's, and is left alone.
  const at = useLocation(), navigate = useNavigate();
  const home = () => window.location.pathname === "/board";
  const open = (thread, reply = 0) => { setSpot({ thread, reply }); if (home()) navigate(threadUrl(thread) + (reply ? `&r=${reply}` : "")); window.scrollTo(0, 0); };
  const close = () => { setSpot(null); if (home() && window.location.search) navigate("/board"); };
  useEffect(() => { if (home()) setSpot(spotFrom(at.search)); }, [at.search]);
  // Something sent here from another app opens a draft holding it; a notice opens its thread.
  useEffect(() => onHandoff("boardz", (p) => { if (p.thread) open(p.thread, p.reply); else { setSpot(null); setDraft(draftFrom(p)); } }), []);     // eslint-disable-line react-hooks/exhaustive-deps

  const isBoard = boards?.some((b) => b.key === key);
  return (
    <div className="space-y-4" data-tour="boardz">
      <header className="flex items-center gap-4">
        <IconImg icon="boardz.png" alt="BoardZ" className="h-16 w-16 rounded-2xl shadow-neon" />
        <div className="min-w-0">
          <h2 className="font-display text-3xl font-extrabold" style={{ color: "#a855f7" }}>BoardZ</h2>
          <p className="text-sm text-white/70">{meta.note || "Message boards."}</p>
        </div>
      </header>
      {err && <p role="alert" className="text-sm text-mcz-gold">{err}</p>}
      {msg && <p role="status" className="text-sm text-mcz-gold">{msg}</p>}
      {spot ? <BoardThread key={spot.thread} id={spot.thread} spot={spot.reply} meta={meta} onBack={close} />
        : !boards ? !err && <p className="flex items-center gap-2 text-white/60"><Loader2 className="animate-spin" size={16} /> Loading…</p>
        : (
          <>
            {draft ? <NewThread key={draft.at || "draft"} boards={boards} board={isBoard ? key : ""} draft={draft} meta={meta} onCancel={() => setDraft(null)}
                                onDone={(r) => { setDraft(null); setMsg((r.untold || []).join(" ")); open(r.id); }} />
              : <button type="button" data-tour="boardz-new" className="neon-btn-primary !w-auto px-5 py-2.5" onClick={() => { setMsg(""); setDraft({}); }}><PenLine size={15} /> New thread</button>}
            <label className="relative block">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50" />
              <input className="neon-input !pl-9" type="search" placeholder={isBoard ? "Search this board" : "Search every board"} aria-label="Search the boards" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            {q.trim().length > 1 ? <Results q={q} board={isBoard ? key : ""} onOpen={open} />
              : key ? <Threads boardKey={key} meta={meta} onBack={() => setKey("")} onOpen={open} />
              : <BoardList boards={boards} feeds={asList(meta.feeds)} onOpen={setKey} />}
          </>
        )}
    </div>
  );
}

function BoardList({ boards, feeds, onOpen }) {
  const g = groupBoards(boards);
  const section = (title, list) => list.length > 0 && (
    <section className="space-y-2">
      <h3 className="font-display text-lg font-bold">{title}</h3>
      <div className="neon-frame divide-y divide-white/10">
        {list.map((b) => (
          <button key={b.key} type="button" onClick={() => onOpen(b.key)} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-white/5">
            <span className="text-2xl" aria-hidden>{b.emoji}</span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-semibold">{b.label}</span>
                {b.threads != null && <span className="text-xs text-white/60">{threadCount(b.threads)}</span>}
              </span>
              <span className="block text-sm text-white/65">{b.about}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {feeds.map((f) => <button key={f.key} type="button" className="pill" title={f.about} onClick={() => onOpen(f.key)}>{f.emoji} {f.label}</button>)}
      </div>
      {section("Working together", g.community)}
      {section("By service", g.services)}
    </>
  );
}

function Threads({ boardKey, meta, onBack, onOpen }) {
  const [sort, setSort] = useState("active");
  const [span, setSpan] = useState("week");
  const [d, setD] = useState(null);
  const [msg, setMsg] = useState("");
  const ticket = useRef(0);
  const load = useCallback((offset = 0) => {
    const mine = ++ticket.current;
    return api(`/api/economy/boardz/${boardKey}/?sort=${sort}&span=${span}&offset=${offset}`)
      .then((x) => { if (mine === ticket.current) { setMsg(""); setD((cur) => (offset && cur ? { ...x, threads: [...cur.threads, ...x.threads] } : x)); } })
      .catch((e) => { if (mine === ticket.current) setMsg(e.message); });
  }, [boardKey, sort, span]);
  useEffect(() => { load(0); }, [load]);
  const chip = (on, label, go) => <button key={label} type="button" aria-pressed={on} onClick={go} className={`rounded-full border px-3 py-1.5 text-sm ${on ? "border-mcz-cyan bg-mcz-cyan/15" : "border-white/15 text-white/70"}`}>{label}</button>;

  return (
    <div className="space-y-3">
      <button type="button" className="re-link inline-flex items-center gap-1.5 py-2 text-sm" onClick={onBack}><ArrowLeft size={15} /> All boards</button>
      {d?.board && <div><h3 className="font-display text-xl font-bold">{d.board.emoji} {d.board.label}</h3><p className="text-sm text-white/65">{d.board.about}</p></div>}
      <div className="flex flex-wrap gap-2">
        {asList(meta.sorts).map((s) => chip(sort === s.key, s.label, () => setSort(s.key)))}
      </div>
      {sort === "top" && <div className="flex flex-wrap items-center gap-2">{asList(meta.top_spans).map((s) => chip(span === s.key, s.label, () => setSpan(s.key)))}<span className="text-xs text-white/60">{meta.vote_note}</span></div>}
      {msg && <p role="alert" className="text-sm text-mcz-gold">{msg}</p>}
      {!d ? !msg && <p className="flex items-center gap-2 text-white/60"><Loader2 className="animate-spin" size={16} /> Loading…</p>
        : d.threads.length === 0 ? <Empty text={sort === "unanswered" ? "Every thread here has a reply." : "Nothing here yet."} />
        : (
          <div className="neon-frame divide-y divide-white/10">
            {d.threads.map((t) => (
              <div key={t.id} className="space-y-2 px-4 py-3">
                <button type="button" onClick={() => onOpen(t.id)} className="block w-full text-left">
                  <span className="block break-words font-semibold hover:text-mcz-cyan">
                    {t.pinned && "📌 "}{t.title} {t.new > 0 && <span className="ml-1 rounded-full bg-mcz-cyan/20 px-2 py-0.5 text-xs text-mcz-cyan">{t.new} new</span>}
                  </span>
                  <span className="block text-xs text-white/65">
                    @{t.user} · {replyCount(t.replies)} · {dayLabel(t.last_activity)}{t.score ? ` · ${t.score > 0 ? "+" : ""}${t.score}` : ""}
                    {t.answered && <span className="text-emerald-300"> · ✓ answered</span>}{t.has_poll && " · poll"}{t.locked && " · closed"}{!d.board?.group && d.board?.key !== t.board && ` · ${t.board_label}`}
                  </span>
                </button>
                <AboutCard about={t.about} />
              </div>
            ))}
          </div>
        )}
      {d?.next_offset != null && <button type="button" className="neon-btn-ghost !w-auto px-4 py-2 text-sm" onClick={() => load(d.next_offset)}>Show older threads</button>}
    </div>
  );
}

function Results({ q, board, onOpen }) {
  const [d, setD] = useState(null);
  const [msg, setMsg] = useState("");
  const ticket = useRef(0);
  const load = (offset = 0) => {
    const mine = ++ticket.current;
    api(`/api/economy/boardz/search/?q=${encodeURIComponent(q.trim())}&board=${board}&offset=${offset}`)
      .then((x) => { if (mine === ticket.current) { setMsg(""); setD((cur) => (offset && cur ? { ...x, results: [...cur.results, ...x.results] } : x)); } })
      .catch((e) => { if (mine === ticket.current) setMsg(e.message); });
  };
  useEffect(() => { const t = setTimeout(() => load(0), 300); return () => clearTimeout(t); }, [q, board]);     // eslint-disable-line react-hooks/exhaustive-deps
  if (msg) return <p role="alert" className="text-sm text-mcz-gold">{msg}</p>;
  if (!d) return <p className="flex items-center gap-2 text-white/60"><Loader2 className="animate-spin" size={16} /> Searching…</p>;
  if (!d.results.length) return <Empty text="Nothing has all of those words. Try fewer, or @name for one person's posts." />;
  return (
    <div className="space-y-3">
      <div className="neon-frame divide-y divide-white/10">
        {d.results.map((r) => (
          <button key={r.id} type="button" onClick={() => onOpen(r.thread, r.reply ? r.id : 0)} className="block w-full px-4 py-3 text-left hover:bg-white/5">
            <span className="block break-words font-semibold">{r.reply ? "Reply in " : ""}{r.title}</span>
            {r.snippet && <span className="block break-words text-sm text-white/75">{r.snippet}</span>}
            <span className="block text-xs text-white/60">@{r.user} · {r.board_label} · {dayLabel(r.at)}</span>
          </button>
        ))}
      </div>
      {d.next_offset != null && <button type="button" className="neon-btn-ghost !w-auto px-4 py-2 text-sm" onClick={() => load(d.next_offset)}>Show more</button>}
    </div>
  );
}
