// Promoted tracks this member can earn from, and their own campaigns. Everything is the server's
// (/api/economy/promoz/open/); the gain is on each row before anything is opened.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { goToSpot } from "../goto.js";
import { SPINAZ } from "../resources.js";
import { statusLine } from "../promoz.js";

export default function PromoOpen() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let live = true;
    api("/api/economy/promoz/open/").then((r) => live && setD(r)).catch((e) => live && setErr(e.message || "Couldn't load promoted tracks."));
    return () => { live = false; };
  }, []);
  if (err) return <p className="text-xs text-mcz-ember">{err}</p>;
  if (!d) return null;
  return (
    <div className="space-y-3 rounded-xl border border-mcz-cyan/20 bg-mcz-cyan/[0.04] p-4">
      <div>
        <h2 className="font-display text-sm font-semibold text-white/90">📣 Earn {SPINAZ} on promoted tracks</h2>
        <p className="mt-1 text-xs text-white/55">{d.note} You have earned {d.earned_today} of {d.daily_cap} {SPINAZ} from campaigns in the last day.</p>
      </div>
      {d.open.length === 0 ? (
        <p className="text-xs text-white/55">Nothing is being promoted that matches your genres right now. Add genres to your profile to see more.</p>
      ) : (
        <ul className="space-y-2">
          {d.open.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/[0.03] p-2 text-xs">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-white/85" data-ugc="true">{r.title}</span>
                <span className="text-white/45">@{r.author}{r.genre ? ` · ${r.genre}` : ""} · {r.left} {SPINAZ} left</span>
              </span>
              <span className="text-emerald-300">
                +{r.listen} {SPINAZ} listen · +{r.comment} {SPINAZ} comment
              </span>
              <button className="neon-btn !w-auto px-3 py-1 text-xs" onClick={() => goToSpot(r.open_in.tab, r.open_in.target)}>Open it</button>
            </li>
          ))}
        </ul>
      )}
      {d.mine.length > 0 && (
        <div className="space-y-1 border-t border-white/10 pt-2 text-xs text-white/60">
          <p className="text-white/80">Your campaigns</p>
          {d.mine.map((c) => <p key={c.id}>{c.status === "active" ? "Running — " : "Ended — "}{statusLine(c)}</p>)}
        </div>
      )}
    </div>
  );
}
