// One line in Lilith: what the member's rewards are doing, and the way into ReWardZ. It reads the same endpoint the ReWardZ screen
// does and decides nothing. A failed fetch renders nothing — a strip nobody asked for must not turn into an error on Lilith.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { asDict, asList } from "../shape.js";
import { goToSpot } from "../goto.js";

export default function RewardStrip() {
  const [d, setD] = useState(null);
  useEffect(() => { api("/api/economy/rewardz/").then((r) => setD(asDict(r))).catch(() => setD(null)); }, []);
  if (!d) return null;
  const rows = asList(d.rewards);
  const earned = rows.filter((r) => r.state === "earned").length;
  const building = rows.filter((r) => r.state === "building").length;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-[12px]" data-tour="lilith-rewardz">
      <span>🎁 <b>ReWardZ</b>{" "}
        {rows.length === 0 ? "— promise yourself a treat for finishing tasks. Free, and it pays nothing."
          : `— ${earned ? `${earned} earned, waiting for you` : "none earned yet"}${building ? ` · ${building} building` : ""}`}
      </span>
      <button type="button" className="re-link ml-auto" onClick={() => goToSpot("rewardz", earned ? "" : "rewardz-new")}>{earned ? "Claim it" : "Open ReWardZ"}</button>
    </div>
  );
}
