// "Take it further": what a coach result can be carried on to, beyond the share and the post. Today that is the writer
// (Sentence ConnectZ, written from this take's own facts). The doors are the server's (`exports` on the result); this
// file only draws the ones this shell can open, and states each price on its button before the press (CLAUDE.md, the
// cost/gain rule). The note under each door says what the press does and what a failed run costs.
import { PenLine } from "lucide-react";
import { openDoor } from "../doors.js";
import { shellHas } from "../standalone.js";
import { PROMPTZ } from "../resources.js";
import { Price } from "./Price.jsx";

export default function TakeItFurther({ doors }) {
  const open = (Array.isArray(doors) ? doors : []).filter((d) => d?.tab && shellHas(d.tab));
  if (!open.length) return null;
  return (
    <section className="space-y-2 rounded-xl border border-mcz-cyan/25 bg-mcz-cyan/[0.04] p-3" aria-label="Take it further" data-take-further>
      <p className="text-[11px] font-semibold uppercase tracking-widest text-mcz-cyan/80">Take it further</p>
      {open.map((d) => (
        <div key={d.key} className="space-y-1.5">
          <button type="button" onClick={() => openDoor(d)}
                  className="neon-btn-ghost inline-flex !w-auto flex-wrap items-center gap-2 px-3 py-1.5 text-xs">
            <PenLine size={14} aria-hidden="true" /> {d.label}
            {d.cost && <Price amount={d.cost.amount} emoji={PROMPTZ} freeToday={!!d.cost.free_today} className="font-semibold" />}
          </button>
          {d.note && <p className="text-[11px] leading-relaxed text-white/55">{d.note}</p>}
        </div>
      ))}
    </section>
  );
}
