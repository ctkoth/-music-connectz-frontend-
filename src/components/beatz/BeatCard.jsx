// One beat on the shelf. What is said about it, what each license allows, whether it can be bought and why not are the server's.
// The player is the tagged preview; the files people pay for never have an address here.
import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck, ChevronDown, Flag, Link2, Loader2 } from "lucide-react";
import { api } from "../../api.js";
import { goToSpot } from "../../goto.js";
import { handInPlace } from "../../handoff.js";
import { MONEY } from "../../resources.js";
import MemberName from "../../MemberName.jsx";
import AddMoney from "../AddMoney.jsx";
import SendTo from "../SendTo.jsx";
import { priceLine, usd } from "../../beatStore.js";

/** "Trap · 140 BPM · A minor" */
export const facts = (b) => [b.genre, b.bpm || b.tempo_bpm ? `${b.bpm || b.tempo_bpm} BPM` : "", b.key ? `${b.key.replace("m", "")} ${b.key.endsWith("m") ? "minor" : "major"}` : ""].filter(Boolean).join(" · ");

/** Open a beat in RapZ, Ride the beat. Its own slot, because the coach's recorder on that screen takes whatever is handed to "rapz". */
export const rapOver = (url, title) => { handInPlace("ridethebeat", { url, title }); goToSpot("rapz", "rapz-ridethebeat"); };

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
export const beatLink = (id) => `${window.location.origin}/beat?b=${id}`;

export function Agreement({ text, open = false }) {
  return (
    <details open={open} className="rounded-lg border border-white/10 p-2 text-xs">
      <summary className="cursor-pointer text-white/75">Read the agreement</summary>
      <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-words font-sans leading-relaxed text-white/80">{text}</pre>
    </details>
  );
}

/** The quote and the press that pays. A price that moved since it was shown is refused by the server, not charged. */
export function Buy({ beatId, option, onDone, onClose }) {
  const [q, setQ] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const load = () => { setErr(""); api(`/api/economy/beatz/${beatId}/purchase/?option=${option}`).then(setQ).catch((e) => setErr(e.message)); };
  useEffect(load, [beatId, option]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!q) return <div className="text-xs text-white/60">{err ? <p role="alert" className="text-mcz-ember">{err} <button type="button" className="re-link" onClick={load}>Try again</button></p> : <><Loader2 size={12} className="mr-1 inline animate-spin" />Getting the price…</>}</div>;
  const price = q.price_cents, short = q.balance_cents < price;
  const buy = async () => {
    setBusy(true); setErr("");
    try { onDone(await api(`/api/economy/beatz/${beatId}/purchase/`, { method: "POST", body: { option, price_cents: price } })); } catch (e) {
      const s = e.message || "That didn't go through. Nothing was charged.";
      load();
      setErr(s);
    } finally { setBusy(false); }
  };
  return (
    <div className="space-y-2 rounded-xl border border-white/15 bg-white/[0.03] p-3 text-xs">
      <p className="text-sm text-white/85">
        {price ? <span className="font-semibold text-mcz-ember">−{usd(price)} {MONEY}</span> : <span className="font-semibold text-emerald-300">Free</span>}
        {" "}for the {q.option.label}{q.option.agreed ? <span className="text-emerald-300"> (your agreed price, listed at {usd(q.option.listed_cents)})</span> : ""}
      </p>
      <p className="text-white/70"><span className="text-emerald-300">+ {q.files.join(", ") || "nothing yet"}</span>, and the agreement below.</p>
      {price > 0 && <p className="text-white/60">You have {usd(q.balance_cents)}. @{q.producer} gets {usd(q.producer_cents)}, the platform fee is {usd(q.fee_cents)}. Not refundable. If it fails, nothing is charged.</p>}
      <Agreement text={q.agreement} />
      <p className="text-white/55">{q.rules_note}</p>
      {!q.can_buy ? <p className="text-mcz-ember">{q.why_not}</p>
        : short ? <div className="space-y-1"><p className="text-mcz-ember">You're {usd(price - q.balance_cents)} short.</p><AddMoney need={price - q.balance_cents} back="beat" /></div>
        : <button type="button" className="neon-btn-primary !w-auto px-5" disabled={busy} onClick={buy}>{busy ? "One moment…" : price ? `Pay ${usd(price)} and license it` : "Get it · free"}</button>}
      <button type="button" className="ml-3 py-2 text-white/60 underline" onClick={onClose}>Close</button>
      {err && <p role="alert" className="text-mcz-ember">{err}</p>}
    </div>
  );
}

function Offer({ beat, opt, onDone, onClose }) {
  const [v, setV] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const send = async () => {
    setBusy(true); setErr("");
    try {
      await api(`/api/economy/beatz/${beat.id}/offer/`, { method: "POST", body: { option: opt.kind, amount_cents: Math.round(parseFloat(v || "0") * 100) } });
      onDone(`Offer sent to @${beat.producer}. You'll hear back in your notifications, and nothing is charged unless you buy.`);
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-2 rounded-xl border border-white/15 p-3 text-xs">
      <label className="block text-white/75">Your price for the {opt.label}, listed at {usd(opt.price_cents)}
        <span className="mt-1 flex items-center gap-2">$<input className="neon-input !w-28" inputMode="decimal" value={v} onChange={(e) => setV(e.target.value.replace(/[^0-9.]/g, ""))} />
          <button type="button" className="re-btn !w-auto px-4" disabled={busy || !(parseFloat(v) > 0)} onClick={send}>{busy ? "Sending…" : "Send the offer · free"}</button></span></label>
      <p className="text-white/55">The producer has 7 days to say yes, no or another price. Nothing is held or charged by an offer.</p>
      <button type="button" className="py-1 text-white/60 underline" onClick={onClose}>Close</button>
      {err && <p role="alert" className="text-mcz-ember">{err}</p>}
    </div>
  );
}

function Report({ id }) {
  const [st, setSt] = useState("");
  const send = async (reason) => { try { await api("/api/economy/report/", { method: "POST", body: { item: `beat:${id}`, reason, note: reason === "other" ? "BeatZ listing: not theirs to sell" : "" } }); setSt("Reported. The producer isn't told who."); } catch (e) { setSt(e.message); } };
  return (
    <details className="text-xs text-white/60">
      <summary className="inline-flex min-h-[32px] cursor-pointer items-center gap-1"><Flag size={12} /> Report</summary>
      {st ? <p role="status">{st}</p> : (
        <span className="flex flex-wrap gap-3 py-1">
          <button type="button" className="underline" onClick={() => send("other")}>It isn't theirs to sell</button>
          <button type="button" className="underline" onClick={() => send("hate")}>Hate or abuse</button>
          <button type="button" className="underline" onClick={() => send("spam")}>Spam</button>
        </span>
      )}
    </details>
  );
}

export default function BeatCard({ beat, onChange, onTag, onProducer, onLicensed, startOpen = false }) {
  const [open, setOpen] = useState(startOpen), [at, setAt] = useState(null), [msg, setMsg] = useState(""), [err, setErr] = useState("");
  const save = async () => {
    const on = !beat.saved;
    onChange({ ...beat, saved: on });
    try { await api(`/api/economy/beatz/${beat.id}/save/`, { method: "POST", body: { on } }); } catch (e) { onChange({ ...beat, saved: !on }); setErr(e.message); }
  };
  const share = async () => { setMsg(await copyText(beatLink(beat.id)) ? "Link copied. Anybody can hear it there, signed in or not." : beatLink(beat.id)); };
  const bought = (r) => {
    setAt(null);
    setMsg(`Licensed. Your files and the agreement are in Licensed.${r.price_cents ? ` ${usd(r.producer_payout_cents)} went to @${beat.producer}.` : ""}`);
    onChange({ ...beat, sold: beat.sold + 1, taken: beat.taken || r.option === "exclusive", owned_by_me: true,
               options: beat.options.map((o) => (o.kind === r.option ? { ...o, can_buy: false, why_not: "You already hold this license." } : r.option === "exclusive" ? { ...o, can_buy: false, why_not: "The exclusive license has been sold." } : o)) });
    onLicensed?.(r);
  };
  return (
    <article className="neon-frame space-y-3 p-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg font-bold leading-tight">{beat.title}</h3>
          <p className="mt-0.5 text-sm text-white/65">{beat.mine ? "Your beat" : <>by <MemberName username={beat.producer} /></>} · {facts(beat)}</p>
        </div>
        <button type="button" aria-pressed={!!beat.saved} aria-label={beat.saved ? "Saved. Press to let it go" : "Save for later"} title={beat.saved ? "Saved" : "Save for later"} className="min-h-[40px] min-w-[40px] text-white/70 hover:text-white" onClick={save}>
          {beat.saved ? <BookmarkCheck size={20} className="mx-auto text-mcz-cyan" /> : <Bookmark size={20} className="mx-auto" />}</button>
      </div>
      {beat.audio_url ? <audio controls controlsList="nodownload" preload="none" src={beat.audio_url} className="w-full" /> : <p className="text-xs text-white/60">No preview yet.</p>}
      {beat.description && <p className="whitespace-pre-line text-sm text-white/75">{beat.description}</p>}
      {beat.tags.length > 0 && <div className="flex flex-wrap gap-1.5">{beat.tags.map((t) => <button key={t} type="button" className="pill" onClick={() => onTag?.(t)}>#{t}</button>)}</div>}

      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-white/15 px-3 text-left text-sm hover:border-mcz-cyan">
        <span className="font-semibold text-white">{priceLine(beat.options)} <span className="font-normal text-white/60">· {beat.options.length} license{beat.options.length === 1 ? "" : "s"}{beat.sold ? ` · ${beat.sold} sold` : ""}</span></span>
        <ChevronDown size={16} className={`shrink-0 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul className="divide-y divide-white/10">
          {beat.options.map((o) => (
            <li key={o.kind} className="space-y-2 py-3 first:pt-0">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <h4 className="text-sm font-semibold text-white">{o.label}</h4>
                <span className={`text-sm font-semibold ${o.price_cents ? "text-white" : "text-emerald-300"}`}>{o.price_cents ? `${usd(o.price_cents)} ${MONEY}` : "Free"}</span>
              </div>
              <p className="text-xs text-white/70">{o.says}</p>
              <ul className="list-disc space-y-0.5 pl-4 text-xs text-white/65">{o.lines.map((x) => <li key={x}>{x}</li>)}</ul>
              {!beat.mine && (o.can_buy ? (
                at?.kind === o.kind ? (at.offer ? <Offer beat={beat} opt={o} onDone={(m) => { setAt(null); setMsg(m); }} onClose={() => setAt(null)} /> : <Buy beatId={beat.id} option={o.kind} onDone={bought} onClose={() => setAt(null)} />) : (
                  <div className="flex flex-wrap items-center gap-4">
                    <button type="button" className="re-btn re-btn-cyan !w-auto px-4" onClick={() => { setMsg(""); setAt({ kind: o.kind }); }}>{o.price_cents ? <>License it <span className="text-mcz-ember">−{usd(o.price_cents)}</span></> : "Get it · free"}</button>
                    {o.offers && <button type="button" className="re-link py-2 text-xs" onClick={() => { setMsg(""); setAt({ kind: o.kind, offer: true }); }}>Make an offer</button>}
                  </div>
                )) : <p className={`text-xs ${/hold this/.test(o.why_not) ? "text-emerald-300" : "text-white/60"}`}>{/hold this/.test(o.why_not) ? "✓ " : ""}{o.why_not}</p>)}
            </li>
          ))}
        </ul>
      )}
      {msg && <p role="status" className="break-words text-xs text-emerald-300">{msg}</p>}
      {err && <p role="alert" className="text-xs text-mcz-ember">{err}</p>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        {beat.audio_url && <button type="button" className="re-link py-1" onClick={() => rapOver(beat.audio_url, beat.title)}>🥁 Rap over it · free</button>}
        <button type="button" className="re-link inline-flex items-center gap-1 py-1" onClick={share}><Link2 size={12} /> Copy its link</button>
        {onProducer && !beat.mine && <button type="button" className="re-link py-1" onClick={() => onProducer(beat.producer)}>More from @{beat.producer}</button>}
        {!beat.mine && <Report id={beat.id} />}
      </div>
      {beat.listed !== false && <SendTo from="beatz" kind="audio" item={{ title: beat.title, item: `beat:${beat.id}`, link: `${window.location.origin}/beat?b=${beat.id}`, audio_url: beat.audio_url || "" }} />}
    </article>
  );
}
