import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import { openMember } from "../goto.js";
import { actionLabel, moderateBody, queueActions, reasonOk, refTitle } from "../ownerTools.js";

// The owner's report queue: every open report with what it points at, and the three things that can be done about it.
// It decides nothing — what is reachable (a private message only once reported), what is required (a reason the author
// is told) and what is recorded is the server's. A failed load SAYS so: the owner went looking for this, so silence
// would read as "no reports" rather than "the request failed".
const FIELD = "w-full rounded-lg border border-white/[0.08] bg-black/40 px-2 py-1.5 text-sm text-white outline-none focus:border-mcz-ember/60";

function Row({ row, onDone }) {
  const [mode, setMode] = useState(null);       // edit | delete | dismiss
  const [text, setText] = useState(row.item?.text || "");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const acts = queueActions(row);
  const needsReason = mode === "edit" || mode === "delete";

  async function go() {
    setBusy(true); setErr("");
    try {
      const body = moderateBody(row.ref, mode, mode === "edit" ? { text, reason } : { reason });
      await api("/api/economy/owner/moderate/", { method: "POST", body });
      onDone();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  const it = row.item;
  return (
    <li className="space-y-1.5 rounded-lg bg-white/[0.04] p-2.5 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-semibold text-white">{refTitle(row.ref)}</span>
        <span className="text-[11px] text-white/55">{row.count} report{row.count === 1 ? "" : "s"}</span>
      </div>
      {it?.author && <p className="text-[11px] text-white/60">by <button className="text-mcz-cyan underline" onClick={() => openMember(it.author)}>@{it.author}</button>{it.to ? (it.kind === "chat" ? ` in the chat “${it.to}”` : ` to @${it.to}`) : ""}{it.taken_back ? ", taken back since" : ""}</p>}
      {it?.locked ? <p className="text-[11px] text-white/55">{it.detail}</p>
        : it?.gone ? <p className="text-[11px] text-white/55">Already gone.</p>
        : it?.text ? <p className="whitespace-pre-wrap break-words text-white/85" data-ugc="true">{it.text}</p> : null}
      {it?.files?.length > 0 && <p className="break-words text-[11px] text-white/60">With: {it.files.join(", ")}</p>}
      <ul className="space-y-0.5 text-[11px] text-white/60">
        {row.reports.map((r, i) => <li key={i}>{r.reason}{r.note ? ` — “${r.note}”` : ""} <span className="text-white/40">(@{r.reporter})</span></li>)}
      </ul>
      {!mode && (
        <div className="flex flex-wrap gap-1.5">
          {acts.map((a) => (
            <button key={a} className={`pill text-[11px] ${a === "delete" ? "hover:!text-mcz-ember" : ""}`} onClick={() => setMode(a)}>{actionLabel[a]}</button>
          ))}
        </div>
      )}
      {mode && (
        <div className="space-y-1.5">
          {mode === "edit" && <textarea rows={3} className={FIELD} value={text} onChange={(e) => setText(e.target.value)} aria-label="Replacement text" />}
          {needsReason && (
            <input className={FIELD} value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)}
                   placeholder="Why (the author is told this, never who reported)" aria-label="Reason" />
          )}
          <div className="flex items-center gap-2">
            <button className={`re-btn !w-auto px-3 text-[12px] ${mode === "delete" ? "!border-mcz-ember/60" : ""}`}
                    disabled={busy || (needsReason && !reasonOk(reason)) || (mode === "edit" && !text.trim())} onClick={go}>
              {busy ? <Loader2 size={14} className="animate-spin" /> : mode === "dismiss" ? "Dismiss — change nothing" : mode === "delete" ? "Remove it" : "Save the edit"}
            </button>
            <button className="pill text-[11px]" onClick={() => { setMode(null); setErr(""); }}>Cancel</button>
          </div>
          {mode !== "dismiss" && <p className="text-[11px] text-white/55">{mode === "edit" ? "The original is kept and it will read “edited by the platform owner”. " : ""}They are told what happened and why. Reports on it are resolved.</p>}
        </div>
      )}
      {err && <p className="text-[11px] text-mcz-ember" role="alert">{err}</p>}
    </li>
  );
}

export default function ModerationQueue() {
  const [d, setD] = useState(undefined);       // undefined = loading, null = failed
  const [err, setErr] = useState("");
  const [log, setLog] = useState(false);
  const load = () => api("/api/economy/owner/moderate/").then(setD).catch((e) => { setD(null); setErr(e.message); });
  useEffect(() => { load(); }, []);
  if (d === undefined) return <p className="flex items-center gap-2 text-xs text-white/50"><Loader2 size={14} className="animate-spin" /> Loading reports…</p>;
  if (d === null) return <p className="text-xs text-mcz-ember" role="alert">Couldn't load the report queue{err ? `: ${err}` : "."}</p>;
  return (
    <div className="space-y-2 border-t border-white/10 pt-3" data-tour="moderation-queue">
      <span className="re-label">Reports — owner only ({d.queue.length})</span>
      <p className="text-[11px] text-white/55">{d.note}</p>
      {d.queue.length === 0 ? <p className="text-xs text-white/45">Nothing reported.</p>
        : <ul className="space-y-2">{d.queue.map((r) => <Row key={r.ref} row={r} onDone={load} />)}</ul>}
      {d.log.length > 0 && (
        <div>
          <button className="text-[11px] text-mcz-cyan underline" onClick={() => setLog(!log)}>{log ? "Hide" : "Show"} what you've done ({d.log.length})</button>
          {log && (
            <ul className="mt-1 space-y-1 text-[11px] text-white/65">
              {d.log.map((a) => <li key={a.id}>{new Date(a.at).toLocaleDateString()} · {a.action} {refTitle(a.ref)}{a.author ? ` (@${a.author})` : ""} — {a.reason || "no reason (dismissed)"}</li>)}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
