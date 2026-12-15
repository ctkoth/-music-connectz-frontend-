// Studio Dragon's scratch pads: try another arrangement of the same song, and come back. States before any press what it does:
// saving copies the arrangement (not the sound), opening swaps one in and keeps the one it replaces, and Undo reverses either.
import { useState } from "react";
import { padsOf, isOpen, MAX_PADS } from "./scratch.js";

export default function ScratchPads({ session, disabled, onSave, onOpen, onRename, onDelete }) {
  const [name, setName] = useState("");
  const pads = padsOf(session);
  const full = pads.length >= MAX_PADS;
  return (
    <div className="space-y-1.5 rounded-lg border border-white/10 bg-black/20 px-2 py-1.5 text-xs" data-tour="dragon-scratch">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-white/80">📝 Scratch pads · {pads.length} of {MAX_PADS}</span>
        <input className="neon-input !w-36 !py-0.5" value={name} maxLength={40} placeholder="Name this idea" aria-label="Scratch pad name" onChange={(e) => setName(e.target.value)} />
        <button type="button" className="re-btn !w-auto px-2" disabled={disabled || full} onClick={() => { onSave(name); setName(""); }}
                title="Copies the tracks, sections and markers as they are now. The sound is shared, so it adds almost no size.">Save this arrangement · free</button>
      </div>
      <p className="text-white/45">Opening a pad swaps it in and keeps what you had as its own pad. Nothing is charged; Undo reverses either.{full ? " Full: delete one to save another." : ""}</p>
      {pads.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {pads.map((p) => (
            <li key={p.id} className={`flex items-center gap-1 rounded-md border px-1.5 py-0.5 ${isOpen(session, p) ? "border-emerald-300/60 text-white" : "border-white/15 text-white/70"}`}>
              <button type="button" className="hover:text-white disabled:opacity-40" disabled={disabled || isOpen(session, p)} onClick={() => onOpen(p.id)}
                      title={isOpen(session, p) ? "This is the arrangement on screen" : "Swap this arrangement in"}>{p.name}{isOpen(session, p) ? " ✓" : ""}</button>
              <button type="button" className="text-white/40 hover:text-white" aria-label={`Rename ${p.name}`} onClick={() => { const n = window.prompt("Name this pad", p.name); if (n) onRename(p.id, n); }}>✎</button>
              <button type="button" className="text-white/40 hover:text-mcz-ember" aria-label={`Delete ${p.name}`} onClick={() => { if (window.confirm(`Delete "${p.name}"? The song on screen is not touched.`)) onDelete(p.id); }}>✕</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
