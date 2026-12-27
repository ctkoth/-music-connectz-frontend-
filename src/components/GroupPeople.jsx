// Starting a group chat, and looking after one. Who may be asked, how many you run and every refusal are the server's (chatz.py).
import { useState } from "react";
import { Loader2, X } from "lucide-react";
import { api } from "../api.js";
import MemberName from "../MemberName.jsx";
import { peopleLine } from "../chat.js";

/** Names, typed or picked from the people you talk to. */
function PickPeople({ people, value, onChange }) {
  const [q, setQ] = useState("");
  const add = (n) => { const x = n.trim().replace(/^@/, ""); if (x && !value.some((v) => v.toLowerCase() === x.toLowerCase())) onChange([...value, x]); setQ(""); };
  const near = people.filter((p) => !value.includes(p) && p.toLowerCase().includes(q.trim().replace(/^@/, "").toLowerCase())).slice(0, 8);
  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((n) => <button key={n} type="button" className="pill inline-flex items-center gap-1.5 ring-1 ring-mcz-cyan" aria-label={`Take @${n} off`} onClick={() => onChange(value.filter((v) => v !== n))}>@{n} <X size={12} /></button>)}
        </div>
      )}
      <div className="flex gap-2">
        <input className="neon-input flex-1" placeholder="Username" aria-label="Username" value={q} autoCapitalize="none" data-noemoji onChange={(e) => setQ(e.target.value)}
               onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(q); } }} />
        <button type="button" className="re-btn !w-auto shrink-0 px-4" disabled={!q.trim()} onClick={() => add(q)}>Add</button>
      </div>
      {near.length > 0 && <div className="flex flex-wrap gap-2">{near.map((n) => <button key={n} type="button" className="pill" onClick={() => add(n)}>@{n}</button>)}</div>}
    </div>
  );
}

export function NewGroup({ groups, people, onDone, onCancel }) {
  const [name, setName] = useState("");
  const [who, setWho] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const full = groups.limit != null && groups.running >= groups.limit;
  async function go(e) {
    e.preventDefault();
    setBusy(true); setMsg("");
    try { onDone(await api("/api/economy/messages/chats/", { method: "POST", body: { name, people: who } })); }
    catch (err) { setMsg(err.message); setBusy(false); }
  }
  return (
    <form onSubmit={go} className="neon-frame space-y-3 p-4" data-tour="messagez-newgroup">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-lg font-bold">New group chat</h3>
        <button type="button" className="p-2 text-white/60 hover:text-white" aria-label="Close" onClick={onCancel}><X size={16} /></button>
      </div>
      {full ? <p className="text-sm text-white/80">You run {groups.running} group chats, which is your plan's number. Every one of them stays.{groups.next ? ` ${groups.next}.` : ""} You can still join any number.</p> : (
        <>
          <input className="neon-input" placeholder="Name of the chat" aria-label="Name of the chat" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
          <PickPeople people={people} value={who} onChange={setWho} />
          <p className="text-xs leading-relaxed text-white/65">{groups.note}{groups.limit != null ? ` You run ${groups.running} of ${groups.limit}.` : ""}</p>
          {msg && <p role="alert" className="text-sm text-mcz-gold">{msg}</p>}
          <button className="neon-btn-primary !w-auto px-5" disabled={busy || !name.trim() || !who.length}>{busy && <Loader2 className="animate-spin" size={15} />} Start it · free</button>
        </>
      )}
    </form>
  );
}

export function GroupPeople({ chat, people, onChange, onLeft }) {
  const [who, setWho] = useState([]);
  const [name, setName] = useState(null);
  const [msg, setMsg] = useState("");
  const url = `/api/economy/messages/chats/${chat.id}/`;
  const run = (path, opts, after) => { setMsg(""); return api(path, opts).then((r) => { onChange(r); after?.(r); }).catch((e) => setMsg(e.message)); };
  const link = "re-link py-2 text-sm";
  const inside = chat.people.filter((p) => !p.asked).length;
  return (
    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
      {chat.runs && (name === null
        ? <button type="button" className={link} onClick={() => setName(chat.name)}>Rename the chat</button>
        : <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); run(url, { method: "PATCH", body: { name } }, () => setName(null)); }}>
            <input className="neon-input flex-1" value={name} maxLength={60} aria-label="Name of the chat" onChange={(e) => setName(e.target.value)} />
            <button className="re-btn !w-auto shrink-0 px-4" disabled={!name.trim()}>Save</button>
          </form>)}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!chat.muted} onChange={(e) => run(url, { method: "PATCH", body: { muted: !e.target.checked } })} /> Tell me about new messages</label>
      <div>
        <p className="text-sm font-semibold">{peopleLine(inside)}</p>
        <ul className="divide-y divide-white/10">
          {chat.people.map((p) => (
            <li key={p.user} className="flex flex-wrap items-center gap-x-4 py-1.5 text-sm">
              <span className="min-w-0 flex-1"><MemberName username={p.user} /> <span className="text-white/60">{p.user === chat.owner ? "Runs it" : ""}{p.asked ? "Asked, hasn't answered" : ""}</span></span>
              {chat.runs && !p.me && !p.asked && <button type="button" className={link} onClick={() => window.confirm(`Let @${p.user} run this chat instead of you?`) && run(url, { method: "PATCH", body: { owner: p.user } })}>Let them run it</button>}
              {chat.runs && !p.me && <button type="button" className={link} onClick={() => window.confirm(`Take @${p.user} out of this chat?`) && run(`${url}people/`, { method: "DELETE", body: { user: p.user } })}>Take out</button>}
            </li>
          ))}
        </ul>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-semibold">Ask more people</p>
        <PickPeople people={people.filter((n) => !chat.people.some((p) => p.user === n))} value={who} onChange={setWho} />
        <p className="text-xs leading-relaxed text-white/65">{chat.note} Up to {chat.people_max} people.</p>
        {who.length > 0 && <button type="button" className="neon-btn-primary !w-auto px-5" onClick={() => run(`${url}people/`, { method: "POST", body: { people: who } }, (r) => { setWho([]); setMsg(r.cant.join(" ")); })}>Ask {who.length === 1 ? `@${who[0]}` : `${who.length} people`} · free</button>}
      </div>
      {msg && <p role="alert" className="text-sm text-mcz-gold">{msg}</p>}
      <button type="button" className="py-2 text-sm text-mcz-ember hover:underline"
              onClick={() => window.confirm(inside === 1 ? "Leave this chat? You're the only one in it, so it will be deleted." : `Leave “${chat.name}”?${chat.runs ? " The person who has been here longest will run it." : ""} What you wrote stays.`)
                && api(url, { method: "DELETE" }).then(onLeft).catch((e) => setMsg(e.message))}>Leave the chat</button>
    </div>
  );
}
