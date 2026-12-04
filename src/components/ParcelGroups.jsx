import { useEffect, useRef, useState } from "react";
import { Loader2, Trash2, UserPlus, Users, X } from "lucide-react";
import { api } from "../api.js";
import { groupsFull, heldLine, refusedLine } from "../parcelContent.js";

// Parcel Primate groups: lists of FOLLOWERS you pick by hand, to send to as one audience. The rules are the server's
// (parcel.py): only a current follower can be added, a group reaches only people who still follow and haven't blocked
// either way, nobody is told they're in one, and the plan sets how many groups. This draws what it sent and says,
// before anything is pressed, that it is free and what a group can and cannot do.

const URL = "/api/economy/parcel/";

export default function ParcelGroups({ onChange }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [sel, setSel] = useState(null);          // the opened group (with members)
  const [q, setQ] = useState("");
  const [found, setFound] = useState([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const ticket = useRef(0);

  const refresh = () => api(`${URL}groups/`).then((r) => { setD(r); if (r.groups.length) setOpen(true); onChange?.(); }).catch((e) => setErr(e.message));
  useEffect(() => { refresh(); /* eslint-disable-next-line */ }, []);

  // One request per pause in typing, and a slow old answer can never overwrite a newer one.
  useEffect(() => {
    if (!sel) return undefined;
    const my = ++ticket.current;
    const t = setTimeout(() => {
      api(`${URL}followers/?q=${encodeURIComponent(q.trim())}`).then((r) => { if (my === ticket.current) setFound(r.followers); }).catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [q, sel?.id]);

  if (!d) return err ? <p className="text-xs text-mcz-ember">{err}</p> : null;

  const run = async (fn) => {
    setBusy(true); setErr(""); setNote("");
    try { await fn(); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const create = () => run(async () => {
    const r = await api(`${URL}groups/`, { method: "POST", body: { name: name.trim() } });
    setName(""); setSel(r.group); setD({ ...d, groups: r.groups, group_limit: r.group_limit }); onChange?.();
  });
  const patch = (body) => run(async () => {
    const r = await api(`${URL}groups/${sel.id}/`, { method: "PATCH", body });
    setSel(r.group); setD({ ...d, groups: r.groups });
    setNote(refusedLine(r.refused)); onChange?.();
  });
  const del = (g) => {
    if (!window.confirm(`Delete the group “${g.name}”? The people stay your followers; only the list goes.`)) return;
    run(async () => {
      const r = await api(`${URL}groups/${g.id}/`, { method: "DELETE" });
      if (sel?.id === g.id) setSel(null);
      setD({ ...d, groups: r.groups }); onChange?.();
    });
  };
  const openGroup = (g) => run(async () => { const r = await api(`${URL}groups/${g.id}/`); setSel(r.group); setQ(""); });

  const full = groupsFull(d.groups, d.group_limit);
  const inGroup = new Set((sel?.members || []).map((m) => m.username));
  const input = "neon-input !py-1 text-xs";

  return (
    <section className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-3 text-xs" data-tour="parcel-groups">
      <button className="flex w-full flex-wrap items-center gap-1 text-left font-semibold" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Users size={13} className="text-mcz-cyan" /> Groups
        <span className="font-normal text-white/50">· pick followers by hand and send to them as one list · free</span>
      </button>
      {open && (
        <div className="space-y-2">
          <p className="leading-relaxed text-white/60">{d.groups_note}</p>
          <p className="text-white/50">
            {d.groups.length} of {d.group_limit == null ? "as many as you like" : d.group_limit} groups on your plan
            {full ? " — every group you have stays; delete one or upgrade to make another." : "."}
          </p>

          {d.groups.map((g) => (
            <div key={g.id} className={`flex flex-wrap items-center gap-2 rounded-lg border p-2 ${sel?.id === g.id ? "border-mcz-cyan/50" : "border-white/10"}`}>
              <button className="min-w-0 flex-1 text-left" onClick={() => (sel?.id === g.id ? setSel(null) : openGroup(g))} aria-expanded={sel?.id === g.id}>
                <b className="text-white">{g.name}</b>
                <span className="block text-white/55">{heldLine(g)}</span>
              </button>
              <button className="re-link text-mcz-ember" aria-label={`Delete ${g.name}`} onClick={() => del(g)}><Trash2 size={13} /></button>
            </div>
          ))}

          {sel && (
            <div className="space-y-2 rounded-lg bg-white/5 p-2">
              <div className="flex flex-wrap gap-2">
                <input className={`${input} min-w-0 flex-1`} defaultValue={sel.name} maxLength={40} aria-label="Group name"
                  onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== sel.name) patch({ name: v }); }} />
                <button className="re-link" onClick={() => setSel(null)}>Close</button>
              </div>
              <p className="text-white/55">{heldLine(sel)}. Up to {d.max_members} people.</p>
              <div className="flex flex-wrap gap-1">
                {sel.members.map((m) => (
                  <span key={m.username} className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 ${m.reachable ? "border-white/20 text-white/80" : "border-amber-300/40 text-amber-300"}`}
                        title={m.reachable ? "Reached by this group" : "Stopped following, or a block stands — not reached"}>
                    @{m.username}
                    <button aria-label={`Remove @${m.username}`} onClick={() => patch({ remove: [m.username] })}><X size={11} /></button>
                  </span>
                ))}
              </div>
              <input className={`${input} w-full`} placeholder="Find one of your followers…" value={q} onChange={(e) => setQ(e.target.value)} />
              <div className="flex flex-wrap gap-1">
                {found.filter((u) => !inGroup.has(u)).map((u) => (
                  <button key={u} disabled={busy} className="inline-flex items-center gap-1 rounded-full border border-mcz-cyan/40 px-2 py-0.5 text-mcz-cyan"
                          onClick={() => patch({ add: [u] })}><UserPlus size={11} /> @{u}</button>
                ))}
                {!found.filter((u) => !inGroup.has(u)).length && (
                  <span className="text-white/45">{found.length ? "Everyone that matches is already in." : q.trim() ? "No follower of yours matches." : "You have no followers to add yet."}</span>
                )}
              </div>
            </div>
          )}

          {!full && (
            <div className="flex flex-wrap items-center gap-2">
              <input className={`${input} min-w-0 flex-1`} placeholder="New group — e.g. Superfans" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
              <button className="neon-button !py-1 text-xs" disabled={busy || !name.trim()} onClick={create}>
                {busy ? <Loader2 className="animate-spin" size={12} /> : "Make group"} · free
              </button>
            </div>
          )}
          {note && <p className="text-amber-300">{note}</p>}
          {err && <p className="text-mcz-ember">{err}</p>}
        </div>
      )}
    </section>
  );
}
