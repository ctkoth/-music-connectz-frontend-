import { useCallback, useEffect, useState } from "react";
import { Loader2, Send, SquarePen, Zap } from "lucide-react";
import { api } from "../api.js";
import { ENERGY } from "../resources.js";
import { playSound } from "../sound.js";
import { useCharLimit } from "../limits.js";
import CharLimit, { TierCharTable } from "../CharLimit.jsx";
import { IconImg } from "../IconImg.jsx";
import { asList } from "../shape.js";
import { onHandoff } from "../handoff.js";
import KarmaRewards from "../KarmaRewards.jsx";
import Empty from "../components/Empty.jsx";
import DmThread from "../components/DmThread.jsx";
import { CHAT_FILTERS, filterChats, findChats, listTime } from "../chat.js";

export default function MessageZ() {
  const [data, setData] = useState(null);
  const [to, setTo] = useState("");
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const cl = useCharLimit();
  const [chat, setChat] = useState(null);
  const [composing, setComposing] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const load = useCallback(() => {
    api("/api/economy/messages/").then(setData).catch((e) => setMsg(e.message));
  }, []);
  useEffect(() => {
    load();
    const t = setInterval(() => document.hidden || load(), 15000);
    return () => clearInterval(t);
  }, [load]);

  // A jump that arrives empty-handed is a tab switch wearing a handoff's
  // clothes. JournalZ sends "message the people on this entry" here, so the
  // recipient and the words are already in the form when it lands.
  useEffect(() => onHandoff("messagez", (p) => {
    setChat(null); setComposing(true);
    const first = asList(p.people)[0];
    if (first) setTo(first);
    setBody([p.title, p.description].filter(Boolean).join("\n\n").slice(0, 4000));
  }), []);

  // The price for THIS recipient, asked on blur and before Send is pressed.
  const [quote, setQuote] = useState(null);
  function askPrice() {
    const t = to.trim();
    if (!t) return setQuote(null);
    api(`/api/economy/messages/?cost_for=${encodeURIComponent(t)}`).then(setQuote).catch(() => setQuote(null));
  }

  async function send(e) {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      const r = await api("/api/economy/messages/", { method: "POST", body: { to, body } });
      setMsg(r.cost_energy ? `Sent · −${r.cost_energy} ⚡ Energy` : "Sent · reply = free ⚡");
      playSound(r.cost_energy ? "energy_spend" : "message");
      setBody(""); setQuote(null); load();
      setComposing(false); setChat(to.trim()); setTo("");
    } catch (err) { setMsg(err.message); } finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-4">
        <IconImg icon="messagez.png" alt="MessageZ" className="h-16 w-16 rounded-2xl shadow-neon" />
        <div>
          <h2 className="font-display text-3xl font-extrabold text-mcz-purple" style={{color:"#a855f7"}}>MessageZ</h2>
          <p className="text-sm text-white/60">
            {data?.dm_cost_energy
              ? <>Cold DMs cost {data.dm_cost_energy} <Zap size={12} className="inline text-mcz-gold" /> Energy — replies are always free.</>
              : <>Direct messages are free — say something worth their time.</>}
          </p>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          <div className="flex gap-2">
            <input className="neon-input flex-1" placeholder="Search chats" aria-label="Search chats" data-noemoji
              value={search} onChange={(e) => setSearch(e.target.value)} />
            <button className="neon-btn-primary !w-auto shrink-0" onClick={() => { setChat(null); setComposing(!composing); }}>
              <SquarePen size={16} /> New
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter chats">
            {CHAT_FILTERS.map((f) => {
              const n = f.key === "all" ? null : filterChats(asList(data?.conversations), f.key).length;
              return (
                <button key={f.key} type="button" role="tab" aria-selected={filter === f.key} onClick={() => setFilter(f.key)}
                        className={`pill ${filter === f.key ? "ring-1 ring-mcz-cyan text-mcz-cyan" : ""}`}>
                  {f.label}{n ? ` ${n}` : ""}
                </button>
              );
            })}
          </div>
          <ChatList data={data} filter={filter} search={search} open={chat} onOpen={(user) => { setComposing(false); setChat(user); }}
            onNew={() => setComposing(true)} />
        </div>
        <div className="min-w-0 space-y-3">
          {composing && (
            <form onSubmit={send} className="neon-frame space-y-3 p-4" data-tour="messagez-compose">
              <input className="neon-input" placeholder="To (username)" value={to}
                onChange={(e) => { setTo(e.target.value); setQuote(null); }} onBlur={askPrice} required />
              {/* Enter sends, Shift+Enter breaks the line — what every messaging app
                  does, so doing anything else here is the surprise. A textarea's
                  default is the opposite, hence the handler.
                  `isComposing` matters and is easy to miss: typing Japanese, Chinese
                  or Korean, Enter CONFIRMS the character being composed. Sending on
                  that would fire mid-word, every word, for those members only. */}
              <textarea className="neon-input" rows={2} placeholder="Say something worth their time…"
                value={body} maxLength={cl.unlimited ? undefined : cl.limit}
                onChange={(e) => setBody(cl.clamp(e.target.value))}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  if (!busy && to.trim() && body.trim()) send(e);
                }}
                required />
              <CharLimit cl={cl} value={body} />
              <TierCharTable current={cl.tier} />
              {msg && <p className="text-sm text-mcz-gold">{msg}</p>}
              <button className="neon-btn-primary" disabled={busy}>
                {busy ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />} Send
                {quote && (quote.cost_energy
                  ? <span className="ml-2 text-mcz-ember">−{quote.cost_energy} {ENERGY}</span>
                  : <span className="ml-2 text-emerald-300">Free</span>)}
              </button>
              {quote?.cost_energy > 0 && (
                <p className="text-xs text-white/50">
                  First message to someone new. You have {quote.energy} {ENERGY}. Not sent means not charged.
                </p>
              )}
            </form>
          )}
          {chat ? <DmThread key={chat} peer={chat} onClose={() => { setChat(null); load(); }} />
            : !composing && <p className="hidden p-8 text-center text-sm text-white/40 lg:block">Pick a chat, or start a new one.</p>}
        </div>
      </div>

      {/* Answering somebody who has never messaged you pays, and sending does
          not, which is backwards from what anybody assumes, so it is said here. */}
      <KarmaRewards />
    </div>
  );
}

function ChatList({ data, filter = "all", search, open, onOpen, onNew }) {
  if (!data) return <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p>;
  const all = asList(data.conversations);
  const rows = findChats(filterChats(all, filter), search);
  return (
    <div className="neon-frame divide-y divide-white/5">
      {all.length === 0 && <Empty className="p-4" text="No chats yet." action="Write one" onAction={onNew} />}
      {all.length > 0 && rows.length === 0 && <p className="p-4 text-sm text-white/50">{filter === "unread" ? "Nothing unread." : filter === "sent" ? "No chat is waiting on a reply from them." : "No chat matches that."}</p>}
      {rows.map((c) => (
        <button key={c.user} onClick={() => onOpen(c.user)}
          className={`flex w-full items-center gap-3 px-3 py-3 text-left hover:bg-white/5 ${open === c.user ? "bg-white/10" : ""}`}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mcz-purple/30 font-bold uppercase">{c.user[0]}</span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center justify-between gap-2">
              <span className={`truncate text-sm ${c.unread ? "font-bold" : "font-semibold"}`}>@{c.user}</span>
              <span className={`shrink-0 text-[11px] ${c.unread ? "text-mcz-cyan" : "text-white/40"}`}>{listTime(c.at)}</span>
            </span>
            <span className="flex items-center justify-between gap-2">
              <span className={`truncate text-xs ${c.unread ? "text-white/90" : "text-white/50"}`}>{c.last || "📎 Attachment"}</span>
              {c.unread > 0 && <span className="shrink-0 rounded-full bg-mcz-cyan px-1.5 text-[11px] font-bold text-black">{c.unread}</span>}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}
