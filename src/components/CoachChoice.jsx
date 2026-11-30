// "Get a coach's rating" for a finished master, with the member choosing WHICH coach hears it. The coaches, their order and what each one
// is for all come from the server (`coach_choices` on GET /api/economy/mixz/): the member's own role first (a Rapper's RapZ, a Singer's
// SingZ), then the mix coach, then every other coach. Each row says what that coach scores, so the choice is made on what it measures.
// The price is the same for every coach and sits beside the button before anything is pressed; the coach's own Send is where it is paid.
import { useState } from "react";
import { Target } from "lucide-react";
import { Cost } from "./CoachCost.jsx";
import { coachGroups } from "../coachChoice.js";

const HEADINGS = [["yours", "Your role"], ["mix", "The whole mix"], ["others", "Other coaches"]];

export default function CoachChoice({ choices, price, label = "Get a coach's rating", onPick, disabled = false, tour = "" }) {
  const [open, setOpen] = useState(false);
  const groups = coachGroups(choices);
  const count = groups.yours.length + groups.mix.length + groups.others.length;

  if (!count) {
    // Said, not left as a dead button: the list comes from the server, so a failed read is a fact the member should see.
    return <p className="text-[11px] text-mcz-ember">The list of coaches couldn't be loaded. Refresh the page to try again.</p>;
  }
  return (
    <div className="space-y-2" data-tour={tour || undefined}>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="neon-btn-primary !w-auto px-3" disabled={disabled} aria-expanded={open}
                onClick={() => setOpen((o) => !o)}>
          <Target size={13} /> {label} ▾
        </button>
        <Cost price={price} />
      </div>
      {open && (
        <div className="space-y-2 rounded-xl border border-mcz-cyan/25 bg-mcz-cyan/[0.04] p-3">
          <p className="text-[11px] text-white/60">
            Pick the coach that should hear it. Every coach costs the same, and the run is paid when you press Send in that coach.
          </p>
          {HEADINGS.map(([key, heading]) => groups[key].length > 0 && (
            <div key={key} className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-white/50">{heading}</p>
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {groups[key].map((c) => (
                  <li key={c.app_key}>
                    <button type="button"
                            className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-left hover:border-mcz-cyan/50"
                            onClick={() => { setOpen(false); onPick?.(c.app_key); }}>
                      <span className="block text-sm font-semibold text-white/90">{c.label}</span>
                      {c.why && <span className="block text-[11px] text-mcz-cyan">{c.why}</span>}
                      {c.scores?.length > 0 && <span className="block text-[11px] text-white/55">Scores: {c.scores.join(", ")}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
