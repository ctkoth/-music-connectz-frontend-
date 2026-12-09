// One conversation, laid out like the chat apps people already use: bubbles, day breaks, a composer that stays put.
// Drawn from GET messages/?with=<name>. Decides nothing: the edit window left, Sent/Seen,
// the 50 moods and their groups, the pin ceiling and every refusal are the server's (messages_view.py).
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Pin, Quote, Flag, Send, ArrowLeft, Copy } from "lucide-react";
import { api } from "../api.js";
import { ENERGY } from "../resources.js";
import { useCharLimit } from "../limits.js";
import CharLimit from "../CharLimit.jsx";
import MentionText from "../MentionParser.jsx";
import { editedLabel } from "../ownerTools.js";
import { playSound } from "../sound.js";
import { dayLabel, messageTime } from "../chat.js";

const mmss = (s) => s >= 3600
  ? `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}m`
  : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function DmThread({ peer, onClose }) {
  const [d, setD] = useState(null);
  const [note, setNote] = useState("");
  const [body, setBody] = useState("");
  const [quote, setQuote] = useState(null);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(null);       // message id whose full mood list is open
  const [tick, setTick] = useState(0);
  const [price, setPrice] = useState(null);
  const [sel, setSel] = useState(null);         // the tapped message, whose actions are showing
  const [busy, setBusy] = useState(false);
  const cl = useCharLimit();
  const list = useRef(null);
  const atBottom = useRef(true);

  const load = useCallback(() => api(`/api/economy/messages/?with=${encodeURIComponent(peer)}`)
    .then((r) => { setD(r); setTick(0); }).catch((e) => setNote(e.message)), [peer]);
  useEffect(() => { load(); }, [load]);
  // New messages arrive without a reload, only while the page is on screen.
  useEffect(() => { const t = setInterval(() => document.hidden || load(), 8000); return () => clearInterval(t); }, [load]);
  // Follow the newest message unless the reader has scrolled up to read back.
  const count = d?.messages?.length || 0;
  useEffect(() => { if (list.current && atBottom.current) list.current.scrollTop = list.current.scrollHeight; }, [count]);
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  useEffect(() => {
    api(`/api/economy/messages/?cost_for=${encodeURIComponent(peer)}`).then(setPrice).catch(() => {});
  }, [peer]);

  async function act(path, bodyObj, after) {
    setNote("");
    try { const r = await api(path, { method: "POST", body: bodyObj }); after?.(r); await load(); }
    catch (e) { setNote(e.message || "That didn't work."); }
  }
  const react = (m, mood) => { setOpen(null); setSel(null); act(`/api/economy/messages/${m.id}/react/`, { mood }); };
  async function send(e) {
    e.preventDefault();
    if (busy || !body.trim()) return;
    setBusy(true);
    atBottom.current = true;
    await act("/api/economy/messages/", { to: peer, body, ...(quote ? { reply_to: quote.id } : {}) }, (r) => {
      setBody(""); setQuote(null); playSound(r?.cost_energy ? "energy_spend" : "message");
      api(`/api/economy/messages/?cost_for=${encodeURIComponent(peer)}`).then(setPrice).catch(() => {});
    });
    setBusy(false);
  }
  async function saveEdit() {
    await act("/api/economy/messages/", { edit_id: editing.id, body: editing.draft }, () => setEditing(null));
  }

  if (!d) return <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p>;
  const quick = d.quick_moods || [];
  const emoji = Object.fromEntries((d.moods || []).map((m) => [m.key, m.emoji]));
  const groups = [...new Set((d.moods || []).map((m) => m.group))];

  let lastDay = "";
  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[#0b0912] lg:neon-frame lg:static lg:z-auto lg:h-[70vh]" data-tour="messagez-thread">
      <div className="flex items-center gap-3 border-b border-white/10 p-3">
        <button className="p-1" aria-label="Back to chats" onClick={onClose}><ArrowLeft size={20} /></button>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-mcz-purple/30 font-bold uppercase">{peer[0]}</span>
        <h3 className="min-w-0 truncate text-sm font-semibold">@{peer}</h3>
      </div>
      {d.pinned?.length > 0 && (
        <div className="max-h-20 overflow-y-auto border-b border-mcz-gold/30 px-3 py-1 text-xs">
          <p className="text-mcz-gold">📌 Pinned ({d.pinned.length} of {d.pin_max})</p>
          {d.pinned.map((m) => <p key={m.id} className="truncate">@{m.from}: {m.body}</p>)}
        </div>
      )}
      <div ref={list} className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3"
           onScroll={(e) => { const el = e.currentTarget; atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60; }}>
        {d.messages.length === 0 && <p className="pt-6 text-center text-sm text-white/45">No messages yet. Say hi below.</p>}
        {d.messages.map((m) => {
          const left = m.mine && m.edit_seconds_left != null ? Math.max(0, m.edit_seconds_left - tick) : 0;
          const counts = m.reactions?.counts || {};
          const mine = m.reactions?.mine;
          const today = dayLabel(m.at);
          const newDay = today !== lastDay;
          lastDay = today;
          const shown = sel === m.id;
          return (
            <Fragment key={m.id}>
              {newDay && <p className="py-2 text-center"><span className="rounded-full bg-white/10 px-3 py-0.5 text-[10px] text-white/60">{today}</span></p>}
              <div className={`flex flex-col text-sm ${m.mine ? "items-end" : "items-start"}`}>
                {editing?.id === m.id ? (
                  <div className="w-full space-y-1">
                    <textarea className="neon-input" rows={2} value={editing.draft} aria-label="Edit your message"
                              maxLength={cl.unlimited ? undefined : cl.limit}
                              onChange={(e) => setEditing({ ...editing, draft: cl.clamp(e.target.value) })} />
                    <button className="pill text-[11px]" onClick={saveEdit}>Save changes · Free</button>
                    <button className="pill ml-1 text-[11px]" onClick={() => setEditing(null)}>Cancel</button>
                  </div>
                ) : (
                  <div role="button" tabIndex={0} aria-expanded={shown} onClick={() => { setSel(shown ? null : m.id); setOpen(null); }}
                       onKeyDown={(e) => e.key === "Enter" && setSel(shown ? null : m.id)}
                       className={`max-w-[80%] cursor-pointer break-words rounded-2xl px-3 py-1.5 ${m.mine ? "rounded-br-sm bg-mcz-purple/35" : "rounded-bl-sm bg-white/10"}`}>
                    {m.reply_to && <p className="mb-1 line-clamp-2 border-l-2 border-mcz-cyan pl-2 text-[11px] text-white/55">@{m.reply_to.from}: {m.reply_to.body}</p>}
                    {m.media_url && (String(m.media_type).startsWith("video")
                      ? <video controls src={m.media_url} className="max-w-full rounded" />
                      : <audio controls src={m.media_url} className="max-w-full" />)}
                    <span className="whitespace-pre-wrap">{m.pinned && "📌 "}<MentionText text={m.body} /></span>
                    <span className="ml-2 whitespace-nowrap text-[10px] text-white/40">
                      {editedLabel(m) && `${editedLabel(m)} · `}{messageTime(m.at)}
                      {m.mine && m.status && (m.status.state === "seen"
                        ? <span className="ml-1 text-mcz-cyan" title={`Seen ${messageTime(m.status.at)}`}>✓✓</span>
                        : <span className="ml-1" title="Sent">✓</span>)}
                    </span>
                  </div>
                )}
                {Object.keys(counts).length > 0 && (
                  <p className="-mt-1 rounded-full border border-white/10 bg-[#171321] px-2 text-xs">
                    {Object.entries(counts).map(([k, n]) => <span key={k} className="mx-0.5">{emoji[k]}{n > 1 && ` ${n}`}</span>)}
                  </p>
                )}
                {shown && (
                  <div className="mt-1 flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#171321] px-2 py-1 text-base">
                    {quick.map((k) => (
                      <button key={k} aria-label={`React ${k}`} className={`rounded px-1 ${mine === k ? "bg-mcz-cyan/30" : "hover:bg-white/10"}`}
                              onClick={() => react(m, k)}>{emoji[k]}</button>
                    ))}
                    <button className="rounded px-1 text-xs" onClick={() => setOpen(open === m.id ? null : m.id)}>＋ all</button>
                    <button title="Reply" aria-label="Reply" onClick={() => { setQuote(m); setSel(null); }}><Quote size={15} /></button>
                    <button title="Copy" aria-label="Copy" onClick={() => navigator.clipboard?.writeText(m.body).then(() => setNote("Copied."), () => setNote("Couldn't copy. Select the text by hand."))}><Copy size={15} /></button>
                    <button title={m.pinned ? "Unpin" : "Pin"} aria-label={m.pinned ? "Unpin" : "Pin"} onClick={() => act(`/api/economy/messages/${m.id}/pin/`, { pinned: !m.pinned })}><Pin size={15} /></button>
                    {!m.mine && <button title="Report" aria-label="Report" onClick={() => window.confirm("Report this message? They are not told.") &&
                      act(`/api/economy/messages/${m.id}/report/`, { reason: "other" }, (r) => setNote(r.note))}><Flag size={15} /></button>}
                    {m.mine && left > 0 && !editing && (
                      <button className="text-xs text-white/60 hover:text-mcz-cyan" onClick={() => { setEditing({ id: m.id, draft: m.body }); setSel(null); }}>
                        Edit · {mmss(left)} left
                      </button>
                    )}
                  </div>
                )}
                {open === m.id && (
                  <div className="mt-1 max-h-40 w-full space-y-1 overflow-y-auto rounded border border-white/10 p-2">
                    {groups.map((g) => (
                      <p key={g}><span className="mr-1 text-[10px] uppercase text-white/40">{g}</span>
                        {d.moods.filter((x) => x.group === g).map((x) => (
                          <button key={x.key} title={x.label} className="px-0.5" onClick={() => react(m, x.key)}>{x.emoji}</button>
                        ))}
                      </p>
                    ))}
                    <p className="text-[10px] text-white/40">Free. A reaction pays nothing and changes no rating.</p>
                  </div>
                )}
              </div>
            </Fragment>
          );
        })}
      </div>
      <form onSubmit={send} className="space-y-1 border-t border-white/10 p-3">
        {note && <p className="text-[11px] text-mcz-gold">{note}</p>}
        {quote && <p className="truncate border-l-2 border-mcz-cyan pl-2 text-[11px] text-white/55">Replying to @{quote.from}: {quote.body.slice(0, 80)}
          <button type="button" className="ml-2 underline" onClick={() => setQuote(null)}>remove</button></p>}
        <div className="flex items-end gap-2">
          <textarea className="neon-input flex-1" rows={1} value={body} placeholder="Message" aria-label={`Message @${peer}`}
                    maxLength={cl.unlimited ? undefined : cl.limit}
                    onChange={(e) => setBody(cl.clamp(e.target.value))}
                    // Enter sends, Shift+Enter breaks the line. isComposing: Enter confirms a character in Japanese or Chinese.
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) send(e); }} />
          <button className="neon-btn-primary !w-auto shrink-0" disabled={busy || !body.trim()} aria-label="Send">
            {busy ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
            {price && (price.cost_energy
              ? <span className="text-mcz-ember">−{price.cost_energy} {ENERGY}</span>
              : <span className="text-emerald-300">Free</span>)}
          </button>
        </div>
        <CharLimit cl={cl} value={body} />
        {price?.cold && <p className="text-[10px] text-white/45">First message to someone new costs ⚡; once they reply, it's free. Not sent means not charged.</p>}
      </form>
    </div>
  );
}
