// What the plan did for the member in the last 30 days, said before they hit a wall: takes the coach scored, included Opus takes used, Pro
// Tools edits, storage in use. Every figure is a count the server read off rows that already exist (`/api/economy/planmonth/`); nothing is
// estimated and nothing here changes a price. Each line opens the place the numbers came from. A failed fetch renders nothing — a summary
// the member did not ask for is not worth an error.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { goToTab } from "../goto.js";

const mb = (n) => (n >= 1024 ? `${(n / 1024).toFixed(1)} GB` : `${n} MB`);

export default function PlanMonth() {
  const [d, setD] = useState(null);
  useEffect(() => { api("/api/economy/planmonth/").then(setD).catch(() => {}); }, []);
  if (!d?.takes || !d.opus || !d.pro_tools || !d.storage) return null;   // an older or partial answer renders nothing, never a broken screen
  const { takes, opus, pro_tools: pro, storage } = d;
  const none = !takes.count && !pro.edits && !pro.pitch && !opus.used;
  if (none) return null;
  return (
    <div className="re-card space-y-1.5 text-sm" data-tour="plan-month">
      <p className="re-label">Your last {d.days} days on this plan</p>
      <ul className="space-y-1 text-[13px] text-white/80">
        {takes.count > 0 && (
          <li>
            🎤 The coach scored <b>{takes.count}</b> take{takes.count === 1 ? "" : "s"}.
            {takes.recap_ready.length > 0
              ? <> Your month card is ready in{" "}
                  {takes.recap_ready.map((k, i) => (
                    <span key={k}>{i ? ", " : ""}<button type="button" className="re-link" onClick={() => goToTab(k)}>{k[0].toUpperCase() + k.slice(1).replace(/z$/i, "Z")}</button></span>
                  ))}.</>
              : <span className="text-white/55"> A month card needs {takes.recap_needs} in one coach.</span>}
          </li>
        )}
        {opus.limit !== 0 && opus.used > 0 && (
          <li>🎹 <b>{opus.used}</b> Opus take{opus.used === 1 ? "" : "s"} included{opus.unlimited ? "" : <> — {opus.left} of {opus.limit} left</>}.</li>
        )}
        {(pro.edits > 0 || pro.pitch > 0) && (
          <li>
            ⚔️ <b>{pro.edits}</b> Pro Tools edit{pro.edits === 1 ? "" : "s"} and <b>{pro.pitch}</b> pitch change{pro.pitch === 1 ? "" : "s"} in{" "}
            <button type="button" className="re-link" onClick={() => goToTab("arsenal")}>Arsenal</button>.
          </li>
        )}
        {storage.limit_mb != null && (
          <li>💾 {mb(storage.used_mb)} of {mb(storage.limit_mb)} storage in use.</li>
        )}
      </ul>
      <p className="text-[10px] text-white/45">{d.note}</p>
    </div>
  );
}
