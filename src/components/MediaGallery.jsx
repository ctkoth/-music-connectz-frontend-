import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { byKind } from "../journalMedia.js";

// One picture at a time, over everything. Portaled to <body>: a card with a backdrop blur would otherwise hold it inside itself.
export function Lightbox({ shots, index, onIndex, onClose, children = null }) {
  const shot = shots[index];
  useEffect(() => {
    const k = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && index > 0) onIndex(index - 1);
      if (e.key === "ArrowRight" && index < shots.length - 1) onIndex(index + 1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [index, shots.length, onIndex, onClose]);
  if (!shot) return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`Picture ${index + 1} of ${shots.length}`} onClick={onClose}
         className="fixed inset-0 z-[100] flex flex-col bg-black/90 p-3">
      <div className="flex items-center justify-between gap-2 text-xs text-white/70" onClick={(e) => e.stopPropagation()}>
        <span>{index + 1} of {shots.length}</span>
        <button type="button" autoFocus onClick={onClose} className="pill">Close ✕</button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center py-2">
        <img src={shot.url} alt={shot.title || "Attached picture"} className="max-h-full max-w-full rounded-lg object-contain"
             onClick={(e) => e.stopPropagation()} />
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="pill disabled:opacity-30" disabled={index === 0} onClick={() => onIndex(index - 1)} aria-label="Previous picture"><ChevronLeft size={16} /></button>
        {children}
        <button type="button" className="pill disabled:opacity-30" disabled={index >= shots.length - 1} onClick={() => onIndex(index + 1)} aria-label="Next picture"><ChevronRight size={16} /></button>
      </div>
    </div>, document.body);
}

// Everything attached, not only the first of each kind. One picture is drawn whole; several are a grid that opens.
export default function MediaGallery({ items, className = "" }) {
  const [at, setAt] = useState(null);
  const g = byKind(items);
  return (
    <div className={`space-y-2 ${className}`}>
      {g.image.length === 1 && (
        <button type="button" onClick={() => setAt(0)} aria-label="Open the picture" className="block">
          <img src={g.image[0].url} alt={g.image[0].title || ""} loading="lazy" className="max-h-72 rounded-lg" />
        </button>
      )}
      {g.image.length > 1 && (
        <div className="grid grid-cols-3 gap-1.5">
          {g.image.map((p, i) => (
            <button key={i} type="button" onClick={() => setAt(i)} aria-label={`Open picture ${i + 1} of ${g.image.length}`}
                    className="aspect-square overflow-hidden rounded-lg bg-white/5">
              <img src={p.url} alt={p.title || ""} loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
      {g.audio.map((a, i) => <audio key={`a${i}`} src={a.url} controls className="w-full" />)}
      {g.video.map((v, i) => <video key={`v${i}`} src={v.url} controls className="max-h-72 w-full rounded-lg" />)}
      {g.text.map((t, i) => (
        <p key={`t${i}`} className="whitespace-pre-wrap rounded-xl border border-white/[0.06] bg-black/20 p-3 text-[13px] leading-relaxed text-white/70">{t.lyrics}</p>
      ))}
      {at !== null && <Lightbox shots={g.image} index={at} onIndex={setAt} onClose={() => setAt(null)} />}
    </div>
  );
}
