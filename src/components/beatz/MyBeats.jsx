// A producer's own beats: what is on sale, what a draft still needs, what sold and where the buyers used it.
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../../api.js";
import { MONEY } from "../../resources.js";
import MemberName from "../../MemberName.jsx";
import DateLink from "../DateLink.jsx";
import { priceLine, sizeText, usd } from "../../beatStore.js";
import { Agreement, beatLink, copyText, facts } from "./BeatCard.jsx";

export default function MyBeats({ meta, me, onEdit, onSell, fresh }) {
  const [beats, setBeats] = useState(null), [e, setE] = useState(null), [err, setErr] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(0);
  const load = () => {
    setErr("");
    api("/api/economy/beatz/my-beats/").then((d) => setBeats(d.beats)).catch((x) => setErr(x.message));
    api("/api/economy/beatz/earnings/").then(setE).catch(() => {});
  };
  useEffect(load, [fresh]);
  const put = async (b, call) => { setBusy(b.id); setErr(""); setMsg(""); try { await call(); load(); } catch (x) { setErr(x.message); } finally { setBusy(0); } };
  const sale = (b, listed) => put(b, () => api(`/api/economy/beatz/${b.id}/`, { method: "PATCH", body: { listed } }));
  const del = (b) => {
    if (!window.confirm(b.sold ? `Take “${b.title}” off sale? ${b.sold} licensed it, so their files stay.` : `Delete “${b.title}” and its files? This can't be undone.`)) return;
    put(b, async () => setMsg((await api(`/api/economy/beatz/${b.id}/`, { method: "DELETE" })).detail));
  };
  if (!beats) return err ? <p role="alert" className="text-sm text-mcz-ember">{err} <button type="button" className="re-link" onClick={load}>Try again</button></p> : <p className="text-sm text-white/60"><Loader2 size={14} className="mr-1 inline animate-spin" />Loading your beats…</p>;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" className="neon-btn-primary !w-auto px-5" onClick={onSell}>Sell a beat</button>
        {beats.some((b) => b.listed) && <button type="button" className="re-link py-2 text-sm" onClick={async () => { const u = `${window.location.origin}/beat?by=${me}`; setMsg(await copyText(u) ? "Your store's link is copied. Anybody can hear your beats there." : u); }}>Copy my store's link</button>}
      </div>
      {msg && <p role="status" className="break-words text-sm text-emerald-300">{msg}</p>}
      {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
      {e && (e.total_sales > 0 || e.free_licenses > 0) && (
        <details className="neon-frame p-4">
          <summary className="cursor-pointer text-sm"><span className="font-semibold text-emerald-300">+{usd(e.total_earnings_cents)} {MONEY}</span> after the fee, from {e.total_sales} sale{e.total_sales === 1 ? "" : "s"}{e.free_licenses ? ` · ${e.free_licenses} free` : ""}</summary>
          <ul className="mt-2 divide-y divide-white/10">
            {e.sales.map((s) => (
              <li key={s.id} className="space-y-1 py-2 text-xs text-white/75">
                <p><MemberName username={s.buyer} /> · {s.title} · {s.label} · {s.price_cents ? <span className="text-emerald-300">+{usd(s.payout_cents)}</span> : "free"} · <DateLink day={s.at} /></p>
                {s.uses.map((u, i) => <p key={i} className="break-words text-white/60">Used it: {u.label}{u.details ? `, ${u.details}` : ""}</p>)}
                {s.agreement && <Agreement text={s.agreement} />}
              </li>
            ))}
          </ul>
        </details>
      )}
      {!beats.length && <p className="text-sm text-white/70">You haven't listed a beat yet.</p>}
      {beats.map((b) => (
        <article key={b.id} className="neon-frame space-y-3 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h3 className="font-display text-lg font-bold leading-tight">{b.title}</h3>
            <span className={`text-xs font-semibold ${b.taken ? "text-mcz-pink" : b.listed ? "text-emerald-300" : "text-amber-300"}`}>{b.taken ? "Sold outright" : b.listed ? "On sale" : b.sold ? "Off sale" : "Draft"}</span>
          </div>
          <p className="text-sm text-white/65">{facts(b)} · {priceLine(b.options)}{b.sold ? ` · ${b.sold} licensed` : ""}</p>
          {b.audio_url && <audio controls preload="none" src={b.audio_url} className="w-full" />}
          {b.audio_url && !b.protected && <p className="text-xs text-amber-300">This is the whole untagged beat, and anybody can keep it. Press Change it and give the file again: buyers will hear a tagged preview instead.</p>}
          {b.missing.map((m) => <p key={m.option} className="text-xs text-amber-300">{meta.licenses.find((l) => l.kind === m.option)?.label} still needs {m.needs === "stems" ? "its stems (.zip)" : `the ${m.needs.toUpperCase()}`}.</p>)}
          {b.files.length > 0 && <p className="text-xs text-white/60">{b.files.map((x) => <a key={x.kind} className="mr-3 inline-block py-1 underline" href={`${x.url}?dl=1`} target="_blank" rel="noreferrer">{x.label} · {sizeText(x.size_bytes)}</a>)}</p>}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            {!b.taken && <button type="button" className="re-btn !w-auto px-4" disabled={busy === b.id} onClick={() => onEdit(b)}>Change it</button>}
            {!b.taken && (b.listed ? <button type="button" className="re-link py-2" disabled={busy === b.id} onClick={() => sale(b, false)}>Take off sale</button> : <button type="button" className="re-link py-2" disabled={busy === b.id} onClick={() => sale(b, true)}>Put on sale</button>)}
            {b.listed && !b.taken && <button type="button" className="re-link py-2" onClick={async () => setMsg(await copyText(beatLink(b.id)) ? "Link copied." : beatLink(b.id))}>Copy its link</button>}
            {!(b.sold && !b.listed) && <button type="button" className="py-2 text-white/55 underline" disabled={busy === b.id} onClick={() => del(b)}>{b.sold ? "Remove" : "Delete"}</button>}
          </div>
        </article>
      ))}
    </div>
  );
}
