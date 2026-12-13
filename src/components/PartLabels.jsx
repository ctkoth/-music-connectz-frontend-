// "Who made what" for ANY work: name the members who made each part, then ask them to confirm. The DAWs use it first (a track, the selected clip), and CollabZ, BattleZ
// and any other app can hand it their own parts. It decides nothing: whether a name can be credited, how many a part can hold and every refusal are the server's
// (apps/economy/partcredit.py); a label is the owner's declaration until the named member answers, and the screen says so beside the button.
import { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import { ROLES, cleanBy, labelState, withLabel, withoutLabel } from "../daw/partby.js";

export default function PartLabels({ app, work, parts, disabled = false }) {
  const [credits, setCredits] = useState([]);
  const [draft, setDraft] = useState({ key: "", u: "", role: "made" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const load = () => (work ? api(`/api/economy/partcredit/work/${app}/${encodeURIComponent(work)}/`).then((r) => setCredits(r.credits || [])).catch(() => setCredits([])) : Promise.resolve());
  useEffect(() => { load(); }, [app, work]);       // eslint-disable-line react-hooks/exhaustive-deps
  const creditOf = (key, u) => credits.find((c) => c.part === key && String(c.credited).toLowerCase() === u.toLowerCase());
  const target = parts.find((p) => p.key === (draft.key || parts[0]?.key));
  const add = () => {
    const u = draft.u.replace(/^@/, "").trim();
    if (!target) return;
    const next = withLabel(target.by, u, draft.role);
    if (next === (target.by || []) || !cleanBy([{ u }])) { setErr("Use a member's username: 3–20 letters, numbers or underscores."); return; }
    setErr(""); setMsg(""); target.onChange(next); setDraft((d) => ({ ...d, u: "" }));
  };
  const remove = async (p, u) => {
    setErr(""); setMsg("");
    const c = creditOf(p.key, u);
    p.onChange(withoutLabel(p.by, u));
    if (c) { try { await api(`/api/economy/partcredit/${c.id}/`, { method: "DELETE" }); await load(); } catch { /* the label is gone here; the server copy will say so on the next look */ } }
  };
  const unsent = useMemo(() => parts.flatMap((p) => (p.by || []).filter((x) => !creditOf(p.key, x.u)).map((x) => ({ p, x }))), [parts, credits]); // eslint-disable-line react-hooks/exhaustive-deps
  const send = async () => {
    setBusy(true); setErr(""); setMsg("");
    const failed = []; let sent = 0;
    for (const { p, x } of unsent) {
      try { await api("/api/economy/partcredit/", { method: "POST", body: { app, work, part: p.key, part_name: p.name, username: x.u, role: x.role } }); sent += 1; }
      catch (e) { failed.push(`@${x.u}: ${e.message || "couldn't be sent"}`); }
    }
    await load(); setBusy(false);
    if (sent) setMsg(`${sent} sent. They are told, and the label turns green when they confirm. Nothing was charged.`);
    if (failed.length) setErr(failed.join(" · "));
  };
  if (!parts.length) return null;
  return (
    <div className="space-y-2 text-xs" data-tour="part-labels">
      <p className="text-white/60">Name who made each part. A name is your word until they confirm it, so CollabZ, BattleZ and the coach only count the confirmed ones. Free; it changes no rating, royalty or price.</p>
      <ul className="space-y-1.5">
        {parts.map((p) => (
          <li key={p.key} className="rounded-lg bg-white/5 px-2 py-1.5">
            <span className="font-semibold">{p.name}</span>
            {(p.by || []).length === 0 && <span className="ml-2 text-white/45">no one named</span>}
            <span className="ml-2 inline-flex flex-wrap gap-1.5">
              {(p.by || []).map((x) => {
                const st = labelState(creditOf(p.key, x.u)?.status);
                return (
                  <span key={x.u} className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2 py-0.5">
                    @{x.u} <span className="text-white/55">{ROLES[x.role]}</span> <span className={st.tone}>· {st.word}</span>
                    <button type="button" aria-label={`Remove @${x.u} from ${p.name}`} className="text-white/55 hover:text-white" disabled={disabled} onClick={() => remove(p, x.u)}>✕</button>
                  </span>
                );
              })}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <select className="neon-input !w-auto !py-1 text-xs" data-nomemo="true" aria-label="Part to name" value={target?.key || ""} onChange={(e) => setDraft((d) => ({ ...d, key: e.target.value }))}>
          {parts.map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}
        </select>
        <input className="neon-input !w-32 !py-1 text-xs" data-nomemo="true" aria-label="Member's username" placeholder="@username" value={draft.u}
               onChange={(e) => setDraft((d) => ({ ...d, u: e.target.value }))} onKeyDown={(e) => { if (e.key === "Enter") add(); }} />
        <select className="neon-input !w-auto !py-1 text-xs" data-nomemo="true" aria-label="What they did" value={draft.role} onChange={(e) => setDraft((d) => ({ ...d, role: e.target.value }))}>
          {Object.entries(ROLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <button type="button" className="re-btn !w-auto px-2" disabled={disabled || !draft.u.trim()} onClick={add}>Name them</button>
        <button type="button" className="re-btn !w-auto px-2" disabled={busy || !unsent.length || !work} onClick={send}
                title="Each member is told once and can confirm or decline. Free.">{busy ? "Sending…" : `Ask ${unsent.length || ""} to confirm`.replace("  ", " ")} <span className="text-white/50">· free</span></button>
      </div>
      {!work && <p className="text-white/50">Save this work first (it needs a name on this device), then you can ask them.</p>}
      {msg && <p role="status" className="text-emerald-300">{msg}</p>}
      {err && <p className="text-mcz-ember">{err}</p>}
    </div>
  );
}
