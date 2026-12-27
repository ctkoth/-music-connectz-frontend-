import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ImagePlus, X } from "lucide-react";
import { useUploadLimit } from "../limits.js";
import { roomFor, shift, takeWhatFits } from "../journalMedia.js";

const ICON = { audio: "🎙️ Recording", video: "🎬 Video", text: "📝 Script" };
let nextKey = 0;
export const newKey = () => `n${++nextKey}`;

// What is on this entry: pictures picked here (several at once), and, when editing, everything it already holds. Any of
// them can be moved or taken off. Nothing is uploaded until the entry is saved. The plan's number and the file-size cap
// are the server's. `others` is what the recorder form below is holding, which counts toward the same number.
export default function EntryAttachments({ value, onChange, cap, original = 0, others = 0, noun = "entry", what = "attachments", onPlan = true }) {
  const input = useRef(null);
  const upload = useUploadLimit();
  const [msg, setMsg] = useState("");
  const urls = useRef(new Set());
  useEffect(() => { const u = urls.current; return () => u.forEach((x) => URL.revokeObjectURL(x)); }, []);
  const room = roomFor({ cap, original, held: value.length + others });

  function pick(files) {
    const notes = [];
    const good = [...files].filter((f) => {
      if (!f.type.startsWith("image/")) { notes.push(`${f.name} isn't a picture.`); return false; }
      const p = upload.check(f);
      if (p) notes.push(`${f.name}: ${p.msg}`);
      return !p;
    });
    const { fit, left } = takeWhatFits(good, room);
    if (left) notes.push(`${left} didn't fit: ${cap} ${what} ${noun === "entry" ? "an" : "a"} ${noun}${onPlan ? " on your plan" : ""}.`);
    setMsg(notes.join(" "));
    if (!fit.length) return;
    onChange([...value, ...fit.map((blob) => {
      const url = URL.createObjectURL(blob);
      urls.current.add(url);
      return { key: newKey(), type: "image", title: blob.name.slice(0, 160), blob, url };
    })]);
  }

  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-3" data-tour="journalz-attachments">
      <input ref={input} type="file" accept="image/*" multiple className="hidden" aria-label="Pick pictures"
             onChange={(e) => { const f = [...e.target.files]; e.target.value = ""; pick(f); }} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="re-btn re-btn-gold !w-auto px-3 text-xs" disabled={room === 0} onClick={() => input.current?.click()}>
          <ImagePlus size={14} /> Add pictures
        </button>
        <span className="text-[11px] text-white/60">
          Free · several at once{Number.isInteger(cap) && ` · ${value.length + others} of ${Math.max(cap, original)} ${what}`}
        </span>
      </div>
      {room === 0 && <p className="text-[11px] text-white/60">That's all this {noun} can hold{onPlan ? " on your plan" : ""}. Everything on it stays.</p>}
      {value.length > 0 && (
        <ul className="grid grid-cols-3 gap-2">
          {value.map((a, i) => (
            <li key={a.key} className="space-y-1">
              <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-white/5">
                {a.type === "image"
                  ? <img src={a.url} alt={a.title || `Picture ${i + 1}`} className="h-full w-full object-cover" />
                  : <span className="p-1 text-center text-[11px] text-white/70">{ICON[a.type] || a.type}</span>}
              </div>
              <div className="flex justify-between">
                <button type="button" className="p-1.5 text-white/60 disabled:opacity-25" disabled={i === 0} aria-label={`Move attachment ${i + 1} earlier`} onClick={() => onChange(shift(value, i, -1))}><ChevronLeft size={15} /></button>
                <button type="button" className="p-1.5 text-white/60 hover:text-mcz-ember" aria-label={`Take attachment ${i + 1} off`} onClick={() => { setMsg(""); onChange(value.filter((x) => x.key !== a.key)); }}><X size={15} /></button>
                <button type="button" className="p-1.5 text-white/60 disabled:opacity-25" disabled={i === value.length - 1} aria-label={`Move attachment ${i + 1} later`} onClick={() => onChange(shift(value, i, 1))}><ChevronRight size={15} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {original > 0 && <p className="text-[11px] text-white/50">Nothing comes off until you save. A file you take off stays in FileZ.</p>}
      {msg && <p role="alert" className="text-[11px] text-mcz-ember">{msg}</p>}
    </div>
  );
}
