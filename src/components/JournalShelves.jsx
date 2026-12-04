import { useState } from "react";
import { Plus, Star, Trash2, Pencil } from "lucide-react";
import { api } from "../api.js";
import { asList } from "../shape.js";
import { canMake, deleteWarning, quotaLine, toneFor } from "../journalShelves.js";

// The shelf bar: All / Main journal / each journal / Starred, with the counts the server tallied, and a manager to
// make, rename, recolour and delete journals. Decides nothing — the plan's count, whose shelf is whose, and what a
// delete does are the server's; the note it serves says a journal is a shelf and not a lock.
export default function JournalShelves({ shelves, shelf, starred, onShelf, onStarred, onChanged, flash }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState("");
  const [editId, setEditId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (!shelves) return null;
  const list = asList(shelves.journals);
  const colors = asList(shelves.colors);
  const room = canMake(shelves);

  async function call(fn) {
    setBusy(true); setErr("");
    try { await fn(); } catch (e) { setErr(e.message || "Couldn't do that."); } finally { setBusy(false); }
  }
  const make = () => call(async () => {
    const body = editId ? { id: editId, name } : { name, ...(color ? { color } : {}) };
    if (editId && color) body.color = color;
    await api("/api/economy/journalz/journals/", { method: "POST", body });
    flash(editId ? "Journal updated." : "Journal made. New entries still start private.");
    setName(""); setColor(""); setEditId(null);
    onChanged();
  });
  const remove = (j) => {
    if (!window.confirm(deleteWarning(j))) return;
    call(async () => {
      const r = await api(`/api/economy/journalz/journals/${j.id}/`, { method: "DELETE" });
      flash(r.note || "Journal deleted.");
      if (String(shelf) === String(j.id)) onShelf("");
      onChanged();
    });
  };
  const chip = (active, tone) =>
    `pill text-[11px] ${active ? "!border-mcz-cyan/70 !text-white" : tone || ""}`;

  return (
    <div className="space-y-2" data-tour="journalz-journals">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Journals">
        <button className={chip(!shelf && !starred)} onClick={() => { onShelf(""); onStarred(false); }}>All</button>
        <button className={chip(shelf === "main" && !starred)} onClick={() => { onShelf("main"); onStarred(false); }}>
          Main journal · {shelves.main?.entries ?? 0}
        </button>
        {list.map((j) => (
          <button key={j.id} className={chip(String(shelf) === String(j.id) && !starred, toneFor(j.color))}
                  onClick={() => { onShelf(String(j.id)); onStarred(false); }}>
            {j.name} · {j.entries}
          </button>
        ))}
        <button className={chip(starred)} onClick={() => onStarred(!starred)} aria-pressed={starred}>
          <Star size={11} className="mr-1 inline" fill={starred ? "currentColor" : "none"} />Starred · {shelves.starred ?? 0}
        </button>
        <button className="pill !py-0.5 text-[10px] text-white/70" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? "Done" : "Manage journals"}
        </button>
      </div>

      {open && (
        <div className="re-card space-y-2 text-[12px]">
          <p className="text-white/70">
            {quotaLine(shelves)}
            {shelves.limit != null && shelves.next_tiers ? ` · ${shelves.next_tiers}` : ""}
            {" · "}<span className="text-emerald-300">Free</span>
          </p>
          <p className="text-[11px] leading-relaxed text-white/50">{shelves.note}</p>
          {list.map((j) => (
            <div key={j.id} className="flex flex-wrap items-center gap-2">
              <span className={`pill !py-0 text-[11px] ${toneFor(j.color)}`}>{j.name}</span>
              <span className="text-[10px] text-white/50">{j.entries} entr{j.entries === 1 ? "y" : "ies"}</span>
              <button className="ml-auto text-white/55 hover:text-mcz-cyan" title="Rename or recolour"
                      onClick={() => { setEditId(j.id); setName(j.name); setColor(j.color); }}><Pencil size={12} /></button>
              <button className="text-white/40 hover:text-mcz-ember" title="Delete — its entries move to your main journal"
                      onClick={() => remove(j)} disabled={busy}><Trash2 size={12} /></button>
            </div>
          ))}
          {(room || editId) ? (
            <div className="flex flex-wrap items-center gap-2">
              <input className="neon-input !w-44 !py-1 text-[11px]" placeholder={editId ? "New name" : "Name a journal"}
                     maxLength={40} value={name} onChange={(e) => setName(e.target.value)}
                     onKeyDown={(e) => e.key === "Enter" && name.trim() && make()} />
              {colors.map((c) => (
                <button key={c} type="button" aria-label={`Colour ${c}`} aria-pressed={color === c}
                        onClick={() => setColor(color === c ? "" : c)}
                        className={`h-5 w-5 rounded-full border-2 ${toneFor(c)} ${color === c ? "bg-white/30" : ""}`} />
              ))}
              <button className="re-btn !w-auto px-3 text-[11px]" disabled={busy || !name.trim()} onClick={make}>
                <Plus size={12} /> {editId ? " Save" : " Make it"} <span className="ml-1 text-emerald-300">Free</span>
              </button>
              {editId && <button className="text-[11px] underline" onClick={() => { setEditId(null); setName(""); setColor(""); }}>Cancel</button>}
            </div>
          ) : (
            <p className="text-[11px] text-mcz-gold">
              That's the most your plan keeps beside your main journal — every journal you have stays, and only a new one is held.
            </p>
          )}
          {err && <p role="alert" className="text-[11px] text-mcz-ember">{err}</p>}
        </div>
      )}
    </div>
  );
}
