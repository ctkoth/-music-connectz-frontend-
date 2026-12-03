// 🌍 Shared routines: routines other members published, to browse and copy (Jefit's community routines). Decides nothing:
// who you can see (your age group, nobody either side of a block), what a copy keeps (sets and reps, never weights; never
// the author's own lifts) and "copied by N" are all the server's (apps/economy/bodiez_shared.py). Free; nothing is spent.
import { useEffect, useRef, useState } from "react";
import { Copy, Flag, Globe } from "lucide-react";
import { api } from "../api.js";

export default function SharedRoutines({ muscles = {}, onCopied }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("popular");
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(0);         // id being copied
  const [done, setDone] = useState({});        // id -> sentence after a copy or a report
  const ticket = useRef(0);

  // One request per pause in typing; a ticket so a slow old answer cannot overwrite a newer one.
  useEffect(() => {
    const t = ++ticket.current;
    const timer = setTimeout(() => {
      const qs = new URLSearchParams({ sort, ...(q.trim() ? { q: q.trim() } : {}) });
      api(`/api/economy/bodiez/routines/shared/?${qs}`)
        .then((d) => { if (t === ticket.current) { setData(d); setErr(""); } })
        .catch((e) => { if (t === ticket.current) setErr(e.message || "Couldn't load shared routines."); });
    }, 300);
    return () => clearTimeout(timer);
  }, [q, sort]);

  const copy = async (r) => {
    setBusy(r.id);
    try {
      const made = await api(`/api/economy/bodiez/routines/shared/${r.id}/copy/`, { method: "POST" });
      setDone((d) => ({ ...d, [r.id]: `Added to your routines${made.left_out ? ` — ${made.left_out} lift${made.left_out === 1 ? "" : "s"} @${r.author} made themselves didn't come across` : ""}.` }));
      onCopied?.(made.id);
    } catch (e) { setDone((d) => ({ ...d, [r.id]: e.message || "Couldn't copy it." })); }
    setBusy(0);
  };
  const report = async (r) => {
    if (!window.confirm(`Report “${r.title}” by @${r.author} to the moderators? They'll see the routine and its note.`)) return;
    try {
      await api("/api/economy/report/", { method: "POST", body: { item: r.report, reason: "other", note: "Shared routine" } });
      setDone((d) => ({ ...d, [r.id]: "Reported — thank you. The moderators will look at it." }));
    } catch (e) { setDone((d) => ({ ...d, [r.id]: e.message || "Couldn't send the report." })); }
  };

  const rows = data?.routines || [];
  return (
    <section className="space-y-2" data-tour="bodiez-shared-routines">
      <p className="re-label inline-flex items-center gap-1.5"><Globe size={13} /> Shared routines</p>
      {data?.copy_note && <p className="text-[11px] leading-relaxed text-white/60">{data.copy_note}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <input className="neon-input flex-1" placeholder="Search a lift, name or member" value={q}
               onChange={(e) => setQ(e.target.value)} aria-label="Search shared routines" />
        <div className="flex gap-1" role="group" aria-label="Sort">
          {[["popular", "Most copied"], ["new", "Newest"]].map(([k, l]) => (
            <button key={k} type="button" aria-pressed={sort === k} onClick={() => setSort(k)}
                    className={`rounded-full px-2.5 py-1 text-[11px] ring-1 ${sort === k ? "bg-mcz-cyan/20 text-mcz-cyan ring-mcz-cyan/40" : "bg-white/5 text-white/60 ring-white/10"}`}>
              {l}
            </button>
          ))}
        </div>
      </div>
      {err && <p className="text-xs text-mcz-ember">{err}</p>}
      {data && !rows.length && (
        <p className="text-xs text-white/55">
          {q.trim() ? "Nothing shared matches that." : "Nobody in your age group has shared a routine yet. Publish one of yours from its card below."}
        </p>
      )}
      {rows.map((r) => (
        <div key={r.id} className="re-card space-y-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
            <p className="min-w-0 text-sm font-semibold text-white">{r.title}</p>
            <p className="text-[11px] text-white/55">by @{r.author}{r.copies ? ` · copied by ${r.copies}` : ""}</p>
          </div>
          {r.description && <p className="text-xs text-white/65">{r.description}</p>}
          <ul className="space-y-0.5 text-xs text-white/70">
            {r.lifts.map((l, i) => (
              <li key={`${l.exercise_id}-${i}`}>
                {l.group && <span className="mr-1 rounded bg-fuchsia-500/20 px-1 text-[10px] font-bold text-fuchsia-300">{l.group}</span>}
                {l.name}
                <span className="text-white/45"> · {muscles[l.muscle_group] || l.muscle_group}{l.sets ? ` · ${l.sets}×${l.reps || "?"}` : ""}</span>
                {!l.accessible && <span className="ml-1 text-amber-300">— not one you said you can do</span>}
              </li>
            ))}
          </ul>
          {r.left_out > 0 && (
            <p className="text-[11px] text-white/45">+{r.left_out} lift{r.left_out === 1 ? "" : "s"} @{r.author} made themselves — not copied.</p>
          )}
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button type="button" className="neon-btn-primary !w-auto px-3 py-1.5 text-xs inline-flex items-center gap-1"
                    disabled={busy === r.id} onClick={() => copy(r)}>
              <Copy size={12} /> {busy === r.id ? "Copying…" : "Copy to my routines · free"}
            </button>
            <button type="button" className="inline-flex items-center gap-1 text-[11px] text-white/45 hover:text-white" onClick={() => report(r)}>
              <Flag size={11} aria-hidden="true" /> Report
            </button>
          </div>
          {done[r.id] && <p role="status" className="text-xs text-mcz-cyan">{done[r.id]}</p>}
        </div>
      ))}
      {data && data.total > rows.length && (
        <p className="text-[11px] text-white/45">Showing {rows.length} of {data.total}. Search to narrow it down.</p>
      )}
    </section>
  );
}
