// The skill contract on a CollabZ deal: who earns what percent of the song, per skill (backend skillsplit.py).
// The rule, each row's rating, where it came from and the share it earns now are all the server's; this screen
// adds nothing up beyond telling the starter whether their draft reaches 100% before they save it.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import SocialBar from "./SocialBar.jsx";

const FROM = { song: "rated on this song", member: "their own rating in this skill", agreed: "not rated yet: the agreed percent" };

export default function SkillSplit({ dealId, names = [] }) {
  const [d, setD] = useState(null);
  const [rows, setRows] = useState(null);
  const [msg, setMsg] = useState("");
  const load = () => api(`/api/economy/collab/${dealId}/split/`).then(setD).catch(() => setD(null));
  useEffect(() => { load(); }, [dealId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return null;

  const total = (rows || []).reduce((s, r) => s + (Number(r.pct) || 0), 0);
  const save = async () => {
    setMsg("");
    try {
      const out = await api(`/api/economy/collab/${dealId}/split/`, { method: "PUT", body: { rows: rows.map((r) => ({ ...r, pct: Number(r.pct) })) } });
      setD(out); setRows(null);
      setMsg(out.asked_to_sign_again?.length ? `Saved. ${out.asked_to_sign_again.map((u) => "@" + u).join(", ")} must accept again to sign.` : "Saved.");
    } catch (e) { setMsg(e.message || "That didn't save."); }
  };
  const edit = (i, k, v) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  return (
    <div className="space-y-2 rounded-lg border border-white/10 p-3 text-xs" data-tour="collab-skill-split">
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-bold">Skill split</h4>
        <span className={d.signed ? "text-emerald-300" : "text-amber-300"}>
          {d.rows.length ? (d.signed ? "Signed by everyone" : "Not signed by everyone yet — accepting the deal signs it") : "No split yet"}
        </span>
      </div>
      <p className="text-white/60">{d.note}</p>

      {rows ? (
        <div className="space-y-1.5">
          {rows.map((r, i) => (
            <div key={i} className="flex flex-wrap items-center gap-1.5">
              <input className="neon-input !py-1 min-w-0 flex-1 text-xs" placeholder="Skill (Beat, Vocals…)" maxLength={60}
                     value={r.skill} onChange={(e) => edit(i, "skill", e.target.value)} />
              <select data-nomemo="true" className="rounded border border-white/10 bg-black/40 px-1 py-1 text-xs"
                      value={r.username} onChange={(e) => edit(i, "username", e.target.value)}>
                {names.map((n) => <option key={n} value={n}>@{n}</option>)}
              </select>
              <input type="number" min={1} max={100} className="neon-input !w-16 !py-1 text-xs" value={r.pct}
                     onChange={(e) => edit(i, "pct", e.target.value)} aria-label="Percent" />%
              <button className="text-white/50 hover:text-mcz-ember" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}>Remove</button>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2">
            <button className="neon-btn-ghost !w-auto px-2 py-1 text-xs"
                    onClick={() => setRows((rs) => [...rs, { skill: "", username: names[0] || "", pct: 0 }])}>Add a skill</button>
            <span className={total === 100 ? "text-emerald-300" : "text-amber-300"}>{total}% of 100%</span>
            <button className="neon-btn-primary !w-auto px-3 py-1 text-xs" disabled={total !== 100} onClick={save}>Save split</button>
            <button className="text-white/50" onClick={() => setRows(null)}>Cancel</button>
          </div>
          <p className="text-white/45">Saving a change asks everyone else on the deal to accept again before it counts.</p>
        </div>
      ) : (
        <>
          {d.rows.length > 0 && (
            <ul className="space-y-2">
              {d.rows.map((r) => (
                <li key={`${r.skill}-${r.username}`} className="space-y-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-semibold">{r.skill}</span>
                    <span className="text-white/60">@{r.username}</span>
                    <span>agreed {r.pct}%</span>
                    {r.final_pct != null && <span className="text-emerald-300">earns {r.final_pct}% now</span>}
                    {r.earns === false && <span className="text-amber-300">earns nothing until they're credited on the song</span>}
                    {r.earns && <span className="text-white/45">{r.rating != null ? `${r.rating}/10, ${FROM[r.from]}` : FROM.agreed}</span>}
                    <span className="text-white/45">never under {Math.round(r.pct * d.floor * 100) / 100}%</span>
                  </div>
                  {r.item && <SocialBar item={r.item} compact />}
                </li>
              ))}
            </ul>
          )}
          {d.can_edit && (
            <button className="neon-btn-ghost !w-auto px-2 py-1 text-xs"
                    onClick={() => setRows(d.rows.length ? d.rows.map(({ skill, username, pct }) => ({ skill, username, pct })) : [{ skill: "", username: names[0] || "", pct: 100 }])}>
              {d.rows.length ? "Change the split" : "Write the split"}
            </button>
          )}
        </>
      )}
      {msg && <p className="text-white/70">{msg}</p>}
    </div>
  );
}
