// MerchZ's shelf: search it, open one thing, and buy it. What a buyer gets and every cost is on the page before the button.
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2, ShoppingBag } from "lucide-react";
import { api } from "../../api.js";
import { usd } from "../../beatStore.js";
import { handOff } from "../../handoff.js";
import { CATS, SORTS, catName, getsLine, joined, shelfQuery } from "../../merchShop.js";
import MemberName from "../../MemberName.jsx";
import { MONEY } from "../../resources.js";
import AddMoney from "../AddMoney.jsx";
import { Lightbox } from "../MediaGallery.jsx";
import { RatingNumber } from "../Rating.jsx";
import SendTo from "../SendTo.jsx";
import { ShareLink, chip } from "../lessonz/bits.jsx";

const REASONS = [["fake", "It's fake or not theirs to sell"], ["illegal", "It isn't legal to sell"], ["scam", "It's a scam"], ["other", "Something else"]];

export const Picture = ({ it, className = "" }) => (it.image_url
  ? <img src={it.image_url} alt="" loading="lazy" className={`aspect-square w-full rounded-xl object-cover ${className}`} />
  : <div className={`flex aspect-square w-full items-center justify-center rounded-xl bg-white/5 ${className}`}><ShoppingBag className="text-white/30" aria-hidden="true" /></div>);

export function Grid({ items, onOpen }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
      {items.map((it) => (
        <li key={it.id}>
          <button type="button" onClick={() => onOpen(it)} className="group block w-full text-left">
            <Picture it={it} className="transition group-hover:brightness-110" />
            <span className="mt-2 block break-words text-sm font-semibold leading-snug text-white">{it.title}</span>
            <span className="block text-sm text-white/80">{usd(it.price_cents)}{it.shipping_cents > 0 && <span className="text-xs text-white/55"> + {usd(it.shipping_cents)} shipping</span>}</span>
            <span className="block break-words text-xs text-white/55">@{it.seller}{it.sold > 0 && ` · ${it.sold} sold`}{it.rating != null && ` · ${it.rating}/10`}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** What it is, its pictures, how it reaches you and how it was rated. The public page draws the same one. */
export function About({ it }) {
  const [big, setBig] = useState(-1);
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div className="space-y-2">
        <button type="button" className="block w-full" disabled={!it.photos.length} aria-label="Open the pictures" onClick={() => setBig(0)}><Picture it={it} /></button>
        {it.photos.length > 1 && <div className="flex flex-wrap gap-2">{it.photos.slice(1).map((p, i) => (
          <button key={p.url} type="button" aria-label={`Picture ${i + 2}`} onClick={() => setBig(i + 1)}><img src={p.url} alt="" loading="lazy" className="h-16 w-16 rounded-lg object-cover" /></button>))}</div>}
        {big >= 0 && <Lightbox shots={it.photos} index={big} onIndex={setBig} onClose={() => setBig(-1)} />}
      </div>
      <div className="space-y-3">
        <h3 className="break-words font-display text-2xl font-extrabold leading-tight text-white">{it.title}</h3>
        <p className="text-sm text-white/65">{catName(it.category)} · {getsLine(it)}</p>
        {it.rating != null && <p className="flex items-center gap-2 text-sm text-white/70"><RatingNumber value={Math.round(it.rating)} exact={it.rating} size="md" outOf /> from {it.rated} {it.rated === 1 ? "buyer" : "buyers"}</p>}
        {it.description && <p className="whitespace-pre-line break-words text-sm text-white/85">{it.description}</p>}
      </div>
    </div>
  );
}

function Report({ id }) {
  const [open, setOpen] = useState(false), [said, setSaid] = useState("");
  const send = (reason) => api("/api/economy/report/", { method: "POST", body: { item: `merch:${id}`, reason: reason === "fake" ? "stolen" : "other", note: `MerchZ listing: ${reason}` } }).then(() => setSaid("Reported. The seller isn't told who.")).catch((e) => setSaid(e.message));
  if (said) return <p role="status" className="text-xs text-white/65">{said}</p>;
  if (!open) return <button type="button" className="re-link py-1 text-xs" onClick={() => setOpen(true)}>Report this</button>;
  return <div className="flex flex-wrap gap-2">{REASONS.map(([k, l]) => <button key={k} type="button" className="pill text-xs" onClick={() => send(k)}>{l}</button>)}</div>;
}

function Buy({ it, rule, canShip, noMinors, addressMax, money, onBought }) {
  const [option, setOption] = useState(""), [address, setAddress] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const total = it.total_cents, ship = it.delivery === "ship", short = money != null && money < total;
  if (ship && !canShip) return <p className="text-sm text-white/75">{noMinors}</p>;
  if (ship && it.left === 0) return <p className="text-sm text-white/75">Sold out.</p>;
  const ready = (!it.options.length || option) && (!ship || address.trim().length >= 10);
  const buy = async () => {
    setBusy(true); setErr("");
    try { onBought(await api(`/api/economy/merch/${it.id}/buy/`, { method: "POST", body: { price_cents: total, option, address: address.trim() } })); } catch (e) { setErr(e.message); setBusy(false); }
  };
  return (
    <div className="space-y-4 border-t border-white/15 pt-4">
      {it.options.length > 0 && <div className="space-y-2"><p className="text-sm font-semibold">Pick one</p><div className="flex flex-wrap gap-2" role="group" aria-label="Choices">{it.options.map((o) => <button key={o} type="button" className={chip(option === o)} aria-pressed={option === o} onClick={() => setOption(o)}>{o}</button>)}</div></div>}
      {ship && <label className="block space-y-1 text-sm"><span className="font-semibold">Where should it go?</span>
        <textarea className="neon-input" rows={3} maxLength={addressMax} autoComplete="street-address" placeholder={"Full name\nStreet and number\nCity, state, postcode, country"} value={address} onChange={(e) => setAddress(e.target.value)} />
        <span className="block text-xs text-white/60">Only @{it.seller} sees this, and it's wiped when the order is finished.</span></label>}
      {ship && <p className="text-xs text-white/70">{rule}</p>}
      {short ? <div className="space-y-2 text-sm text-white/75"><p>{usd(total)} in all. Your balance is {usd(money)}.</p><AddMoney need={total - money} back="merch" /></div> : (
        <button type="button" className="neon-btn-primary" disabled={busy || !ready} onClick={buy}>
          {busy ? <Loader2 className="mr-1 inline animate-spin" size={16} /> : null}Buy it · <span className="text-mcz-ember">−{usd(total)} {MONEY}</span></button>)}
      {!short && !ready && <p className="text-xs text-white/60">{it.options.length && !option ? "Pick one first." : "Write the address first."}</p>}
      {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
    </div>
  );
}

export function Item({ it, shelf, money, onBack, onBought, onShop, onOrders, onEdit }) {
  const top = useRef(null);
  useEffect(() => { top.current?.scrollIntoView({ block: "start" }); }, [it.id]);
  const has = it.bought && it.delivery === "file";
  return (
    <article ref={top} className="scroll-mt-24 space-y-4">
      <button type="button" className="re-link inline-flex min-h-[40px] items-center gap-1 text-sm" onClick={onBack}><ArrowLeft size={15} />Back to the shop</button>
      <About it={it} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm"><MemberName username={it.seller} />
        <button type="button" className="re-link py-1" onClick={() => onShop(it.seller)}>More from this shop</button>
        {!it.mine && <button type="button" className="re-link py-1" onClick={() => handOff("messagez", null, { people: [it.seller], about: `merch:${it.id}`, title: it.title })}>Ask the seller</button>}</div>
      {it.mine ? <button type="button" className="re-btn !w-auto px-4" onClick={() => onEdit(it)}>Edit your listing</button>
        : has ? <button type="button" className="neon-btn-primary !w-auto px-5" onClick={onOrders}>You have this · open your files</button>
          : <Buy key={it.id} it={it} rule={shelf.rule} canShip={shelf.can_ship} noMinors={shelf.no_minors} addressMax={shelf.address_max} money={money} onBought={onBought} />}
      <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-3"><ShareLink path={`/merch?i=${it.id}`} title={it.title} />
        <SendTo from="merchz" kind="image" item={{ title: it.title, item: `merch:${it.id}`, link: `${window.location.origin}/merch?i=${it.id}` }} />
        {!it.mine && <Report id={it.id} />}</div>
    </article>
  );
}

/** Search, categories and the grid. `path` is the signed-in shelf or the public one. */
export function Browse({ path, auth = true, by, onBy, onOpen, onShelf, empty }) {
  const [q, setQ] = useState(""), [category, setCategory] = useState(""), [sort, setSort] = useState("new");
  const [d, setD] = useState(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false), turn = useRef(0);
  const ask = (offset) => {
    const mine = ++turn.current;
    setErr(""); setBusy(true);
    api(`${path}${shelfQuery({ q, category, sort, by }, offset)}`, { auth }).then((r) => {
      if (mine !== turn.current) return;
      setD((was) => ({ ...r, items: offset && was ? joined(was.items, r.items) : r.items })); onShelf?.(r); setBusy(false);
    }).catch((e) => { if (mine === turn.current) { setErr(e.message); setBusy(false); } });
  };
  useEffect(() => { const t = setTimeout(() => ask(0), d ? 300 : 0); return () => clearTimeout(t); }, [q, category, sort, by]); // eslint-disable-line react-hooks/exhaustive-deps
  const narrowed = q.trim() || category || by;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input type="search" className="neon-input flex-1" maxLength={80} placeholder="Search the shop" aria-label="Search the shop" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="neon-input !w-auto" aria-label="Order" data-nomemo="true" value={sort} onChange={(e) => setSort(e.target.value)}>{SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Category">{CATS.map(([k, l]) => <button key={k} type="button" className={chip(category === k)} aria-pressed={category === k} onClick={() => setCategory(k)}>{l}</button>)}</div>
      {by && <p className="text-sm text-white/80">@{by}'s shop · <button type="button" className="re-link py-1" onClick={() => onBy("")}>See everybody's</button></p>}
      {err && <p role="alert" className="text-sm text-mcz-ember">{err} <button type="button" className="re-link" onClick={() => ask(0)}>Try again</button></p>}
      {!d && !err && <p className="text-sm text-white/60"><Loader2 className="mr-2 inline animate-spin" size={16} />Loading…</p>}
      {d?.items.length === 0 && (narrowed ? <p className="text-sm text-white/75">Nothing matches that. {category === "beats" && "Beats with licenses are in BeatZ."}</p> : empty)}
      {d?.items.length > 0 && <Grid items={d.items} onOpen={onOpen} />}
      {d?.next_offset != null && <button type="button" className="re-btn" disabled={busy} onClick={() => ask(d.next_offset)}>{busy ? "Loading…" : "Show more"}</button>}
    </div>
  );
}
