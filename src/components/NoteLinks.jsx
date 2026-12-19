// SentenceZ's [[links]] for one note: where it points, who points at it, and a way to make a note a link names that does not exist
// yet. Free. The server resolves titles and carries a link along when a note is renamed.
import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { countLine, createBody, linkText, linksUrl, newNoteWid, outLine } from "../noteLinks.js";

export default function NoteLinks({ wid, text, others, onOpen, onInsert }) {
  const [open, setOpen] = useState(false);
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => api(linksUrl(wid)).then((r) => { setD(r); setErr(""); }).catch((e) => setErr(e.message || "Couldn't read the links.")), [wid]);
  useEffect(() => { if (!open) return undefined; const t = setTimeout(load, 1600); return () => clearTimeout(t); }, [open, text, load]);

  async function create(title) {
    const w = newNoteWid();
    try { await api(`/api/economy/works/sentencez/${w}/`, { method: "PUT", body: createBody(title) }); onOpen(w); }
    catch (e) { setErr(e.message || "Couldn't make that note."); }
  }
  return (
    <details className="rounded-lg border border-white/10 bg-white/5 p-3" data-tour="sentencez-links" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer text-xs font-semibold text-white/85">🔗 Links to other notes · free{d ? ` · ${countLine(d.out, d.back)}` : ""}</summary>
      <div className="mt-2 space-y-2 text-xs">
        <p className="text-[11px] text-white/55">{d?.note || "Write [[Another note's title]] in a note to link to it. A link follows its note if you rename it."}</p>
        {err && <p role="alert" className="text-mcz-ember">{err}</p>}
        {(others || []).length > 0 && (
          <label className="block">
            <span className="text-white/70">Add a link to…</span>
            <select className="neon-input !py-1.5 text-sm" value="" data-nomemo="true" onChange={(e) => { if (e.target.value) onInsert(linkText(e.target.value)); }}>
              <option value="">Pick a note</option>
              {others.map((n) => <option key={n.wid} value={n.name}>{n.name}</option>)}
            </select>
          </label>
        )}
        {(d?.out || []).map((o) => (
          <div key={o.title} className="flex flex-wrap items-center gap-2 rounded border border-white/10 p-2">
            <span className={`min-w-0 flex-1 ${o.wid ? "text-white" : "text-amber-300"}`}>{outLine(o)}</span>
            {o.wid ? <button type="button" className="underline text-mcz-cyan" onClick={() => onOpen(o.wid)}>Open</button>
              : <button type="button" className="underline text-mcz-cyan" onClick={() => create(o.title)}>Create it · free</button>}
          </div>
        ))}
        {d && d.back.length > 0 && <p className="text-white/70">Linked from:</p>}
        {(d?.back || []).map((b) => (
          <button key={b.wid} type="button" className="block w-full rounded border border-white/10 p-2 text-left text-white underline-offset-2 hover:underline" onClick={() => onOpen(b.wid)}>{b.name || "Untitled"}</button>
        ))}
        {d && !d.out.length && !d.back.length && <p className="text-white/50">No links yet.</p>}
      </div>
    </details>
  );
}
