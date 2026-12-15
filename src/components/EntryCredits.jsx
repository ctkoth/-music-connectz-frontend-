// Who made a BattleZ entry, as THEY confirmed it. Everybody sees the confirmed credits the server sent with the entry (`credits`); the entry's
// owner also gets a one-line way to credit somebody (a beat, a hook, a mix), which only ASKS: nothing shows on the entry until the member
// named confirms, and the line says so before the press. Free; a credit changes no rating, royalty or the result of the battle. Renders
// nothing when there is nothing to show and the viewer is not the owner.
import { useState } from "react";
import { api } from "../api.js";
import { ROLES } from "../daw/partby.js";

export default function EntryCredits({ entry }) {
  const [open, setOpen] = useState(false);
  const [u, setU] = useState("");
  const [role, setRole] = useState("produced");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const shown = entry.credits || [];
  const send = async () => {
    setBusy(true); setMsg("");
    try {
      await api("/api/economy/partcredit/", { method: "POST", body: { app: "battlez", work: String(entry.id), part: "entry", part_name: entry.title || "Entry", username: u.replace(/^@/, "").trim(), role } });
      setMsg(`Asked @${u.replace(/^@/, "").trim()}. It shows here once they confirm. Nothing was charged.`); setU("");
    } catch (e) { setMsg(e.message || "That didn't send."); } finally { setBusy(false); }
  };
  if (!shown.length && !entry.mine) return null;
  return (
    <div className="space-y-1 text-[11px]" data-tour="battlez-credits">
      {shown.length > 0 && (
        <p className="text-white/70">With: {shown.map((c, i) => <span key={c.username + i}>{i ? ", " : ""}@{c.username} <span className="text-white/45">{c.role_label.replace(/ it$/, "")}</span></span>)} <span className="text-white/35">· confirmed by them</span></p>
      )}
      {entry.mine && (
        <>
          <button type="button" className="text-white/50 hover:text-white" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide" : "Credit who helped"} · free</button>
          {open && (
            <div className="flex flex-wrap items-center gap-1.5">
              <input className="neon-input !w-32 !py-0.5" placeholder="@username" aria-label="Member to credit" value={u} onChange={(e) => setU(e.target.value)} />
              <select data-nomemo="true" className="neon-input !w-auto !py-0.5" aria-label="What they did" value={role} onChange={(e) => setRole(e.target.value)}>
                {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <button type="button" className="re-btn !w-auto px-2" disabled={busy || !u.trim()} onClick={send}>Ask them to confirm</button>
              <p className="w-full text-white/45">It shows on your entry only after they confirm. A credit changes no score and does not affect the result.</p>
            </div>
          )}
          {msg && <p className="text-mcz-gold">{msg}</p>}
        </>
      )}
    </div>
  );
}
