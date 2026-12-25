// Offers made and received. Which buttons a person has is the server's (`can`), so a stale screen can't answer twice.
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../../api.js";
import { centsFrom, usd } from "../../beatStore.js";
import { Buy } from "./BeatCard.jsx";

const SAYS = { open: "waiting", countered: "another price", accepted: "agreed", declined: "declined", withdrawn: "withdrawn", paid: "bought", ended: "ran out" };
const until = (iso) => { const h = Math.max(0, Math.round((new Date(iso) - Date.now()) / 3600000)); return h >= 48 ? `${Math.round(h / 24)} days left` : h > 1 ? `${h} hours left` : "about an hour left"; };

function Row({ o, onChange, onBought }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [mode, setMode] = useState(""), [v, setV] = useState("");
  const act = async (what, more = {}) => {
    setBusy(true); setErr("");
    try { onChange(await api(`/api/economy/beatz/offers/${o.id}/`, { method: "POST", body: { do: what, ...more } })); setMode(""); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const live = o.can.length > 0;
  return (
    <li className="space-y-2 py-3">
      <p className="text-sm"><span className="font-semibold text-white">{usd(o.amount_cents)}</span> <span className="text-white/70">for “{o.title}” ({o.label}, listed at {usd(o.asked_cents)}), {o.mine ? "to" : "from"} @{o.with}</span></p>
      <p className={`text-xs ${o.state === "accepted" || o.state === "paid" ? "text-emerald-300" : "text-white/60"}`}>{SAYS[o.state]}{live ? ` · ${until(o.ends_at)}` : ""}{o.state === "accepted" && !o.mine ? " · they can buy it now" : ""}</p>
      {live && mode !== "buy" && (
        <div className="flex flex-wrap items-center gap-2">
          {o.can.includes("buy") && <button type="button" className="re-btn re-btn-cyan !w-auto px-4" onClick={() => setMode("buy")}>Buy it <span className="ml-1 text-mcz-ember">−{usd(o.amount_cents)}</span></button>}
          {o.can.includes("accept") && <button type="button" className="re-btn re-btn-emerald !w-auto px-4" disabled={busy} onClick={() => act("accept")}>Accept {usd(o.amount_cents)}</button>}
          {o.can.includes("counter") && <button type="button" className="re-btn !w-auto px-4" disabled={busy} onClick={() => setMode(mode === "counter" ? "" : "counter")}>Another price</button>}
          {o.can.includes("decline") && <button type="button" className="re-link py-2 text-xs" disabled={busy} onClick={() => act("decline")}>Decline</button>}
          {o.can.includes("withdraw") && <button type="button" className="re-link py-2 text-xs" disabled={busy} onClick={() => act("withdraw")}>Withdraw</button>}
        </div>
      )}
      {mode === "counter" && <span className="flex items-center gap-2 text-sm">$<input className="neon-input !w-28" inputMode="decimal" aria-label="Your price" value={v} onChange={(e) => setV(e.target.value)} />
        <button type="button" className="re-btn !w-auto px-4" disabled={busy || centsFrom(v) === null} onClick={() => act("counter", { amount_cents: centsFrom(v) })}>Send</button></span>}
      {mode === "buy" && <Buy beatId={o.beat_id} option={o.option} onDone={onBought} onClose={() => setMode("")} />}
      {err && <p role="alert" className="text-xs text-mcz-ember">{err}</p>}
    </li>
  );
}

export default function Offers({ onBought }) {
  const [d, setD] = useState(null), [err, setErr] = useState("");
  const load = () => { setErr(""); api("/api/economy/beatz/offers/").then(setD).catch((e) => setErr(e.message)); };
  useEffect(load, []);
  if (!d) return err ? <p role="alert" className="text-sm text-mcz-ember">{err} <button type="button" className="re-link" onClick={load}>Try again</button></p> : <p className="text-sm text-white/60"><Loader2 size={14} className="mr-1 inline animate-spin" />Loading offers…</p>;
  const swap = (list) => (o) => setD({ ...d, [list]: d[list].map((x) => (x.id === o.id ? o : x)) });
  return (
    <div className="space-y-6">
      <p className="text-xs text-white/60">{d.note}</p>
      {[["received", "For your beats", "None yet. Turn offers on for a license when you list a beat."], ["made", "Yours", "None yet. Look for “Make an offer” under a license."]].map(([k, title, none]) => (
        <section key={k}>
          <h3 className="font-display text-base font-bold">{title}</h3>
          {d[k].length ? <ul className="divide-y divide-white/10">{d[k].map((o) => <Row key={o.id} o={o} onChange={swap(k)} onBought={() => { load(); onBought(); }} />)}</ul> : <p className="mt-1 text-sm text-white/60">{none}</p>}
        </section>
      ))}
    </div>
  );
}
