// Everything I bought and everything I sold, what still needs doing first. The buttons on an order are the server's `can` list.
import { useEffect, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { api } from "../../api.js";
import { usd } from "../../beatStore.js";
import { handOff } from "../../handoff.js";
import { DO, doLine, sizeText, stateText } from "../../merchShop.js";
import MemberName from "../../MemberName.jsx";
import DateLink from "../DateLink.jsx";
import { Picture } from "./Shop.jsx";

const WORDS = { sent: "Tracking number or link (optional)", tracking: "Tracking number or link", problem: "What's wrong?", refund: "Why? (optional)" };

function Order({ o: first, judge, focus }) {
  const [o, setO] = useState(first), [ask, setAsk] = useState(""), [text, setText] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState("");
  useEffect(() => setO(first), [first]);
  const act = async (what, more = {}) => {
    setBusy(what); setErr("");
    try {
      const r = await api(`/api/economy/merch/orders/${o.id}/`, { method: "POST", body: { do: what, ...more } });
      setO(r.order); setAsk(""); setText(""); window.dispatchEvent(new Event("mcz-stats-refresh"));
    } catch (e) { setErr(e.message); if (e.data?.order) setO(e.data.order); } finally { setBusy(""); }
  };
  const press = (k) => { setErr(""); setText(k === "tracking" ? o.tracking : ""); setAsk(ask === k ? "" : k); };
  const go = () => act(ask, { [{ sent: "tracking", tracking: "tracking", problem: "problem" }[ask] || "reason"]: text });
  const other = o.selling ? o.buyer : o.seller, acts = o.can.filter((k) => k !== "rate");
  return (
    <li id={`order-${o.id}`} className={`scroll-mt-28 space-y-3 py-5 ${focus ? "rounded-xl bg-mcz-gold/10 px-3" : ""}`}>
      <div className="flex gap-3">
        <div className="w-20 shrink-0"><Picture it={o} /></div>
        <div className="min-w-0 flex-1 space-y-0.5 text-sm">
          <p className="break-words font-semibold text-white">{o.title}{o.option && <span className="text-white/70"> · {o.option}</span>}</p>
          <p className={`font-semibold ${o.can.length && o.state !== "done" ? "text-mcz-gold" : "text-white/80"}`}>{stateText(o)}</p>
          <p className="text-white/70">{o.selling ? <><span className="text-emerald-300">+{usd(o.net_received_cents)}</span> of {usd(o.price_cents)}, </> : <>{usd(o.price_cents)}, </>}<DateLink day={o.created_at} /></p>
          <p className="flex flex-wrap items-center gap-x-3 text-white/70">{judge ? <><MemberName username={o.seller} /> to <MemberName username={o.buyer} /></> : other ? <><MemberName username={other} /><button type="button" className="re-link py-1" onClick={() => handOff("messagez", null, { people: [other] })}>Message</button></> : "Their account is closed"}</p>
        </div>
      </div>
      {o.address && <p className="whitespace-pre-line break-words rounded-xl bg-white/5 p-3 text-sm text-white/90"><span className="block text-xs text-white/60">{o.selling ? "Send it to" : "Going to"}</span>{o.address}</p>}
      {o.tracking && <p className="break-words text-sm text-white/80">Tracking: {/^https:\/\//.test(o.tracking) ? <a className="re-link" href={o.tracking} target="_blank" rel="noopener noreferrer nofollow">{o.tracking}</a> : o.tracking}</p>}
      {o.problem && <p className="break-words text-sm text-white/85">“{o.problem}”</p>}
      {o.due_at && <p className="text-xs text-white/65">{o.state === "to_ship" ? (o.selling ? "Send it by " : "Your money comes back if it isn't sent by ") : (o.selling ? "You're paid by " : "The seller is paid on ")}<DateLink day={o.due_at} />.</p>}
      {o.files.length > 0 && <ul className="space-y-1">{o.files.map((f) => <li key={f.url}><a href={f.url} download className="re-link inline-flex min-h-[40px] items-center gap-2 break-all text-sm"><Download size={15} className="shrink-0" />{f.name} <span className="text-white/55">{sizeText(f.size_bytes)}</span></a></li>)}</ul>}
      {!o.selling && !judge && o.state === "done" && !o.files.length && o.delivery !== "ship" && <p className="text-sm text-white/70">The seller hasn't added a file for this one. Ask them for it.</p>}
      {o.can.includes("rate") && <div className="space-y-1"><p className="text-sm text-white/75">{o.rating ? `You rated it ${o.rating}/10` : "How is it?"}</p>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Rate it 1 to 10">{Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <button key={n} type="button" disabled={!!busy} aria-pressed={o.rating === n} onClick={() => act("rate", { rating: n })}
          className={`h-9 w-9 rounded-lg border text-sm ${o.rating === n ? "border-mcz-gold bg-mcz-gold/20 text-white" : "border-white/20 text-white/75 hover:border-white/50"}`}>{n}</button>)}</div></div>}
      {acts.length > 0 && <div className="flex flex-wrap gap-2">{acts.map((k) => <button key={k} type="button" aria-expanded={ask === k} className={`${k === "sent" || k === "arrived" ? "neon-btn-primary" : "re-btn"} !w-auto px-4 text-sm`} onClick={() => press(k)}>{k === "tracking" && !o.tracking ? "Add tracking" : DO[k]}</button>)}</div>}
      {ask && <div className="space-y-2 rounded-xl border border-white/15 p-3">
        {doLine(o, ask, usd) && <p className="text-sm text-white/85">{doLine(o, ask, usd)}</p>}
        {WORDS[ask] && <input className="neon-input" maxLength={ask === "problem" ? 500 : 160} placeholder={WORDS[ask]} aria-label={WORDS[ask]} value={text} onChange={(e) => setText(e.target.value)} />}
        <button type="button" className="neon-btn-primary !w-auto px-5 text-sm" disabled={!!busy || (["problem", "tracking"].includes(ask) && text.trim().length < 5)} onClick={go}>{busy ? <Loader2 className="inline animate-spin" size={14} /> : ask === "tracking" ? "Save" : "Yes, do it"}</button>
      </div>}
      {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
    </li>
  );
}

export default function Orders({ focus, onWaiting, onBrowse }) {
  const [d, setD] = useState(null), [err, setErr] = useState(""), [side, setSide] = useState("");
  const load = () => api("/api/economy/merch/orders/").then((r) => { setD(r); setErr(""); onWaiting?.(r.waiting); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (d && focus) document.getElementById(`order-${focus}`)?.scrollIntoView({ block: "center" }); }, [!!d, focus]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return err ? <p role="alert" className="text-sm text-mcz-ember">{err} <button type="button" className="re-link" onClick={load}>Try again</button></p> : <p className="text-sm text-white/60"><Loader2 className="mr-2 inline animate-spin" size={16} />Loading…</p>;
  const both = d.orders.some((o) => o.selling) && d.orders.some((o) => !o.selling);
  const rows = d.orders.filter((o) => !both || !side || (side === "sold") === o.selling);
  return (
    <div className="space-y-4">
      {d.problems?.length > 0 && <section className="space-y-1"><h3 className="font-semibold text-mcz-gold">Waiting on you to decide</h3><ul className="divide-y divide-white/15">{d.problems.map((o) => <Order key={o.id} o={o} judge />)}</ul></section>}
      {both && <div className="flex gap-2" role="group" aria-label="Which orders">{[["", "All"], ["bought", "Bought"], ["sold", "Sold"]].map(([k, l]) => <button key={k} type="button" aria-pressed={side === k} className={`pill ${side === k ? "!border-mcz-gold !text-white" : ""}`} onClick={() => setSide(k)}>{l}</button>)}</div>}
      {!rows.length && <p className="text-sm text-white/75">What you buy and sell shows here. <button type="button" className="re-link py-1" onClick={onBrowse}>See the shop</button></p>}
      <ul className="divide-y divide-white/15">{rows.map((o) => <Order key={o.id} o={o} focus={String(o.id) === String(focus)} />)}</ul>
      {rows.length > 0 && <p className="text-xs text-white/60">{d.rule}</p>}
    </div>
  );
}
