// Something you already made, or a file already in your FileZ, to put on a message. The list is the server's (messages/attach/).
import { useEffect, useRef, useState } from "react";
import { FileText, Image as Picture, Loader2, Music, Video, X } from "lucide-react";
import { api } from "../api.js";
import { sizeLabel } from "../recorder.js";

const ICON = { image: Picture, audio: Music, video: Video, file: FileText };

export default function AttachPicker({ room, onThing, onFile, onClose }) {
  const [q, setQ] = useState(""), [d, setD] = useState(null), [err, setErr] = useState(""), turn = useRef(0);
  useEffect(() => {
    const mine = ++turn.current;
    const t = setTimeout(() => api(`/api/economy/messages/attach/${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`).then((r) => { if (mine === turn.current) { setD(r); setErr(""); } }).catch((e) => mine === turn.current && setErr(e.message)), d ? 250 : 0);
    return () => clearTimeout(t);
  }, [q]);        // eslint-disable-line react-hooks/exhaustive-deps
  const row = "flex min-h-[44px] w-full items-center gap-3 rounded-lg px-2 text-left text-sm hover:bg-white/10 disabled:opacity-40";
  return (
    <div className="space-y-2 rounded-2xl border border-white/15 bg-[#171321] p-3" role="dialog" aria-label="Add something you made">
      <div className="flex items-center gap-2">
        <input type="search" autoFocus className="neon-input flex-1" data-noemoji placeholder="Find something you made" aria-label="Find something you made" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" className="p-3 text-white/70 hover:text-white" aria-label="Close" onClick={onClose}><X size={18} /></button>
      </div>
      <div className="max-h-64 overflow-y-auto overscroll-contain">
        {err && <p role="alert" className="text-sm text-mcz-gold">{err}</p>}
        {!d && !err && <p className="p-2 text-sm text-white/60"><Loader2 size={14} className="mr-1 inline animate-spin" />Loading…</p>}
        {d && !d.things.length && !d.files.length && <p className="p-2 text-sm text-white/70">{q.trim() ? "Nothing of yours matches that." : "Nothing here yet. What you post, save and share shows up here."}</p>}
        {d?.things.map((t) => <button key={t.item} type="button" className={row} onClick={() => onThing(t)}><span className="min-w-0 flex-1 truncate">{t.title}</span><span className="shrink-0 text-xs text-white/60">{t.label}</span></button>)}
        {d?.files.length > 0 && <p className="px-2 pb-1 pt-3 text-xs text-white/60">Your files</p>}
        {d?.files.map((f) => { const I = ICON[f.type] || FileText; return <button key={f.url} type="button" className={row} disabled={room < 1} onClick={() => onFile(f)}><I size={16} className="shrink-0 text-mcz-cyan" /><span className="min-w-0 flex-1 truncate">{f.title}</span><span className="shrink-0 text-xs text-white/60">{sizeLabel(f.size)}</span></button>; })}
      </div>
    </div>
  );
}
