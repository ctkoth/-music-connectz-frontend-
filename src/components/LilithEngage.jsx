// Lilith's automatic daily rewards: nothing to set up, paid within the hour of doing the thing, whether or not Lilith is open.
// Every quest, amount and note is the server's (lilith_engage.py). The gain is stated before it is earned. Renders nothing without it.
import { goToSpot } from "../goto.js";
import { SPINAZ } from "../resources.js";
import { leftLine, quests, rowLine, towardLine } from "../lilithEngage.js";

export default function LilithEngage({ engage }) {
  const rows = quests(engage);
  if (!rows.length) return null;
  return (
    <div className="re-card space-y-2" data-tour="lilith-engage">
      <p className="text-sm font-semibold text-white">🌙 Earn automatically today</p>
      <p className="text-[12px] text-white/65">{engage.note}</p>
      <ul className="space-y-1.5">
        {rows.map((q) => (
          <li key={q.key} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-white/5 p-2">
            <span className="min-w-0 flex-1 text-[13px] text-white/85 [overflow-wrap:anywhere]">{q.earned ? "✅ " : ""}{q.label}</span>
            <span className="text-[12px] text-emerald-300">+{q.spinaz} {SPINAZ}</span>
            <span className="text-[11px] text-white/55">{rowLine(q)}</span>
            {!q.earned && q.open_in?.tab && <button type="button" className="re-link text-[12px]" onClick={() => goToSpot(q.open_in.tab, q.open_in.target)}>Do it →</button>}
          </li>
        ))}
      </ul>
      <p className="text-[11px] text-white/55">{leftLine(engage)}</p>
      {towardLine(engage.toward) && (
        <p className="text-[12px] text-white/75">{towardLine(engage.toward)}{" "}
          <button type="button" className="re-link" onClick={() => goToSpot("membershipz", "membershipz-spinaz")}>Pay with 🍥 →</button></p>
      )}
    </div>
  );
}
