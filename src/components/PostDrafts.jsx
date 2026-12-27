// Posts waiting for their time, and drafts. Everything here is the server's (postdrafts.py): how many may wait, when one
// can go out, why one came back.
import { useState } from "react";
import { Clock, Loader2, Pencil, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { whenText } from "../postFeed.js";

const URL = "/api/economy/postz/drafts/";

export default function PostDrafts({ data, onData, onOpen, onPosted, openId }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(0);
  const [msg, setMsg] = useState("");
  const all = [...data.scheduled, ...data.drafts];
  if (!all.length) return null;
  const back = data.drafts.filter((d) => d.note).length;

  async function act(d, method) {
    setBusy(d.id); setMsg("");
    try {
      const r = await api(`${URL}${d.id}/`, { method });
      onData(r);
      if (r.post) onPosted(r.post);
    } catch (e) { setMsg(e.message || "That didn't go through. Nothing changed."); }
    setBusy(0);
  }

  return (
    <section className="re-card space-y-3" data-tour="postz-drafts">
      <button type="button" className="flex w-full flex-wrap items-center gap-x-2 text-left text-sm font-bold" aria-expanded={open || back > 0} onClick={() => setOpen(!open)}>
        <Clock size={15} className="text-mcz-cyan" />
        {[data.scheduled.length && `${data.scheduled.length} scheduled`, data.drafts.length && `${data.drafts.length} draft${data.drafts.length === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}
        <span className="ml-auto text-xs font-normal text-white/60">{open || back > 0 ? "" : "Show"}</span>
      </button>
      {(open || back > 0) && (
        <>
          <ul className="divide-y divide-white/10">
            {all.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2.5">
                <div className="min-w-[10rem] flex-1">
                  <p className="break-words text-sm font-semibold">{d.title || "No title yet"}{openId === d.id && <span className="ml-2 text-xs font-normal text-mcz-cyan">open above</span>}</p>
                  <p className="text-xs text-white/60">{d.post_at ? `Goes out ${whenText(d.post_at)}` : "Draft"}</p>
                  {d.note && <p className="text-xs text-mcz-gold">Didn't go out: {d.note}</p>}
                </div>
                <button type="button" className="pill inline-flex items-center gap-1 whitespace-nowrap !text-xs" disabled={!!busy} onClick={() => onOpen(d)}><Pencil size={12} /> Open</button>
                {d.title && <button type="button" className="pill inline-flex items-center gap-1 whitespace-nowrap !text-xs" disabled={!!busy} onClick={() => act(d, "POST")}>{busy === d.id ? <Loader2 size={12} className="animate-spin" /> : null} Post now</button>}
                <button type="button" className="p-2 text-white/60 hover:text-mcz-ember" disabled={!!busy} aria-label={`Delete ${d.title || "this draft"}`}
                        onClick={() => window.confirm(`Delete "${d.title || "this draft"}"? It won't go out, and this can't be undone.`) && act(d, "DELETE")}><Trash2 size={15} /></button>
              </li>
            ))}
          </ul>
          {msg && <p role="alert" className="text-sm text-mcz-gold">{msg}</p>}
          <p className="text-xs text-white/60">
            {data.limit != null && `${data.used} of ${data.limit} waiting on your plan${data.next ? ` (${data.next})` : ""}. `}{data.note}
          </p>
        </>
      )}
    </section>
  );
}
