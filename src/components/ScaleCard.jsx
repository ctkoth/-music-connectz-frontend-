// How to read a score: the scale every number on these screens is measured against, said once beside the
// numbers it explains. The rows and the note come from the server (scorehelp.SCALE_HELP), so the words a member
// reads are the ones the coach was asked to score by. A 6 with no line saying 6 is normal reads as a failure.
import { ratingTone } from "../rating.js";

// The lowest number a band names: "8–9" is coloured as an 8, the same way a single rating is coloured.
const lowest = (range) => {
  const n = String(range || "").match(/\d+/);
  return n ? Number(n[0]) : null;
};

export default function ScaleCard({ scale }) {
  const rows = Array.isArray(scale?.rows) ? scale.rows : [];
  if (!rows.length) return null;
  return (
    <section className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-3">
      <p className="text-[11px] uppercase tracking-wide text-white/55">How to read a score</p>
      {scale.note && <p className="text-[12px] leading-relaxed text-white/70">{scale.note}</p>}
      <ul className="space-y-1.5">
        {rows.map((r) => (
          <li key={r.range} className="flex items-baseline gap-2.5 text-[12px] leading-snug">
            <span className={`w-11 shrink-0 font-display text-[13px] font-extrabold tabular-nums ${ratingTone(lowest(r.range))}`}>{r.range}</span>
            <span className="min-w-0 text-white/75">{r.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
