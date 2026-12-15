// People who CONFIRMED a credit on the member's own work, offered when starting a collab: one tap puts the name in the partner box.
// It only fills a field. They are still asked to accept the deal, nothing here sets what anyone is paid, and naming a member who
// confirmed is not consent to the collab (the server's note says so beside the chips). Renders nothing when nobody confirmed or the
// fetch fails: the member did not ask for it. Free.
import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function CrewPicker({ onPick, current = "" }) {
  const [crew, setCrew] = useState(null);
  useEffect(() => { let on = true; api("/api/economy/partcredit/crew/").then((r) => { if (on) setCrew(r); }).catch(() => {}); return () => { on = false; }; }, []);
  const people = crew?.crew || [];
  if (!people.length) return null;
  const said = (p) => p.parts.slice(0, 3).map((x) => `${x.role_label.replace(/ it$/, "")} "${x.part_name || "a part"}"`).join(", ");
  return (
    <div className="space-y-1 text-xs" data-tour="collabz-crew">
      <p className="text-white/60">Confirmed on your work · free to pick</p>
      <ul className="flex flex-wrap gap-1.5">
        {people.map((p) => (
          <li key={p.username}>
            <button type="button" aria-pressed={current.toLowerCase() === p.username.toLowerCase()} onClick={() => onPick(p.username)} title={said(p)}
                    className={`rounded-full border px-2 py-0.5 ${current.toLowerCase() === p.username.toLowerCase() ? "border-emerald-300 text-white" : "border-white/20 text-white/70 hover:text-white"}`}>
              @{p.username} <span className="text-white/45">{said(p).slice(0, 40)}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="text-white/45">{crew.note}</p>
    </div>
  );
}
