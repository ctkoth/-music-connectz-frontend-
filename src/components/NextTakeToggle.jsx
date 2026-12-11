import { useEffect, useState } from "react";
import { api } from "../api.js";

// One switch: "tell me once when it has been a while since my last scored take". Off until the member
// turns it on. The server decides what it does and says so (`note`); a failed fetch renders nothing,
// because a switch for a feature that is not there is a dead button. Free, pays nothing, no streak.
export default function NextTakeToggle() {
  const [s, setS] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    api("/api/economy/nexttake/").then(setS).catch(() => setS(null));
  }, []);
  if (!s || typeof s.on !== "boolean") return null;

  async function flip() {
    setBusy(true); setErr("");
    try { setS(await api("/api/economy/nexttake/", { method: "POST", body: { on: !s.on } })); }
    catch (e) { setErr(e?.data?.detail || "That did not save. Nothing changed."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-1 px-1 pb-2" data-tour="next-take-nudge">
      <label className="flex items-start gap-2 text-[13px] text-white/85">
        <input type="checkbox" className="mt-1" checked={s.on} disabled={busy} onChange={flip} />
        <span>Remind me once when it has been a while since my last take <span className="text-white/50">· free</span></span>
      </label>
      {s.note && <p className="text-[11px] text-white/55">{s.note}</p>}
      {err && <p role="alert" className="text-[12px] text-mcz-ember">{err}</p>}
    </div>
  );
}
