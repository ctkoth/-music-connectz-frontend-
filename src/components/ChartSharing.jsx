// Who may open the owner's charts: the same control as every profile field (VisibilitieZ), for the one field only the owner has.
// Setting it never shows anybody the names: the page it opens (/charts, owner_charts.py) carries totals only, and this says so first.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useTierLadder } from "../limits.js";
import VisibilitieZ from "../VisibilitieZ.jsx";

export default function ChartSharing() {
  const [me, setMe] = useState(null);
  const [err, setErr] = useState("");
  const { audiences } = useTierLadder();
  useEffect(() => {
    let on = true;
    api("/api/auth/me/").then((r) => on && setMe(r)).catch((e) => on && setErr(e.message || "Couldn't load who can see these."));
    return () => { on = false; };
  }, []);
  const row = me?.visibility?.find?.((v) => v.field === "platform_charts");
  if (err) return <p role="alert" className="text-sm text-mcz-ember">{err}</p>;
  if (!row) return null;
  const open = !(row.level.length === 1 && row.level[0] === "private");
  return (
    <section className="re-card space-y-2" data-tour="funnelz-sharing">
      <h3 className="font-display text-base font-extrabold text-white">Who can see these charts</h3>
      <VisibilitieZ only="platform_charts" visibility={me.visibility} audiences={audiences} onChange={setMe} />
      <p className="text-xs text-white/70">
        Only you ever see members' names, purchases and amounts. Anyone you share with gets the totals, your own activity in purple,
        and nothing that fewer than 5 members did. Members were promised that in the privacy policy.
      </p>
      <Link to="/charts" className="inline-flex min-h-[2.75rem] items-center text-sm text-mcz-cyan underline">
        {open ? "Open the shared page (musicconnectz.net/charts)" : "See what the shared page would show"}
      </Link>
    </section>
  );
}
