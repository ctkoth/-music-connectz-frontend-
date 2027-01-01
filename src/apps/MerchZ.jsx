// MerchZ: a shop for every member. Downloads open when they're paid for; shipped things have their money held until they arrive.
// Prices, limits, what an order may do next and every refusal are the server's (merch.py, merch_orders.py). Pieces: components/merchz/.
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { usd } from "../beatStore.js";
import MerchDesigner from "../components/MerchDesigner.jsx";
import ShopList from "../components/ShopList.jsx";
import MyShop, { SellForm } from "../components/merchz/MyShop.jsx";
import Orders from "../components/merchz/Orders.jsx";
import { Browse, Item } from "../components/merchz/Shop.jsx";
import { onSpot } from "../goto.js";
import { onHandoff } from "../handoff.js";
import { IconImg } from "../IconImg.jsx";
import { HIDE_PURCHASES } from "../platform.js";
import { MONEY } from "../resources.js";

const VIEWS = [["shop", "Shop"], ["orders", "Orders"], ["mine", "My shop"], ["design", "Design"]];
const SHELF = "/api/economy/merch/";

function Shop() {
  const { user } = useAuth(), { search } = useLocation();
  const [link] = useState(() => { const p = new URLSearchParams(search), n = (k) => (/^\d+$/.test(p.get(k) || "") ? p.get(k) : ""); return { i: n("i"), order: n("order"), by: /^[\w.-]{1,150}$/.test(p.get("by") || "") ? p.get("by") : "", how: p.get("checkout") }; });
  const [view, setView] = useState(link.order ? "orders" : "shop"), [by, setBy] = useState(link.by), [open, setOpen] = useState(null), [shelf, setShelf] = useState(null);
  const [money, setMoney] = useState(null), [edit, setEdit] = useState(null), [focus, setFocus] = useState(link.order), [note, setNote] = useState(""), [waiting, setWaiting] = useState(0), [tick, setTick] = useState(0);
  const wallet = () => api("/api/economy/wallet/").then((w) => setMoney(w?.wallet?.money_cents ?? null)).catch(() => {});
  const see = (id) => api(`${SHELF}?id=${id}`).then((d) => { setShelf(d); if (d.items[0]) { setView("shop"); setOpen(d.items[0]); } else setNote("That isn't on sale any more."); }).catch((e) => setNote(e.message));
  useEffect(() => {
    wallet();
    api(`${SHELF}orders/`).then((d) => setWaiting(d.waiting)).catch(() => {});
    if (link.i) see(link.i);
    if (link.how === "success") setNote("Payment received. Your balance updates in a few seconds.");
    else if (link.how === "cancel") setNote("Nothing was charged.");
    if (link.how) window.history.replaceState(window.history.state, "", window.location.pathname);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => onHandoff("merchz", (p) => { if (p?.order) { setFocus(String(p.order)); setView("orders"); setTick((n) => n + 1); } else if (p?.item) see(p.item); else if (p?.view) setView(p.view); }), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => onSpot("merchz-", (what) => { const v = { "merchz-sell": "sell", "merchz-designer": "design", "merchz-shops": "design", "merchz-list": "design" }[what]; if (v) setView(v); }), []);
  const go = (v) => { setNote(""); setEdit(null); setOpen(null); setView(v); };
  const sell = view === "sell";
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="flex items-center gap-3">
        <IconImg icon="merchz.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon sm:h-24 sm:w-24" />
        <div><h2 className="sr-only">MerchZ</h2><p className="text-sm text-white/70">Buy what members make, or sell your own.</p>{money != null && <p className="text-sm text-white/60">Your balance: {usd(money)} {MONEY}</p>}</div>
      </header>
      <div className="flex gap-1 overflow-x-auto border-b border-white/15" role="tablist" aria-label="MerchZ">
        {VIEWS.map(([k, l]) => { const on = view === k || (sell && k === "mine"); return <button key={k} type="button" role="tab" aria-selected={on} data-tour={`merchz-tab-${k}`} onClick={() => go(k)}
          className={`min-h-[44px] shrink-0 border-b-2 px-3 text-sm ${on ? "border-mcz-gold font-semibold text-white" : "border-transparent text-white/65 hover:text-white"}`}>{l}{k === "orders" && waiting > 0 && <span className="ml-1.5 rounded-full bg-mcz-gold px-1.5 text-xs font-bold text-black" aria-label={`${waiting} to send`}>{waiting}</span>}</button>; })}
      </div>
      {note && <p role="status" className="text-sm text-emerald-300">{note}</p>}
      {view === "shop" && open && (shelf ? <Item it={open} shelf={shelf} money={money} onBack={() => setOpen(null)} onShop={(n) => { setBy(n); setOpen(null); }} onOrders={() => go("orders")} onEdit={(it) => { setOpen(null); setEdit(it); setView("sell"); }}
        onBought={(r) => { setMoney(r.wallet?.money_cents ?? money); setFocus(String(r.order.id)); go("orders"); setNote(r.order.delivery === "file" ? "It's yours. Your files are here." : "Ordered. Your money is held until it arrives."); window.dispatchEvent(new Event("mcz-stats-refresh")); setTick((n) => n + 1); }} />
        : <Loader2 className="animate-spin" />)}
      {/* The shelf stays mounted under an open thing: it holds the search and the place somebody had got to. */}
      <div hidden={view !== "shop" || !!open}><Browse key={tick} path={SHELF} by={by} onBy={setBy} onOpen={(it) => { setNote(""); setOpen(it); }} onShelf={setShelf}
        empty={<div className="space-y-3 text-sm text-white/80"><p>Nothing is on sale yet, so the first shop gets seen.</p><button type="button" className="neon-btn-primary !w-auto px-5" onClick={() => go("sell")}>Sell something · free</button></div>} /></div>
      {view === "orders" && <Orders key={tick} focus={focus} onWaiting={setWaiting} onBrowse={() => go("shop")} />}
      {view === "mine" && <MyShop me={user?.username} onSell={() => go("sell")} onEdit={(it) => { setNote(""); setEdit(it); setView("sell"); }} onOpen={(it) => see(it.id)} />}
      {sell && <SellForm key={edit?.id || "new"} it={edit} rule={shelf?.rule} onCancel={() => go("mine")} onDone={(it) => { go("mine"); setNote(`“${it.title}” is on sale.`); setTick((n) => n + 1); }} />}
      {view === "design" && <div className="space-y-5"><MerchDesigner onListed={() => setTick((n) => n + 1)} /><ShopList refresh={tick} /></div>}
    </div>
  );
}

export default function MerchZ() {
  // Sold for cash with a platform fee, so it waits wherever a store doesn't allow that yet (platform.js).
  if (HIDE_PURCHASES()) return <div className="re-card text-sm text-white/70">MerchZ isn't available in this version of the app.</div>;
  return <Shop />;
}
