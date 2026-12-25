// The videos kept on this device: the one being edited, its name, when it was last kept, and the way to the others. The keeping is store.js's.
import { useState } from "react";
import { FilePlus2, FolderOpen, Loader2, Trash2 } from "lucide-react";
import { clock } from "./project.js";

const when = (t) => new Date(t).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export default function Shelf({ name, onName, state, rows, current, busy, onOpen, onNew, onRemove }) {
  const [open, setOpen] = useState(false), others = rows.filter((r) => r.id !== current);
  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-3 text-xs" data-tour="videoz-shelf">
      <div className="flex flex-wrap items-center gap-2">
        <input className="neon-input !w-auto min-w-0 flex-1 !py-1 text-sm" value={name} maxLength={60} aria-label="Name of this video" onChange={(e) => onName(e.target.value)} />
        <button className="re-btn !w-auto px-3" disabled={busy} onClick={onNew}><FilePlus2 size={13} /> New video</button>
        {others.length > 0 && <button className="re-btn !w-auto px-3" aria-expanded={open} onClick={() => setOpen(!open)}><FolderOpen size={13} /> Your videos ({others.length})</button>}
      </div>
      <p className={state.err ? "text-mcz-ember" : "text-white/60"} role="status">
        {state.err ? `Not kept: ${state.err} Export it before you close this tab.` : state.saving ? <><Loader2 size={11} className="mr-1 inline animate-spin" />Keeping it…</> : state.at ? `Kept on this device · ${when(state.at)}. Close the tab whenever you like; it will be here.` : "Everything you do here is kept on this device as you go."}
      </p>
      {open && others.length > 0 && (
        <ul className="space-y-1">
          {others.map((r) => (
            <li key={r.id} className="flex items-center gap-2 rounded-lg bg-black/30 px-2 py-1.5">
              {r.thumb ? <img src={r.thumb} alt="" className="h-9 w-14 shrink-0 rounded object-contain" /> : <span className="h-9 w-14 shrink-0 rounded bg-white/10" />}
              <button className="min-w-0 flex-1 text-left hover:text-mcz-cyan" disabled={busy} onClick={() => { setOpen(false); onOpen(r.id); }}><span className="block truncate font-semibold">{r.name}</span><span className="text-white/50">{clock(r.length || 0)} · {when(r.updated)}</span></button>
              <button className="text-white/55 hover:text-mcz-ember" aria-label={`Delete ${r.name}`} onClick={() => { if (window.confirm(`Delete “${r.name}” and its files from this device? This can't be undone. Anything you exported or saved to FileZ stays.`)) onRemove(r.id); }}><Trash2 size={13} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
