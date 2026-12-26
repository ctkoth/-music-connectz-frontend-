// Shared storage inside a deal: one copy of what everybody on it is working on. One member's plan covers it, so somebody on a smaller
// plan never has to upgrade to send back a full-size session. The rules, the numbers and every refusal are the server's
// (apps/economy/collabspace.py); "The work" below it stays the lasting record of what was handed over.
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { handOff } from "../handoff.js";
import { listSessions } from "../daw/store.js";
import { openShared, pull, putSession, sizeToShare } from "../daw/shared.js";
import { loadSession } from "../daw/store.js";
import { DAW_NAMES } from "../daw/RecentSessions.jsx";
import { goToSpot } from "../goto.js";
import { biggerLine, coverLine, endsLine, offerLine, size, turnLine } from "../collabSpace.js";

const B = "re-btn !w-auto px-2.5 py-1 text-xs";

/** "My plan covers this collab's files": how much of the member's storage, said before it is pressed. */
export function Cover({ dealId, s, onState, onErr }) {
  const [limit, setLimit] = useState(s.cover?.mine ? s.cover.limit_mb : s.offer?.default_mb);
  const [busy, setBusy] = useState(false);
  if (!s.offer) return null;
  const mine = s.cover?.mine;
  if (s.cover && !mine) return null;
  const go = async (cover) => {
    if (!cover && !window.confirm("Stop covering this collab? Nothing new can go in, and what's here stays 30 days, still in your storage, so everybody can keep a copy. Somebody else on the collab can take it over.")) return;
    setBusy(true); onErr("");
    try { onState(await api(`/api/economy/collab/${dealId}/space/`, { method: "POST", body: cover ? { cover, limit_mb: limit } : { cover } })); }
    catch (e) { onErr(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-2 rounded-lg border border-mcz-cyan/25 bg-mcz-cyan/5 p-2 text-xs text-white/70">
      {!mine && <p>Shared files need one person's plan to cover them.{s.best && s.best !== s.me && <> <b className="text-white">@{s.best} has the bigger plan</b>, so it helps most if they turn this on.</>}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2">Up to
          <select className="neon-input !w-auto !py-1" value={limit} data-nomemo="true" onChange={(e) => setLimit(Number(e.target.value))}>
            {[...new Set([...s.offer.choices_mb, limit])].sort((a, b) => a - b).map((c) => <option key={c} value={c}>{size(c)}</option>)}
          </select></label>
        {(!mine || limit !== s.cover.limit_mb) && <button type="button" className={B} disabled={busy} onClick={() => go(true)}>{mine ? "Change the limit" : "My plan covers this collab's files"} · free</button>}
        {mine && <button type="button" className={B} disabled={busy} onClick={() => go(false)}>Stop covering it</button>}
      </div>
      <p>{offerLine(s.offer, limit)}</p>
      {biggerLine(s.offer) && (!s.best || s.best === s.me) && <p>{biggerLine(s.offer)} <button type="button" className="text-mcz-cyan underline" onClick={() => goToSpot("membershipz", "membershipz-plans")}>See the plans</button></p>}
    </div>
  );
}

function Row({ f, dealId, s, act, busy, onErr, onState }) {
  const [pct, setPct] = useState(null);
  const pick = useRef(null);
  const path = `/api/economy/collab/${dealId}/space/files/${f.id}/`;
  const session = f.kind === "session";
  const open = async (own, version) => {
    onErr(""); setPct(0);
    try { const r = own ? await pull(dealId, f.id, { own: true, version, onStep: setPct }) : await openShared(dealId, f.id, setPct); handOff(r.app, "", { sessionId: r.id }); }
    catch (e) { onErr(e.message); } finally { setPct(null); }
  };
  const next = async (file) => {
    if (!file) return;
    const form = new FormData();
    form.append("file", file); form.append("file_id", f.id); form.append("rev", f.rev);
    onErr(""); setPct(0);
    try { const d = await api(`/api/economy/collab/${dealId}/space/files/`, { method: "POST", body: form, timeoutMs: 600_000, onProgress: (p) => setPct(Math.min(99, p.pct || 0)) }); onState(d); if (d.own) onErr("Somebody else had it, so yours was kept beside it. Nothing was overwritten."); }
    catch (e) { onErr(e.message); } finally { setPct(null); }
  };
  const theirs = f.holder && !f.holder.mine;
  return (
    <li className="space-y-2 rounded-lg border border-white/10 bg-black/20 p-2 text-xs">
      <p className="break-words text-sm font-semibold text-white">{session ? "🎛️" : "📄"} {f.name}</p>
      <p className="text-white/60">{session ? `${(DAW_NAMES[f.app] || "DAW").replace(/^\P{L}+/u, "")} session` : "File"} · {size(f.latest?.size_mb || 0)} · version {f.latest?.n} by @{f.latest?.by || "somebody who left"}
        {f.latest && ` · ${new Date(f.latest.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`}</p>
      <p className={theirs ? "text-mcz-gold" : f.holder ? "text-emerald-300" : "text-white/60"}>{turnLine(f)}</p>
      {f.media === "audio" && <audio controls preload="none" className="w-full" src={f.url} />}
      {f.media === "video" && <video controls preload="none" className="max-h-72 w-full rounded-lg" src={f.url} />}
      {f.media === "image" && <img loading="lazy" alt={f.name} className="max-h-72 rounded-lg" src={f.url} />}
      {pct != null ? <p role="status" className="text-mcz-cyan">Working… {pct}%. Keep this page open.</p> : (
        <div className="flex flex-wrap gap-2">
          {session && <button type="button" className={B} disabled={busy} onClick={() => open(false)}>{theirs ? "Open and listen" : s.open ? "Open and work on it" : "Open it"} · free</button>}
          {session && <button type="button" className={B} disabled={busy} title="A session of your own, on your own storage. It's no longer joined to this one." onClick={() => open(true)}><span>Keep my own copy <span className="text-mcz-ember">−{size(f.latest?.size_mb || 0)} of your storage</span></span></button>}
          {f.url && <a className={B} href={`${f.url}?dl=1`} download={f.name} target="_blank" rel="noreferrer">⬇️ Download · free</a>}
          {!session && s.open && !theirs && <button type="button" className={B} disabled={busy} onClick={() => pick.current?.click()}>Send the next version · free</button>}
          {!session && <input ref={pick} type="file" hidden onChange={(e) => { next(e.target.files?.[0]); e.target.value = ""; }} />}
          {!session && s.open && !f.holder && <button type="button" className={B} disabled={busy} onClick={() => act(() => api(`${path}turn/`, { method: "POST", body: { do: "take" } }), true)}>I'm working on it</button>}
          {f.holder?.mine && <button type="button" className={B} disabled={busy} onClick={() => act(() => api(`${path}turn/`, { method: "POST", body: { do: "give" } }), true)}>I'm done, pass it on</button>}
          {theirs && s.open && <button type="button" className={B} disabled={busy || f.asked} onClick={() => act(() => api(`${path}turn/`, { method: "POST", body: { do: "ask" } }), true)}>{f.asked ? "Asked for a turn" : "🙋 Ask for a turn · free"}</button>}
          {f.can_delete && <button type="button" className={B} disabled={busy} onClick={() => window.confirm(`Take “${f.name}” out of the collab, with every version? This can't be undone.`) && act(() => api(path, { method: "DELETE" }))}>Take it out</button>}
        </div>
      )}
      {f.versions?.length > 1 && (
        <details>
          <summary className="cursor-pointer text-mcz-cyan">Earlier versions ({f.versions.length - 1})</summary>
          <ul className="mt-1 space-y-1">
            {f.versions.slice(1).map((v) => (
              <li key={v.n} className="flex flex-wrap items-center gap-2 text-white/60">
                <span className="min-w-0 flex-1">v{v.n} · @{v.by || "somebody"} · {new Date(v.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}{v.note ? ` · ${v.note}` : ""}</span>
                {s.open && !theirs && <button type="button" className="underline" disabled={busy} title="It goes on top as a new version, so the one there now is kept." onClick={() => act(() => api(`${path}versions/${v.n}/`, { method: "POST" }))}>Bring it back · free</button>}
                {(v.by === s.me || s.cover?.mine) && <button type="button" className="underline" disabled={busy} onClick={() => window.confirm(`Remove version ${v.n}? This can't be undone.`) && act(() => api(`${path}versions/${v.n}/`, { method: "DELETE" }))}>Remove</button>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}

export default function CollabSpace({ dealId, me }) {
  const [raw, setRaw] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [pick, setPick] = useState("");
  const [mb, setMb] = useState(0);
  const [pct, setPct] = useState(null);
  const input = useRef(null);
  const load = useCallback(() => api(`/api/economy/collab/${dealId}/space/`).then(setRaw).catch((e) => setErr(e.message)), [dealId]);
  useEffect(() => {
    load(); listSessions().then((r) => setSessions(r.filter((x) => !x.shared && x.sounds))).catch(() => {});
    const t = setInterval(() => { if (document.visibilityState === "visible") load(); }, 30000);
    return () => clearInterval(t);
  }, [load]);
  useEffect(() => { setMb(0); if (pick) loadSession(pick).then((r) => sizeToShare(r?.session)).then(setMb).catch(() => {}); }, [pick]);
  if (!raw) return err ? <p className="text-xs text-white/60">Shared storage: {err}</p> : null;
  const s = { ...raw, me };
  if (!s.can_use) return <p className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs text-white/60">🤝 Shared storage: {s.why}</p>;
  const act = async (fn, again) => { setBusy(true); setErr(""); try { const d = await fn(); if (again) await load(); else setRaw(d); } catch (e) { setErr(e.message); if (again) load(); } finally { setBusy(false); } };
  const add = async (file) => {
    if (!file) return;
    const form = new FormData(); form.append("file", file);
    setErr(""); setPct(0);
    try { setRaw(await api(`/api/economy/collab/${dealId}/space/files/`, { method: "POST", body: form, timeoutMs: 600_000, onProgress: (p) => setPct(Math.min(99, p.pct || 0)) })); }
    catch (e) { setErr(e.message); } finally { setPct(null); }
  };
  const addSession = async () => { setErr(""); setPct(0); try { await putSession(dealId, pick, setPct); setPick(""); await load(); } catch (e) { setErr(e.message); } finally { setPct(null); } };
  const whose = s.cover?.mine ? "your" : `@${s.cover?.username}'s`;
  return (
    <section className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-3" data-tour="collabz-space" aria-label="Shared storage">
      <h4 className="text-sm font-bold text-white">🤝 Shared storage <span className="font-normal text-white/60">what you're both working on</span></h4>
      {s.cover && <p className="text-xs text-white/70">{coverLine(s.cover)}</p>}
      {s.closes_at && <p className="text-xs text-mcz-gold">{endsLine(s.closes_at)}</p>}
      {s.live && <Cover key={`${s.cover?.username}-${s.cover?.limit_mb}`} dealId={dealId} s={s} onState={setRaw} onErr={setErr} />}
      {s.files.length > 0 && <ul className="space-y-2">{s.files.map((f) => <Row key={f.id} f={f} dealId={dealId} s={s} act={act} busy={busy || pct != null} onErr={setErr} onState={setRaw} />)}</ul>}
      {s.open && (pct != null ? <p role="status" className="text-xs text-mcz-cyan">Sending it… {pct}%. Keep this page open.</p> : (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={B} disabled={busy} onClick={() => input.current?.click()}><span>＋ Add a file · free, uses {whose} storage</span></button>
          <input ref={input} type="file" hidden onChange={(e) => { add(e.target.files?.[0]); e.target.value = ""; }} />
          {sessions.length > 0 && (
            <select className="neon-input !w-auto max-w-full !py-1 text-xs" value={pick} data-nomemo="true" aria-label="Add a session from this device" onChange={(e) => setPick(e.target.value)}>
              <option value="">🎛️ Add a music session from this device…</option>
              {sessions.map((x) => <option key={x.id} value={x.id}>{x.name || "Untitled session"} · {(DAW_NAMES[x.app] || x.app).replace(/^\P{L}+/u, "")}</option>)}
            </select>
          )}
          {pick && <button type="button" className={B} disabled={busy} onClick={addSession}><span>Put it here · free <span className="text-mcz-ember">−{size(mb)} of {whose} storage</span></span></button>}
        </div>
      ))}
      {err && <p role="status" className="text-xs text-mcz-ember">{err}</p>}
      <p className="text-[11px] text-white/50">{s.note}</p>
    </section>
  );
}
