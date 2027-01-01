// One posting in a list: who is wanted, what it pays, when it closes.
import { Bookmark } from "lucide-react";
import { ANSWERED, answersText, closesText, spotsText, whereText } from "../../opportunities.js";

export const Pay = ({ o, big }) => <span className={`font-semibold ${big ? "text-2xl" : "text-base"} ${o.pay === "free" ? "text-white/70" : "text-emerald-300"}`}>{o.pay_line}</span>;

/** The line of facts under a title. Says only what the posting says. */
export const Facts = ({ o }) => <>{[`${o.emoji} ${o.skill_label}`, whereText(o), spotsText(o.spots), o.up ? closesText(o.deadline) : o.ended].filter(Boolean).join(" · ")}</>;

export default function Card({ o, onOpen, onSave }) {
  return (
    <li className="flex items-start gap-2 py-4">
      <button type="button" className="min-w-0 flex-1 space-y-1 text-left" onClick={() => onOpen(o.id)}>
        <span className="flex flex-wrap items-baseline justify-between gap-x-4">
          <span className="min-w-0 break-words font-display text-lg font-bold leading-tight text-white">{o.title}</span><Pay o={o} />
        </span>
        <span className="block break-words text-sm text-white/70"><Facts o={o} /></span>
        <span className="block text-xs text-white/60">@{o.by}{o.fits && !o.mine && <span className="text-mcz-cyan"> · You have this skill</span>}{o.answers !== undefined && <span className="text-mcz-gold"> · {answersText(o.answers)}</span>}{o.my_answer && ANSWERED[o.my_answer.status] && <span className="text-mcz-gold"> · {ANSWERED[o.my_answer.status]}</span>}</span>
      </button>
      {onSave && !o.mine && <button type="button" className="grid h-11 w-11 shrink-0 place-items-center text-white/65 hover:text-white" aria-pressed={!!o.saved} aria-label={o.saved ? `Take ${o.title} off your saved list` : `Save ${o.title}`} onClick={() => onSave(o)}><Bookmark size={18} fill={o.saved ? "currentColor" : "none"} className={o.saved ? "text-mcz-gold" : ""} /></button>}
    </li>
  );
}
