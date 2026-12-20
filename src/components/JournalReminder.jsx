import { useEffect, useState } from "react";
import { api } from "../api.js";

// A daily nudge to write, off until turned on. The note (what it does, that it pays nothing) is the server's. A failed fetch renders nothing.
export default function JournalReminder() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api("/api/economy/journalz/reminder/").then(setD).catch(() => {}); }, []);
  if (!d) return null;
  const put = (body) => api("/api/economy/journalz/reminder/", { method: "PUT", body }).then((r) => { setD(r); setErr(""); }).catch((e) => setErr(e.message || "That didn't save."));
  return (
    <section className="re-card space-y-1.5 text-xs" data-tour="journalz-reminder">
      <label className="flex flex-wrap items-center gap-2 font-semibold text-white">
        <input type="checkbox" checked={d.on} onChange={(e) => put({ on: e.target.checked })} /> Remind me to write <span className="text-emerald-300">· free</span>
        {d.on && <span className="font-normal text-white/70">at
          <select data-nomemo="true" className="neon-input mx-1 !w-auto" value={d.hour} onChange={(e) => put({ hour: Number(e.target.value) })}>
            {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{h === 0 ? "12 am" : h < 12 ? `${h} am` : h === 12 ? "12 pm" : `${h - 12} pm`}</option>)}
          </select>your time</span>}
      </label>
      <p className="text-[11px] text-white/55">{d.note}</p>
      {err && <p className="text-mcz-ember">{err}</p>}
    </section>
  );
}
