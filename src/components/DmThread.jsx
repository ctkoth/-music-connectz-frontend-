// One conversation, drawn from GET messages/?with=<name>. Decides nothing: the edit window left, Sent/Seen,
// the 50 moods and their groups, the pin ceiling and every refusal are the server's (messages_view.py).
import { useCallback, useEffect, useState } from "react";
import { Loader2, Pin, Quote, Flag, Send } from "lucide-react";
import { api } from "../api.js";
import { ENERGY } from "../resources.js";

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

  const load = useCallback(() => api(`/api/economy/messages/?with=${encodeURIComponent(peer)}`)
    .then((r) => { setD(r); setTick(0); }).catch((e) => setNote(e.message)), [peer]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  useEffect(() => {
    api(`/api/economy/messages/?cost_for=${encodeURIComponent(peer)}`).then(setPrice).catch(() => {});
  }, [peer]);

  async function act(path, bodyObj, after) {
    setNote("");
    try { const r = await api(path, { method: "POST", body: bodyObj }); after?.(r); await load(); }
    catch (e) { setNote(e.message || "That didn't work."); }
  }
  const react = (m, mood) => { setOpen(null); act(`/api/economy/messages/${m.id}/react/`, { mood }); };
  async function send(e) {
    e.preventDefault();
    if (!body.trim()) return;
    await act("/api/economy/messages/", { to: peer, body, ...(quote ? { reply_to: quote.id } : {}) },
      () => { setBody(""); setQuote(null); });
  }
  async function saveEdit() {
    await act("/api/economy/messages/", { edit_id: editing.id, body: editing.draft }, () => setEditing(null));
  }

  if (!d) return <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p>;
  const quick = d.quick_moods || [];
  const emoji = Object.fromEntries((d.moods || []).map((m) => [m.key, m.emoji]));
  const groups = [...new Set((d.moods || []).map((m) => m.group))];

  return (
    <div className="neon-frame space-y-3 p-4" data-tour="messagez-thread">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Chat with @{peer}</h3>
        <button className="pill text-[11px]" onClick={onClose}>Back to lists</button>
      </div>
      {d.pinned?.length > 0 && (
        <div className="rounded border border-mcz-gold/40 p-2 text-xs">
          <p className="mb-1 text-mcz-gold">📌 Pinned ({d.pinned.length} of {d.pin_max})</p>
          {d.pinned.map((m) => <p key={m.id} className="truncate">@{m.from}: {m.body}</p>)}
        </div>
      )}
      <div className="max-h-[60vh] space-y-3 overflow-y-auto">
        {d.messages.map((m) => {
          const left = m.mine && m.edit_seconds_left != null ? Math.max(0, m.edit_seconds_left - tick) : 0;
          const counts = m.reactions?.counts || {};
          const mine = m.reactions?.mine;
          return (
            <div key={m.id} className={`text-sm ${m.mine ? "text-right" : ""}`}>
              {m.reply_to && <p className="text-[11px] text-white/45">↩ @{m.reply_to.from}: {m.reply_to.body}</p>}
              {editing?.id === m.id ? (
                <div className="space-y-1">
                  <textarea className="neon-input" rows={2} value={editing.draft} aria-label="Edit your message"
                            onChange={(e) => setEditing({ ...editing, draft: e.target.value })} />
                  <button className="pill text-[11px]" onClick={saveEdit}>Save changes · Free</button>
                  <button className="pill ml-1 text-[11px]" onClick={() => setEditing(null)}>Cancel</button>
                </div>
              ) : (
                <p className={`inline-block rounded-lg px-3 py-1.5 ${m.mine ? "bg-mcz-cyan/15" : "bg-white/10"}`}>
                  {m.pinned && "📌 "}{m.body}
                </p>
              )}
              <p className="text-[10px] text-white/35">
                {m.edited_at && "edited · "}
                {m.mine && m.status && <span>{m.status.state === "seen" ? `Seen ${new Date(m.status.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : "Sent"}</span>}
              </p>
              {Object.keys(counts).length > 0 && (
                <p className="text-xs">{Object.entries(counts).map(([k, n]) => <span key={k} className="mr-2">{emoji[k]} {n}</span>)}</p>
              )}
              <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px]" style={{ justifyContent: m.mine ? "flex-end" : "flex-start" }}>
                {quick.map((k) => (
                  <button key={k} aria-label={`React ${k}`} className={`rounded px-1 ${mine === k ? "bg-mcz-cyan/30" : "hover:bg-white/10"}`}
                          onClick={() => react(m, k)}>{emoji[k]}</button>
                ))}
                <button className="rounded px-1 hover:bg-white/10" onClick={() => setOpen(open === m.id ? null : m.id)}>＋ all 50</button>
                <button title="Quote" onClick={() => setQuote(m)}><Quote size={12} /></button>
                <button title={m.pinned ? "Unpin" : "Pin"} onClick={() => act(`/api/economy/messages/${m.id}/pin/`, { pinned: !m.pinned })}><Pin size={12} /></button>
                {!m.mine && <button title="Report" onClick={() => window.confirm("Report this message? They are not told.") &&
                  act(`/api/economy/messages/${m.id}/report/`, { reason: "other" }, (r) => setNote(r.note))}><Flag size={12} /></button>}
                {m.mine && left > 0 && !editing && (
                  <button className="text-white/55 hover:text-mcz-cyan" onClick={() => setEditing({ id: m.id, draft: m.body })}>
                    Edit · {mmss(left)} left
                  </button>
                )}
              </div>
              {open === m.id && (
                <div className="mt-1 max-h-40 space-y-1 overflow-y-auto rounded border border-white/10 p-2 text-left">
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
          );
        })}
      </div>
      {note && <p className="text-[11px] text-mcz-gold">{note}</p>}
      <form onSubmit={send} className="space-y-1">
        {quote && <p className="text-[11px] text-white/50">↩ Replying to @{quote.from}: {quote.body.slice(0, 80)}
          <button type="button" className="ml-2 underline" onClick={() => setQuote(null)}>remove</button></p>}
        <textarea className="neon-input" rows={2} value={body} onChange={(e) => setBody(e.target.value)} aria-label={`Message @${peer}`} />
        <button className="neon-btn-primary"><Send size={14} /> Send
          {price && (price.cost_energy
            ? <span className="ml-2 text-mcz-ember">−{price.cost_energy} {ENERGY}</span>
            : <span className="ml-2 text-emerald-300">Free</span>)}
        </button>
        <p className="text-[10px] text-white/40">{price?.cold ? "First message to someone new costs ⚡; once they reply, it's free. Not sent means not charged." : "Replies and ongoing chats are free."}</p>
      </form>
    </div>
  );
}
