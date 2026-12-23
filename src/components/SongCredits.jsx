// Parts this member performed on SongZ songs, each with its coach's icon and number. Only ones they confirmed, or named
// themselves on; the server decides who may see them (the same setting as CoachZ best score). Nothing to show, nothing drawn.
import { Link } from "react-router-dom";
import { IconImg } from "../IconImg.jsx";
import { RatingNumber } from "./Rating.jsx";

export default function SongCredits({ rows, className = "" }) {
  if (!rows?.length) return null;
  return (
    <section aria-label="Song credits" className={`rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 ${className}`} data-song-credits>
      <p className="text-[12px] font-bold uppercase tracking-widest text-white/70">Song credits</p>
      <ul className="mt-1.5 divide-y divide-white/10">
        {rows.map((r, i) => (
          <li key={i} className="flex items-center gap-3 py-2">
            <IconImg icon={r.icon} alt={r.label} className="h-11 w-11 shrink-0 rounded-full object-cover" fallback={<span className="text-2xl">{r.emoji}</span>} />
            <div className="min-w-0 flex-1">
              <p className="text-[14px] text-white/90">{r.job} <span className="text-[12px] text-white/55">· {[r.genre, r.label].filter(Boolean).join(" · ")}</span></p>
              {r.strength && <p className="text-[12px] leading-relaxed text-white/65">{r.strength}</p>}
              <p className="text-[11px] text-white/55">Song sent in by <Link to={`/u/${r.by}`} className="text-mcz-cyan hover:underline">@{r.by}</Link></p>
            </div>
            <RatingNumber value={r.exact} size="md" outOf />
          </li>
        ))}
      </ul>
    </section>
  );
}
