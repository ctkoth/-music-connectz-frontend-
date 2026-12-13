import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { ENERGY } from "../resources.js";
import { playSound } from "../sound.js";
import { activity, followCost, followLabel } from "../memberRow.js";

// One shared quote per page: what a NEW follow costs me right now (the server's `_follow_quote`, asked about myself so
// it is one request for a whole list, not one per row).
let quoteAt = 0, quoteP = null;
function useFollowQuote(me, bump) {
  const [q, setQ] = useState(null);
  useEffect(() => {
    if (!me) return;
    if (!quoteP || Date.now() - quoteAt > 20000) {
      quoteAt = Date.now();
      quoteP = api(`/api/economy/follow/?username=${encodeURIComponent(me)}`).then((d) => ({ left: d.follow_free_left ?? 0, cost: d.follow_cost_energy || 0 })).catch(() => null);
    }
    let on = true;
    quoteP.then((v) => on && setQ(v));
    return () => { on = false; };
  }, [me, bump]);
  return q;
}

// Status line and recency under a member's name: what they wrote about what they're up to, and a coarse "Active today"
// (the server sends a bucket only if they let it be seen, never a time).
export function MemberStatus({ m }) {
  const a = activity(m.last_active);
  if (!m.status && !a) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-white/60">
      {a && <span className="inline-flex items-center gap-1"><span className={`h-2 w-2 rounded-full ${a.dot}`} aria-hidden />{a.text}</span>}
      {m.status && <span className="text-white/80">“{m.status}”</span>}
    </div>
  );
}

// Follow / Following / Follow back / Friends on a list row, seeded from the card so a list is not a request per row.
// The button says what a follow costs BEFORE it is pressed, and a refusal from the server is shown as it came.
export function FollowToggle({ m, onChange }) {
  const { user } = useAuth();
  const [rel, setRel] = useState(m.relationship || null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [bump, setBump] = useState(0);
  const quote = useFollowQuote(user?.username, bump);
  useEffect(() => { setRel(m.relationship || null); }, [m.relationship]);
  if (!rel || rel.label === "self") return null;
  const cost = followCost(rel, quote);
  async function toggle() {
    setBusy(true); setErr("");
    try {
      const d = await api("/api/economy/follow/", { method: "POST", body: { username: m.username, action: rel.is_following ? "unfollow" : "follow" } });
      setRel(d.relationship); quoteP = null; setBump((b) => b + 1);
      onChange?.(d);
      if (d.relationship.is_following) playSound("follow");
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      <button type="button" disabled={busy} onClick={(e) => { e.stopPropagation(); toggle(); }}
              title={rel.is_following ? "Tap to unfollow" : cost > 0 ? `A new follow costs ${cost} ⚡` : "Free"}
              className={rel.is_following ? "re-btn !w-auto px-3 py-1 text-xs" : "neon-btn-primary !w-auto px-3 py-1 text-xs"}>
        {followLabel(rel)}
        {!rel.is_following && <span className={`ml-1.5 ${cost > 0 ? "text-mcz-ember" : "text-emerald-300"}`}>{cost > 0 ? `−${cost} ${ENERGY}` : "free"}</span>}
      </button>
      {err && <span className="text-[11px] text-mcz-ember">{err}</span>}
    </span>
  );
}
