// One DAW against the program it is modelled on: what it has, what it has in part, and what it does not have yet.
// The rows are src/daw/compare.js, where each "built" claim carries a proof a test checks against the code; this only draws them.
// Closed by default: it is a fact sheet a member opens when they want it, not something in the way of making music.
import { COMPARE, STATUS, tally } from "../daw/compare.js";

const ORDER = ["yes", "part", "no"];

export default function DawCompare({ app, className = "" }) {
  const c = COMPARE[app];
  if (!c) return null;
  const t = tally(c.rows);
  return (
    <details className={`rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] ${className}`} data-tour={`dawcompare-${app}`}>
      <summary className="cursor-pointer select-none text-white/80">
        ⚖️ <span className="font-semibold">{c.name} vs {c.inspiration}</span>
        <span className="ml-2 text-emerald-300">{t.yes} built</span>
        <span className="ml-2 text-amber-300">{t.part} in part</span>
        <span className="ml-2 text-white/50">{t.no} not yet</span>
      </summary>
      <div className="mt-2 space-y-3">
        {ORDER.map((s) => {
          const rows = c.rows.filter((r) => r.s === s);
          if (!rows.length) return null;
          return (
            <div key={s}>
              <p className={`mb-1 font-semibold ${STATUS[s].tone}`}>{STATUS[s].mark} {STATUS[s].label} ({rows.length})</p>
              <ul className="space-y-1">
                {rows.map((r) => (
                  <li key={r.f} className="min-w-0">
                    <span className="text-white/90">{r.f}</span>
                    {r.shared && <span className="ml-1 rounded bg-white/10 px-1 text-[10px] text-white/50" title="Every DawZ DAW has this: they share one engine">all DAWs</span>}
                    <span className="block text-white/55">{r.how}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        <p className="text-[11px] text-white/45">
          The features listed are {c.inspiration}'s best-known ones, chosen by us — not its full feature list. Every "built" line is checked
          against this app's code by a test. {c.name} is our own DAW; it is not made by, affiliated with or endorsed by the makers of {c.inspiration}.
        </p>
      </div>
    </details>
  );
}
