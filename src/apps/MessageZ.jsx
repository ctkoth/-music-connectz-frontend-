import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { BellOff, Loader2, SquarePen, Users, X } from "lucide-react";
import { api } from "../api.js";
import { IconImg } from "../IconImg.jsx";
import { asList } from "../shape.js";
import { onHandoff } from "../handoff.js";
import usePulse from "../usePulse.js";
import { useInnerPage } from "../useInnerPage.js";
import { ENERGY } from "../resources.js";
import KarmaRewards from "../KarmaRewards.jsx";
import Empty from "../components/Empty.jsx";
import ChatThread from "../components/ChatThread.jsx";
import { NewGroup } from "../components/GroupPeople.jsx";
import { CHAT_FILTERS, chatFrom, chatRows, draftFrom, filterChats, findChats, listTime, peopleLine, sameChat } from "../chat.js";

const home = () => /^\/message(\/|$)/.test(window.location.pathname);

export default function MessageZ() {
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState(() => (home() ? chatFrom(window.location.search) : null));       // {user} or {chat}, and `spot`
  const [draft, setDraft] = useState(null);         // what another app sent, until a chat is picked
  const [making, setMaking] = useState("");         // "message" | "group"
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [found, setFound] = useState(null);
  const [filter, setFilter] = useInnerPage("messagez", "all");
  const at = useLocation(), navigate = useNavigate();

  const load = useCallback(() => { api("/api/economy/messages/").then((d) => { setData(d); setMsg(""); }).catch((e) => setMsg(e.message)); }, []);
  useEffect(() => {
    load();
    const t = setInterval(() => document.hidden || load(), 60000);
    return () => clearInterval(t);
  }, [load]);
  usePulse(null, load);
  // A notice on the phone opens /message?chat=3 while this may already be on screen.
  useEffect(() => { const c = home() && chatFrom(at.search); if (c) { setMaking(""); setOpen(c); } }, [at.search]);

  // Another app sends a person, a chat, something to pass on, or all of it. With nobody named, the member picks who gets it.
  useEffect(() => onHandoff("messagez", (p) => {
    const first = asList(p.people)[0], d = draftFrom(p);
    setDraft(d);
    setOpen(p.chat ? { chat: p.chat } : first ? { user: String(first).replace(/^@/, "") } : null);
    setMaking(p.chat || first ? "" : "message");
  }), []);

  // Words said in any chat, asked for once the typing stops. An answer to an older search is dropped.
  const turn = useRef(0);
  useEffect(() => {
    const q = search.trim(), mine = ++turn.current;
    if (q.length < 2) { setFound(null); return undefined; }
    const t = setTimeout(() => api(`/api/economy/messages/search/?q=${encodeURIComponent(q)}`).then((r) => mine === turn.current && setFound(r.results)).catch(() => {}), 350);
    return () => clearTimeout(t);
  }, [search]);

  const go = (c) => { setMaking(""); setTo(""); setOpen(c); };
  const close = () => { setOpen(null); setDraft(null); load(); if (home() && window.location.search) navigate("/message", { replace: true }); };
  const all = chatRows(data), rows = findChats(filterChats(all, filter), search);
  const people = all.filter((c) => c.user).map((c) => c.user);
  const answer = (c, join) => api(`/api/economy/messages/chats/${c.id}/answer/`, { method: "POST", body: { join } })
    .then(() => { load(); if (join) go({ chat: c.id }); }).catch((e) => setMsg(e.message));

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-4">
        <IconImg icon="messagez.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon sm:h-24 sm:w-24" />
        <div className="min-w-0">
          <h2 className="sr-only">MessageZ</h2>
          <p className="text-sm text-white/70">Free{data?.dm_cost_energy ? `, except the first message to somebody new: ${data.dm_cost_energy} ${ENERGY}` : ""}.</p>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          <input className="neon-input" placeholder="Search chats and messages" aria-label="Search chats and messages" data-noemoji value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="flex gap-2">
            <button type="button" className="neon-btn-primary flex-1" onClick={() => { setOpen(null); setMaking("message"); }}><SquarePen size={16} /> Message</button>
            {data?.groups && <button type="button" className="neon-btn-ghost flex-1" onClick={() => { setOpen(null); setMaking("group"); }}><Users size={16} /> Group chat</button>}
          </div>
          {making === "group" && data?.groups && <NewGroup groups={data.groups} people={people} onCancel={() => setMaking("")} onDone={(r) => { load(); go({ chat: r.id }); setMsg(r.cant.join(" ")); }} />}
          {making === "message" && (
            <form ref={(el) => { if (el && !el.dataset.seen) { el.dataset.seen = "1"; el.scrollIntoView({ block: "center" }); } }} className="neon-frame space-y-3 p-4" onSubmit={(e) => { e.preventDefault(); const u = to.trim().replace(/^@/, ""); if (u) go({ user: u }); }}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">{draft ? "Who gets it?" : "Who to?"}</h3>
                <button type="button" className="p-2 text-white/60 hover:text-white" aria-label="Close" onClick={() => { setMaking(""); setDraft(null); }}><X size={16} /></button>
              </div>
              {draft && <p className="truncate text-sm text-white/70">{draft.aboutTitle || draft.files[0]?.title || draft.body}</p>}
              <div className="flex gap-2">
                <input className="neon-input flex-1" placeholder="Username" aria-label="Username" value={to} autoCapitalize="none" data-noemoji onChange={(e) => setTo(e.target.value)} />
                <button className="re-btn !w-auto shrink-0 px-4" disabled={!to.trim()}>Next</button>
              </div>
              {all.length > 0 && <p className="text-sm text-white/65">Or pick a chat below.</p>}
            </form>
          )}
          {msg && <p role="status" className="text-sm text-mcz-gold">{msg}</p>}
          {asList(data?.invites).map((c) => (
            <div key={c.id} className="space-y-2 rounded-2xl border border-mcz-cyan/40 bg-mcz-cyan/[0.07] p-3 text-sm">
              <p className="break-words"><b>{c.by ? `@${c.by}` : "Somebody"}</b> asked you to join <b>{c.name}</b>. {c.people === 1 ? "1 person is" : `${c.people} people are`} in it. You'd see what is written from when you join.</p>
              <div className="flex items-center gap-4">
                <button type="button" className="neon-btn-primary !w-auto px-5" onClick={() => answer(c, true)}>Join</button>
                <button type="button" className="re-link py-2" onClick={() => answer(c, false)}>No thanks</button>
              </div>
            </div>
          ))}
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter chats">
            {CHAT_FILTERS.map((f) => {
              const n = f.key === "all" ? 0 : filterChats(all, f.key).length;
              return (
                <button key={f.key} type="button" role="tab" aria-selected={filter === f.key} onClick={() => setFilter(f.key)} className={`pill ${filter === f.key ? "text-mcz-cyan ring-1 ring-mcz-cyan" : ""}`}>
                  {f.icon && <IconImg icon={f.icon} link={false} alt="" className="mr-1.5 inline-block h-5 w-5 rounded object-cover align-middle" />}{f.label}{n ? ` ${n}` : ""}
                </button>
              );
            })}
          </div>
          {!data ? (msg ? null : <p className="flex items-center gap-2 text-white/60"><Loader2 className="animate-spin" size={16} /> Loading…</p>) : (
            <div className="neon-frame divide-y divide-white/5">
              {all.length === 0 && <Empty className="p-4" text="No chats yet." action="Write one" onAction={() => setMaking("message")} />}
              {all.length > 0 && rows.length === 0 && !found?.length && <p className="p-4 text-sm text-white/65">{search ? "Nothing matches that." : filter === "unread" ? "Nothing unread." : filter === "inbox" ? "No chat is waiting on your reply." : "No chat is waiting on a reply from them."}</p>}
              {rows.map((c) => <ChatRow key={c.chat || `@${c.user}`} c={c} on={sameChat(open, c)} onOpen={() => go(c.chat ? { chat: c.chat } : { user: c.user })} />)}
            </div>
          )}
          {found?.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold">In messages</h3>
              <div className="neon-frame divide-y divide-white/5">
                {found.map((r) => (
                  <button key={`${r.chat || r.user}-${r.id}`} type="button" className="block w-full px-3 py-2.5 text-left hover:bg-white/5" onClick={() => go({ ...(r.chat ? { chat: r.chat } : { user: r.user }), spot: r.id })}>
                    <span className="flex justify-between gap-2 text-xs text-white/65"><span className="truncate">@{r.from}{r.chat ? ` in ${r.name}` : r.from === r.user ? "" : ` to @${r.user}`}</span><span className="shrink-0">{listTime(r.at)}</span></span>
                    <span className="line-clamp-2 break-words text-sm">{r.text}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="min-w-0">
          {open ? <ChatThread key={`${open.chat || open.user}-${open.spot || 0}`} where={open} spot={open.spot} draft={draft} people={people} unread={all.find((c) => sameChat(c, open))?.unread || 0} onForward={(p) => { setDraft(draftFrom(p)); setOpen(null); setMaking("message"); }} onClose={close} onChange={() => { setDraft(null); load(); }} />
            : <p className="hidden p-8 text-center text-sm text-white/60 lg:block">Pick a chat, or start a new one.</p>}
        </div>
      </div>

      {/* Answering somebody who has never messaged you pays, and sending does
          not, which is backwards from what anybody assumes, so it is said here. */}
      <KarmaRewards />
    </div>
  );
}

function ChatRow({ c, on, onOpen }) {
  return (
    <button type="button" onClick={onOpen} className={`flex w-full items-center gap-3 px-3 py-3 text-left hover:bg-white/5 ${on ? "bg-white/10" : ""}`}>
      <span aria-hidden className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-bold uppercase ${c.chat ? "bg-mcz-cyan/20" : "bg-mcz-purple/30"}`}>{c.chat ? <Users size={19} /> : c.user[0]}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className={`truncate text-sm ${c.unread ? "font-bold" : "font-semibold"}`}>{c.chat ? c.name : `@${c.user}`}</span>
          <span className={`shrink-0 text-xs ${c.unread ? "text-mcz-cyan" : "text-white/60"}`}>{listTime(c.at)}</span>
        </span>
        <span className="flex items-center justify-between gap-2">
          <span className={`truncate text-xs ${c.unread ? "text-white/90" : "text-white/65"}`} title={c.chat ? peopleLine(c.people) : undefined}>{c.last}</span>
          <span className="flex shrink-0 items-center gap-1.5">{c.muted && <BellOff size={12} aria-label="Muted" className="text-white/50" />}{c.unread > 0 && <span className="rounded-full bg-mcz-cyan px-1.5 text-[11px] font-bold text-black">{c.unread}</span>}</span>
        </span>
      </span>
    </button>
  );
}
