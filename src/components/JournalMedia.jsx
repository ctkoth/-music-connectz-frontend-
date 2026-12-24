import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { joinRows, monthsOf } from "../journalMedia.js";
import { Lightbox } from "./MediaGallery.jsx";

// Every picture, video and recording in the diary, under month headings. The server picks what is here and counts it;
// each one leads back to the entry it is on.
export default function JournalMedia({ shelf, onOpenDay }) {
  const [kind, setKind] = useState("image");
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [at, setAt] = useState(null);
  const ticket = useRef(0);
  const url = (off) => `/api/economy/journalz/media/?kind=${kind}${shelf ? `&journal=${encodeURIComponent(shelf)}` : ""}${off ? `&offset=${off}` : ""}`;

  useEffect(() => {
    const t = ++ticket.current;
    setErr(""); setAt(null); setBusy(false);
    api(url(0)).then((r) => { if (t === ticket.current) setD(r); })
      .catch((e) => { if (t === ticket.current) { setD(null); setErr(e.message || "Couldn't load your pictures."); } });
    return () => { ticket.current += 1; };
  }, [kind, shelf]); // eslint-disable-line react-hooks/exhaustive-deps

  function older() {
    const t = ticket.current;
    setBusy(true);
    api(url(d.next_offset)).then((r) => { if (t === ticket.current) { setErr(""); setD((cur) => ({ ...r, items: joinRows(cur.items, r.items) })); } })
      .catch((e) => { if (t === ticket.current) setErr(e.message || "Couldn't load older ones."); })
      .finally(() => { if (t === ticket.current) setBusy(false); });
  }

  if (!d) return err ? <p role="alert" className="text-xs text-mcz-ember">{err}</p> : <p className="text-xs text-white/50">Loading…</p>;
  const open = (day) => { setAt(null); onOpenDay(day); };
  const shots = d.items.filter((r) => r.type === "image" && !r.missing);
  const lost = <span className="p-1 text-center text-[10px] text-white/55">File no longer on the server</span>;
  const label = d.kinds.find((k) => k.key === d.kind)?.label.toLowerCase() || "files";
  return (
    <div className="space-y-2" data-tour="journalz-media">
      <div className="flex flex-wrap gap-1.5">
        {d.kinds.map((k) => (
          <button key={k.key} type="button" aria-pressed={kind === k.key} onClick={() => setKind(k.key)}
                  className={`pill text-[11px] ${kind === k.key ? "!border-mcz-cyan/70 !text-white" : ""}`}>{k.label} · {k.count}</button>
        ))}
      </div>
      <p className="text-[11px] text-white/50">{d.note}</p>
      {!d.items.length && <p className="text-xs text-white/60">No {label} here yet. Add some when you write and they show up on this page.</p>}
      {monthsOf(d.items).map((m) => (
        <div key={m.label} className="space-y-1">
          <p className="re-label">{m.label}</p>
          <div className={d.kind === "image" ? "grid grid-cols-3 gap-1.5 sm:grid-cols-5" : "space-y-2"}>
            {m.rows.map((r) => {
              const name = `${r.day}${r.entry_title ? ` · ${r.entry_title}` : ""}`;
              if (d.kind === "image") {
                return (
                  <button key={r.key} type="button" title={name} aria-label={`Picture from ${name}`}
                          onClick={() => (r.missing ? open(r.day) : setAt(shots.indexOf(r)))}
                          className="relative flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-white/5">
                    {r.missing ? lost : <img src={r.url} alt="" loading="lazy" className="h-full w-full object-cover" />}
                    <span className="absolute bottom-0 left-0 rounded-tr bg-black/70 px-1 text-[10px] text-white">{+r.day.slice(8)}{r.starred ? " ⭐" : ""}</span>
                  </button>
                );
              }
              return (
                <div key={r.key} className="space-y-1 rounded-lg border border-white/10 p-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="min-w-0 truncate text-white/70">{name}{r.starred ? " ⭐" : ""}</span>
                    <button type="button" className="shrink-0 text-mcz-cyan hover:underline" onClick={() => open(r.day)}>open the entry →</button>
                  </div>
                  {r.missing ? lost : d.kind === "video"
                    ? <video src={r.url} controls preload="metadata" className="max-h-60 w-full rounded-lg" />
                    : <audio src={r.url} controls preload="none" className="w-full" />}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      {err && <p role="alert" className="text-xs text-mcz-ember">{err}</p>}
      {d.more && <button type="button" className="pill text-[11px]" disabled={busy} onClick={older}>{busy ? "Loading…" : `Show older ${label} · free`}</button>}
      {at !== null && shots[at] && (
        <Lightbox shots={shots} index={at} onIndex={setAt} onClose={() => setAt(null)}>
          <button type="button" className="pill !text-mcz-cyan" onClick={() => open(shots[at].day)}>
            {shots[at].day}{shots[at].entry_title ? ` · ${shots[at].entry_title.slice(0, 30)}` : ""} — open the entry →
          </button>
        </Lightbox>
      )}
    </div>
  );
}
