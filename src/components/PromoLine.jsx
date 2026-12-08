// What a promoted post pays, said on the card before play is pressed (the gain half of the cost/gain rule).
import { earnLine } from "../promoz.js";

export default function PromoLine({ promo }) {
  const l = earnLine(promo);
  if (!l) return null;
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-white/60" data-testid="promo-line">
      <span className="rounded-full border border-mcz-cyan/40 px-2 py-0.5 text-mcz-cyan">📣 Promoted</span>
      {l.eligible ? l.bits.map((b) => (
        <span key={b.what} className={b.done ? "text-white/40 line-through" : ""}>
          <span className="text-emerald-300">+{b.gain} {b.emoji}</span> {b.what}
        </span>
      )) : <span>{l.why}</span>}
      {l.eligible && <span className="text-white/40">{l.left} left</span>}
      {l.eligible && l.declined && <span className="text-white/40">{l.declined}</span>}
    </p>
  );
}
