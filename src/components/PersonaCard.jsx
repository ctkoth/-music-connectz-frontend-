import { IconImg } from "../IconImg.jsx";
import { ratingTone, starPercent } from "../rating.js";
import { STAR_GLOW } from "./Rating.jsx";

// One colour per card, so the roster reads as a set of characters. Decoration only; nothing is told by it alone.
const HUES = { arscout: 265, designer: 320, developer: 200, director: 38, ghostwriter: 220, indieartist: 45, manager: 255, actor: 190, actress: 335, dancer: 150, band: 5, deejay: 175, mime: 300, mixengineer: 280, producer: 20, videographer: 210, weightlifter: 140 };

function Stars({ rating }) {
  const pct = starPercent(rating);
  if (pct == null) return <span className="text-[10px] font-semibold text-white/60">Not rated yet</span>;
  return (
    <span className="relative inline-block whitespace-nowrap text-[13px] leading-none tracking-wide sm:text-base" aria-hidden="true">
      <span className="text-white/20">★★★★★</span>
      <span className={`absolute inset-0 overflow-hidden ${ratingTone(rating)} ${STAR_GLOW}`} style={{ width: `${pct}%` }}>★★★★★</span>
    </span>
  );
}

// A tall character card. `card` is null for one that is not theirs yet: the art in grey, waiting to be picked. The art spells the
// persona's name, so it is not written again.
export default function PersonaCard({ row: [key, label, icon, emoji], card, open, onClick, cta = "This is me +" }) {
  const hue = HUES[key] ?? 200;
  const facts = card
    ? [label, card.years != null && `${card.years} years`, `${card.skills} skill${card.skills === 1 ? "" : "s"}`, card.rating != null ? `rated ${card.rating} out of 10` : "not rated yet", card.coach != null && `coach's best ${card.coach} out of 10`, card.todo].filter(Boolean).join(", ")
    : label;
  return (
    <button type="button" aria-pressed={!!open} aria-label={facts} title={facts} data-tour={`personaz-${key}`} onClick={onClick}
      style={{ background: `linear-gradient(180deg, hsl(${hue} 60% 14%), #07060d 55%, hsl(${hue} 85% ${card ? 34 : 14}%))`, borderColor: open ? undefined : `hsl(${hue} 80% ${card ? 55 : 28}%)`, boxShadow: card ? `0 0 14px hsl(${hue} 90% 50% / .35)` : undefined }}
      className={`relative flex aspect-[3/4] min-w-0 flex-col items-center justify-end overflow-hidden rounded-xl border pb-2 text-white transition active:scale-95 ${open ? "border-mcz-gold ring-2 ring-mcz-gold" : ""}`}>
      <IconImg link={false} icon={icon} alt="" className={`absolute inset-x-0 top-0 aspect-square w-full object-cover [mask-image:linear-gradient(#000_97%,transparent)] ${card ? "" : "opacity-45 grayscale"}`}
        fallback={<span className="absolute inset-x-0 top-1/4 text-center text-5xl">{emoji}</span>} />
      {card && (
        <span aria-hidden="true" className="absolute inset-x-0 top-0 flex items-start justify-between bg-gradient-to-b from-black/75 to-transparent px-1.5 pb-3 pt-1 font-bold [text-shadow:0_1px_3px_#000]">
          <span className="text-sm italic text-mcz-gold">{card.skills ? `+${card.skills}` : ""}</span>
          <span className="text-[13px]">{card.years != null ? <>{card.years}<span className="text-[10px]"> yrs</span></> : ""}</span>
        </span>
      )}
      {card?.todo && <span aria-hidden="true" className="absolute right-1 top-7 h-3 w-3 rounded-full border border-white/70 bg-mcz-ember shadow-[0_0_6px_#ff5500]" />}
      <span className="relative flex h-6 max-w-full items-center justify-center gap-1 px-1">
        {card?.top?.mark && <span aria-hidden="true" className="text-sm">{card.top.mark}</span>}
        {card?.picked ? <span className="text-[11px] font-bold text-emerald-300">Picked ✓</span> : card ? (card.rating == null && card.coach != null ? <span className="text-[11px] font-bold text-mcz-gold">Coach {card.coach}/10</span> : <Stars rating={card.rating} />) : <span className="text-[11px] font-bold text-white/85">{cta}</span>}
      </span>
    </button>
  );
}
