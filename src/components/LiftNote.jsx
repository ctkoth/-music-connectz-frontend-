// BodieZ: a note that stays with a lift ("seat at 4"), shown the next time the lift comes up. Private, free, scores nothing.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { noteBody, noteCount } from "../bodiezNotes.js";

// One read for every card on the screen, kept fresh by the saves made here.
let cache = null, inflight = null;
const listeners = new Set();
function loadAll() {
  if (cache) return Promise.resolve(cache);
  inflight = inflight || api("/api/economy/bodiez/lift-notes/").then((r) => { cache = r; return r; }).catch(() => { inflight = null; return null; });
  return inflight;
}

export default function LiftNote({ exerciseId }) {
  const [info, setInfo] = useState(cache);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => {
    let live = true;
    const sync = () => live && setInfo(cache ? { ...cache } : cache);
    listeners.add(sync);
    loadAll().then(sync);
    return () => { live = false; listeners.delete(sync); };
  }, []);
  if (!info) return null;                                  // an older server, or a failed read: nothing to show
  const saved = info.notes?.[String(exerciseId)] || "";
  async function save(value = text) {
    try {
      const out = await api(`/api/economy/bodiez/exercises/${exerciseId}/note/`, { method: "PUT", body: noteBody(value) });
      const notes = { ...(cache.notes || {}) };
      if (out.text) notes[String(exerciseId)] = out.text; else delete notes[String(exerciseId)];
      cache = { ...cache, notes };
      listeners.forEach((f) => f());
      setErr(""); setEditing(false);
    } catch (e) { setErr(e.message || "That didn't save."); }
  }
  if (!editing) {
    return (
      <div className="text-[11px]" data-tour="bodiez-lift-note">
        {saved && <p className="rounded-md border border-amber-300/30 bg-amber-300/10 px-2 py-1 text-amber-100">📝 {saved}</p>}
        <button className="mt-0.5 text-mcz-cyan hover:underline" onClick={() => { setText(saved); setEditing(true); }}>{saved ? "Edit note" : "+ Note for this lift"}</button>
      </div>
    );
  }
  return (
    <div className="space-y-1 text-[11px]" data-tour="bodiez-lift-note">
      <textarea className="neon-input w-full" rows={2} maxLength={info.max || 500} value={text} placeholder="seat at 4, go lighter on the left knee…" onChange={(e) => setText(e.target.value)} />
      <p className="text-white/50">{info.note} {noteCount(text, info.max || 500)}</p>
      {err && <p role="alert" className="text-mcz-ember">{err}</p>}
      <div className="flex gap-2">
        <button className="pill !text-[11px]" onClick={() => save()}>Save note</button>
        <button className="text-white/60 hover:underline" onClick={() => setEditing(false)}>Cancel</button>
        {saved && <button className="ml-auto text-mcz-ember hover:underline" onClick={() => save("")}>Remove</button>}
      </div>
    </div>
  );
}
