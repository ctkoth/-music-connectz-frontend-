import { useRef, useState } from "react";
import { api } from "../api.js";
import { importBody, summaryLines, importButton, doneLine } from "../calendarImport.js";

// Bring an .ics file in. The file is read on this device and sent to be PREVIEWED; nothing is added until the second press. Every count and
// refusal is the server's (calendarz_import.py); this lists them. The file is not kept, only a fingerprint per event so a repeat adds nothing.
const TONE = { ok: "text-emerald-300", note: "text-white/70", warn: "text-mcz-gold" };

export default function CalendarImport({ onDone }) {
  const input = useRef(null);
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [p, setP] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState("");

  const reset = () => { setText(""); setName(""); setP(null); setErr(""); };
  const pick = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setDone(""); setErr(""); setP(null);
    const r = new FileReader();
    r.onload = async () => {
      const t = String(r.result || "");
      setText(t); setName(f.name); setBusy(true);
      try { setP(await api("/api/economy/calendarz/import/", { method: "POST", body: importBody(t, { dry: true }) })); }
      catch (x) { setP(null); setErr(x.message || "Couldn't read that file."); }
      finally { setBusy(false); }
    };
    r.onerror = () => setErr("Couldn't open that file.");
    r.readAsText(f);
  };
  const run = async () => {
    setBusy(true);
    try {
      const r = await api("/api/economy/calendarz/import/", { method: "POST", body: importBody(text, { dry: false }) });
      reset(); setDone(doneLine(r)); onDone?.();
    } catch (x) { setErr(x.message || "Couldn't import."); }
    finally { setBusy(false); }
  };
  const btn = importButton(p);

  return (
    <div className="space-y-2" data-tour="calendarz-import">
      <input ref={input} type="file" accept=".ics,text/calendar" className="hidden" onChange={pick} aria-label="Choose an .ics calendar file" />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="neon-btn-ghost !w-auto px-3 py-1.5 text-xs" disabled={busy} onClick={() => input.current?.click()}>
          Import an .ics · free
        </button>
        <p className="text-[11px] text-white/45">From Google or Apple Calendar. You see what is in the file first; nothing is added until you press Import.</p>
      </div>
      {done && <p className="text-sm text-emerald-300" role="status">{done}</p>}
      {err && <p className="text-sm text-mcz-gold" role="status">{err}</p>}
      {busy && !p && <p className="text-xs text-white/60">Reading {name || "the file"}…</p>}
      {p && (
        <div className="neon-frame space-y-2 p-3 text-xs" data-tour="calendarz-import-preview">
          <p className="font-bold text-white/80">What is in {name || "the file"}</p>
          <ul className="space-y-1">
            {summaryLines(p).map((l, i) => <li key={i} className={TONE[l.tone] || ""}>{l.text}</li>)}
          </ul>
          {p.sample?.length > 0 && (
            <div>
              <p className="mb-1 text-white/55">The first {p.sample.length} that will be added:</p>
              <ul className="space-y-0.5 text-white/80">
                {p.sample.map((s, i) => (
                  <li key={i} className="flex flex-wrap gap-x-2">
                    <span className="font-semibold">{s.title}</span>
                    <span className="text-white/55">{s.day}{s.start_time ? ` · ${s.start_time}${s.end_time ? `–${s.end_time}` : ""}` : " · all day"}{s.repeat ? ` · repeats ${s.repeat}` : ""}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-white/50">{p.note}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="neon-btn !w-auto px-3 py-1.5" disabled={btn.disabled || busy} onClick={run}>{btn.label}</button>
            <button type="button" className="neon-btn-ghost !w-auto px-3 py-1.5" onClick={reset}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
