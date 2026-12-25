// Every license you hold: the files, the agreement as it was the day you bought it, and where you used the beat.
import { useEffect, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { api } from "../../api.js";
import { handOff } from "../../handoff.js";
import { saveBlob, slug } from "../../mastering/client.js";
import { sizeText, usd } from "../../beatStore.js";
import { Agreement, facts, rapOver } from "./BeatCard.jsx";
import DateLink from "../DateLink.jsx";

function Uses({ lic, kinds, onAdd }) {
  const [k, setK] = useState(kinds[0]?.key || ""), [d, setD] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const add = async () => {
    setBusy(true); setErr("");
    try { const u = await api(`/api/economy/beatz/purchases/${lic.id}/report-usage/`, { method: "POST", body: { usage_kind: k, details: d } }); setD(""); onAdd({ id: u.id, label: u.label, details: u.details }); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  return (
    <details className="text-xs">
      <summary className="cursor-pointer py-1 text-white/75">Where you used it{lic.uses.length ? ` (${lic.uses.length})` : ""}</summary>
      <ul className="space-y-1 py-1">{lic.uses.map((u) => <li key={u.id} className="break-words text-white/70">{u.label}{u.details ? `: ${u.details}` : ""}</li>)}</ul>
      <div className="flex flex-wrap items-center gap-2">
        <select className="neon-input !w-auto" aria-label="Kind of use" value={k} onChange={(e) => setK(e.target.value)}>{kinds.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select>
        <input className="neon-input flex-1" maxLength={300} placeholder="Song name or link" aria-label="Song name or link" value={d} onChange={(e) => setD(e.target.value)} />
        <button type="button" className="re-btn !w-auto px-4" disabled={busy} onClick={add}>Tell the producer · free</button>
      </div>
      <p className="mt-1 text-white/55">The producer sees this next to the sale.</p>
      {err && <p role="alert" className="text-mcz-ember">{err}</p>}
    </details>
  );
}

export default function Licensed({ onBrowse, fresh }) {
  const [d, setD] = useState(null), [err, setErr] = useState("");
  const load = () => { setErr(""); api("/api/economy/beatz/purchases/").then(setD).catch((e) => setErr(e.message)); };
  useEffect(load, [fresh]);
  if (!d) return err ? <p role="alert" className="text-sm text-mcz-ember">{err} <button type="button" className="re-link" onClick={load}>Try again</button></p> : <p className="text-sm text-white/60"><Loader2 size={14} className="mr-1 inline animate-spin" />Loading your licenses…</p>;
  if (!d.licenses.length) return <p className="text-sm text-white/70">Nothing licensed yet. Free ones land here too. <button type="button" className="re-link" onClick={onBrowse}>Find a beat</button></p>;
  return (
    <div className="space-y-3">
      <p className="text-xs text-white/60">{d.keep_note}</p>
      {d.licenses.map((l) => {
        const sound = l.files.find((f) => f.kind !== "stems" && f.kind !== "wav") || l.files.find((f) => f.kind === "wav");
        return (
          <article key={l.id} className="neon-frame space-y-3 p-4">
            <div>
              <h3 className="font-display text-lg font-bold leading-tight">{l.title}</h3>
              <p className="mt-0.5 text-sm text-white/65">{l.label} from @{l.producer}{facts(l) ? ` · ${facts(l)}` : ""}</p>
              <p className="text-xs text-white/55">{l.number} · {l.price_cents ? usd(l.price_cents) : "free"} · <DateLink day={l.purchased_at} />{l.expires_at && <> · {l.ended ? <span className="text-mcz-ember">ended</span> : "ends"} <DateLink day={l.expires_at} /></>}</p>
            </div>
            {l.files.length ? (
              <div className="flex flex-wrap gap-2">
                {l.files.map((f) => <a key={f.kind} href={`${f.url}?dl=1`} target="_blank" rel="noreferrer" className="re-btn !w-auto px-4"><Download size={14} className="mr-1.5" />{f.label} · {sizeText(f.size_bytes)}</a>)}
              </div>
            ) : <p className="text-xs text-mcz-ember">{l.gone}</p>}
            <ul className="list-disc space-y-0.5 pl-4 text-xs text-white/70">{l.lines.map((x) => <li key={x}>{x}</li>)}</ul>
            {l.agreement && <><Agreement text={l.agreement} />
              <button type="button" className="re-link py-1 text-xs" onClick={() => saveBlob(`${slug(l.title)}-license-${l.number}.txt`, new Blob([l.agreement], { type: "text/plain" }))}>Download the agreement</button></>}
            {sound && !l.ended && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                <button type="button" className="re-link py-1" onClick={() => rapOver(sound.url, l.title)}>🥁 Rap over it</button>
                <button type="button" className="re-link py-1" onClick={() => handOff("arsenal", "", { url: sound.url, title: `${l.title} (beat)` })}>⚔️ Record on it in Arsenal</button>
                <button type="button" className="re-link py-1" onClick={() => handOff("mixconnectz", "", { url: sound.url, title: l.title })}>🎚️ Open in Mix ConnectZ</button>
              </div>
            )}
            <Uses lic={l} kinds={d.uses} onAdd={(u) => setD({ ...d, licenses: d.licenses.map((x) => (x.id === l.id ? { ...x, uses: [...x.uses, u] } : x)) })} />
          </article>
        );
      })}
    </div>
  );
}
