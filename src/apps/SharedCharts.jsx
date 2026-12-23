// /charts: the platform owner's usage charts, for whoever their visibility setting lets in. The server (owner_charts.py) decides who
// that is and sends totals only. Nobody but the owner is named, so there is nothing here to tap open.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { Bars } from "../components/MemberChart.jsx";
import { fileName } from "../memberPath.js";
import { chartRows, sharedParts } from "../tierColor.js";

const word = (one, many) => (n) => (n === 1 ? one : many);
const CHARTS = [
  ["apps", "Which apps get used", word("open", "opens"), (r) => r.key],
  ["files", "What gets downloaded", word("download", "downloads"), (r) => fileName(r.key)],
  ["purchases", "What gets bought", word("purchase", "purchases"), (r) => r.key],
];
const who = (r, owner) => [r.members ? `${r.members} members` : "", r.owner ? `@${owner}` : ""].filter(Boolean).join(" + ");

export default function SharedCharts() {
  const { user, loading } = useAuth();
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (loading) return undefined;
    let on = true;
    api("/api/economy/owner/charts/shared/").then((r) => on && setD(r)).catch((e) => on && setErr(e.message || "Couldn't load the charts."));
    return () => { on = false; };
  }, [loading, user]);
  return (
    <main className="mx-auto min-h-screen max-w-2xl space-y-4 p-4 text-white">
      <h1 className="font-display text-2xl font-extrabold">Music ConnectZ in use</h1>
      {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
      {!d && !err && <p role="status" className="text-sm text-white/60">Loading…</p>}
      {d && !d.shared && <p className="text-sm text-white/80">{d.detail}</p>}
      {d?.shared && (
        <>
          <p className="text-xs text-white/60">{d.note}</p>
          {CHARTS.map(([key, title, unit, name]) => (
            <section key={key} className="re-card space-y-2">
              <h2 className="font-display text-base font-extrabold">{title}</h2>
              <Bars rows={chartRows(d[key], (r) => r.total, name)} unit={unit} cut={sharedParts} tag={(r) => who(r, d.owner)}
                    empty="Not enough yet to show." />
            </section>
          ))}
        </>
      )}
      <p className="flex gap-4 text-sm">
        <Link className="text-mcz-cyan underline" to="/">{user ? "Back to Music ConnectZ" : "Open Music ConnectZ"}</Link>
        {!user && !loading && <Link className="text-mcz-cyan underline" to="/login">Sign in</Link>}
      </p>
    </main>
  );
}
