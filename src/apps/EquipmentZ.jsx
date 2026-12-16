// EquipmentZ 🎸 — what you own, with where you bought it: instruments, gear, stands and storage, software, clothes. A ProfileZ
// child. It REPLACED the name InVenTorieZ (Corey: "EQ" read as two things) and is the same single list underneath, so photos,
// worth, ratings and the AI's read are one tap away and nothing can disagree. What this screen adds is a purchase link on a piece, and bringing in a wish you
// got on WishlistZ or a reward you claimed on ReWardZ. Everything that decides — what counts as gear, who may bring what in,
// the 100-piece ceiling, every refusal — is `/api/economy/equipmentz/` (equipmentz.py).
//  * Free, said on the controls: nothing is spent or earned.
//  * A link shows wherever the piece does (the members your inventory setting lets in, and your public page), and that is
//    stated BEFORE a link is saved, not after.
//  * A wish's price comes over as the piece's worth only when ticked, because worth has its own visibility setting.
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import { asDict, asList } from "../shape.js";
import { IconImg } from "../IconImg.jsx";
import { goToSpot } from "../goto.js";
import { dollars, importBody, safeHref } from "../wishes.js";

function Piece({ it, onSaved, setErr, note }) {
  const [v, setV] = useState(it.link || "");
  const [busy, setBusy] = useState(false);
  const href = safeHref(it.link);
  async function save() {
    setBusy(true); setErr("");
    try { await api("/api/economy/equipmentz/link/", { method: "PATCH", body: { name: it.name, link: v } }); await onSaved(); }
    catch (e) { setErr(e.message || "That didn't go through."); } finally { setBusy(false); }
  }
  return (
    <li className="re-card space-y-2">
      <div className="flex items-start gap-3">
        {it.photo ? <img src={it.photo} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
          : <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-white/5 text-2xl" aria-hidden>🎸</span>}
        <div className="min-w-0 flex-1">
          <p className="break-words font-bold">{it.name}</p>
          <p className="text-[11px] text-white/50">{it.kind} · {it.where}{it.price_cents ? ` · worth ${dollars(it.price_cents)}` : ""}</p>
          {href && <a href={href} target="_blank" rel="nofollow noopener noreferrer" className="text-[11px] text-mcz-cyan">Where you bought it ↗</a>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input className="neon-input min-w-0 flex-1" placeholder="Where you bought it (link)" value={v} maxLength={500} aria-label={`Purchase link for ${it.name}`} onChange={(e) => setV(e.target.value)} />
        <button type="button" className="re-btn !w-auto px-3 py-1 text-[11px]" disabled={busy || v === (it.link || "")} onClick={save}>Save link · free</button>
      </div>
      <p className="text-[10px] text-white/40">{note}</p>
    </li>
  );
}

function Bring({ x, d, onDone, setErr }) {
  const [kind, setKind] = useState(x.kind);
  const [where, setWhere] = useState("home");
  const [price, setPrice] = useState(false);
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true); setErr("");
    try { await api("/api/economy/equipmentz/import/", { method: "POST", body: importBody({ wish: x.wish, kind, where, with_price: price }) }); await onDone(); }
    catch (e) { setErr(e.message || "That didn't go through."); } finally { setBusy(false); }
  }
  return (
    <li className="re-card space-y-2 text-[12px]">
      <p><b>{x.name}</b> <span className="text-white/50">— {x.source_label}</span></p>
      <div className="flex flex-wrap items-center gap-2">
        <select className="neon-input !w-auto" value={kind} aria-label="Kind" onChange={(e) => setKind(e.target.value)}>{asList(d.kinds).map((k) => <option key={k} value={k}>{k}</option>)}</select>
        <select className="neon-input !w-auto" value={where} aria-label="Where it lives" onChange={(e) => setWhere(e.target.value)}>{asList(d.where).map((k) => <option key={k} value={k}>{k}</option>)}</select>
        {x.price_cents != null && (
          <label className="flex items-center gap-1.5 text-white/70"><input type="checkbox" checked={price} onChange={(e) => setPrice(e.target.checked)} /> Its price ({dollars(x.price_cents)}) as its worth</label>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/55">
        <button type="button" className="neon-btn-primary !w-auto px-3 py-1 text-xs" disabled={busy} onClick={go}>Add to my gear · free</button>
        <span>{x.link ? "Its buy link comes with it. " : ""}It stays on the {x.source === "rewardz" ? "reward and wish" : "wish"} as the record.</span>
        <button type="button" className="re-link" onClick={() => goToSpot(x.open_in.tab, x.open_in.target)}>Open it</button>
      </div>
    </li>
  );
}

export default function EquipmentZ() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const load = () => api("/api/economy/equipmentz/").then((r) => { setD(asDict(r)); setErr(""); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const items = asList(d?.items);
  const importable = asList(d?.importable);
  return (
    <div className="space-y-5" data-tour="equipmentz">
      <header className="flex items-center gap-4">
        <IconImg icon="equipmentz.png" alt="" className="h-16 w-16 rounded-2xl object-cover shadow-neon" />
        <div className="min-w-0">
          <h2 className="font-display text-3xl font-extrabold text-mcz-cyan">EquipmentZ</h2>
          <p className="text-sm text-white/60">What you own — gear, stands, storage, clothes — and where you got it.</p>
        </div>
      </header>

      {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
      {!d && !err && <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p>}

      {d && (
        <>
          <p className="text-[12px] text-white/55">{d.note} <button type="button" className="re-link" onClick={() => goToSpot(d.inventory_tab.tab, d.inventory_tab.target)}>Photos, worth, ratings and the AI's read are with your pieces in your profile</button></p>

          <section data-tour="equipmentz-import" className="space-y-2">
            <p className="text-sm font-bold">🎁 Bring in what you got</p>
            {importable.length === 0 ? (
              <p className="text-[12px] text-white/55">
                Nothing waiting. A wish you mark as got on <button type="button" className="re-link" onClick={() => goToSpot(d.wishlist_tab.tab, d.wishlist_tab.target)}>WishlistZ</button>,
                or a reward you claim on <button type="button" className="re-link" onClick={() => goToSpot(d.rewards_tab.tab, d.rewards_tab.target)}>ReWardZ</button>, shows up here.
              </p>
            ) : (
              <>
                <p className="text-[11px] text-white/55">{d.import_note}</p>
                <ul className="space-y-2">{importable.map((x) => <Bring key={x.wish} x={x} d={d} onDone={load} setErr={setErr} />)}</ul>
              </>
            )}
          </section>

          <section data-tour="equipmentz-list" className="space-y-2">
            <p className="text-sm font-bold">🎸 What you own ({items.length}) <span className="text-[11px] font-normal text-white/45">{d.count} of {d.limit} pieces in your inventory · {d.cost}</span></p>
            {items.length === 0 && <p className="text-[12px] text-white/55">Nothing listed yet. Bring in a wish above, or add pieces in your profile fields.</p>}
            <ul className="space-y-2">{items.map((it) => <Piece key={it.name} it={it} onSaved={load} setErr={setErr} note={d.link_note} />)}</ul>
          </section>
        </>
      )}
    </div>
  );
}
