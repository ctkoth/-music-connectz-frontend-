import { Music } from "lucide-react";

/** A playlist's cover: its own, else up to four pictures from its tracks, else a note. */
export default function PlaylistCover({ pl, className = "h-12 w-12" }) {
  const box = `${className} shrink-0 overflow-hidden rounded-lg bg-white/[0.06]`;
  const pics = pl.cover_url ? [pl.cover_url] : (pl.art || []);
  if (!pics.length) return <span className={`${box} flex items-center justify-center text-white/40`} aria-hidden="true"><Music size={18} /></span>;
  const shown = pics.length >= 4 ? pics.slice(0, 4) : pics.slice(0, 1);
  return (
    <span className={`${box} grid ${shown.length === 4 ? "grid-cols-2 grid-rows-2" : ""}`} aria-hidden="true">
      {shown.map((src) => <img key={src} src={src} alt="" loading="lazy" className="h-full w-full object-cover" />)}
    </span>
  );
}
