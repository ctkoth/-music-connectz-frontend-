import { handOff } from "../handoff.js";
import { dayOnly } from "../dayOnly.js";

// Any date a screen shows opens that day in CalendarZ (free). `day` is YYYY-MM-DD (a longer ISO time is cut to its day). A value that is
// not a real date renders as plain text, never a dead link. The CalendarZ side is `dayFromHandoff` in calendarz.js.
export { dayOnly };

export default function DateLink({ day, children, className = "" }) {
  const d = dayOnly(day);
  if (!d) return <span className={className}>{children ?? day}</span>;
  return (
    <button type="button" title="Open this day in CalendarZ" onClick={(e) => { e.stopPropagation(); handOff("calendarz", "calendarz", { day: d }); }}
            className={`text-mcz-cyan underline decoration-dotted underline-offset-2 hover:decoration-solid ${className}`}>
      {children ?? d}
    </button>
  );
}
