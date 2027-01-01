// My shop: what I have up, what each still needs, and the form. A listing is kept as a draft until it has what a buyer gets, so a
// dropped connection halfway through a big file loses nothing.
import { useEffect, useRef, useState } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { api } from "../../api.js";
import { centsFrom, usd } from "../../beatStore.js";
import { goToSpot } from "../../goto.js";
import { BLANK, CATS, formBody, formFrom, formProblem, getsLine, keeps, sizeText } from "../../merchShop.js";
import { MONEY } from "../../resources.js";
import { ShareLink } from "../lessonz/bits.jsx";
import { Picture } from "./Shop.jsx";

const HOW = [["file", "They download it", "Sample packs, art, presets, PDFs. It opens the moment they pay, and you're paid then."],
  ["ship", "I post it to them", "Clothes, prints, records. The money is held until it arrives, then it's yours."]];

export function SellForm({ it, rule, onDone, onCancel }) {
  const [id, setId] = useState(it?.id || null), [have, setHave] = useState({ photos: it?.photos || [], files: it?.files || [] });
  const [f, setF] = useState(it ? formFrom(it) : BLANK), [photos, setPhotos] = useState([]), [files, setFiles] = useState([]);
  const [fees, setFees] = useState(null), [busy, setBusy] = useState(""), [err, setErr] = useState("");
  useEffect(() => { api("/api/economy/tiers/", { auth: false }).then((d) => setFees((d.tiers || []).map((t) => t.platform_fee_pct).filter((x) => x != null))).catch(() => {}); }, []);
  const set = (k) => (e) => setF((was) => ({ ...was, [k]: e.target.value }));
  const mine = keeps(centsFrom(f.price), f.delivery === "ship" ? centsFrom(f.shipping) : 0, fees), ship = f.delivery === "ship";
  const pick = (setter) => (e) => { const got = [...e.target.files]; e.target.value = ""; setter((was) => [...was, ...got]); };
  const nofile = f.delivery === "file" && !files.length && !have.files.length, bad = formProblem(f) || (nofile ? "Add the file buyers get." : "");

  const drop = async (fileId) => {
    setErr("");
    try { const r = await api(`/api/economy/merch/files/${fileId}/`, { method: "DELETE" }); setHave({ photos: r.item.photos, files: r.item.files }); } catch (e) { setErr(e.message); }
  };
  const send = async (pk, list, setter, photo) => {
    for (const file of list) {
      const body = new FormData();
      body.append("file", file);
      if (photo) body.append("photo", "1");
      const say = (pct) => setBusy(`Sending ${file.name.slice(0, 30)}… ${Math.round(pct || 0)}%`);
      say(0);
      const r = await api(`/api/economy/merch/${pk}/files/`, { method: "POST", body, onProgress: (p) => say(p.pct) });
      setHave({ photos: r.item.photos, files: r.item.files });
      setter((was) => was.filter((x) => x !== file));                 // landed: a second try never sends it again
    }
  };
  const save = async (e) => {
    e.preventDefault(); setErr(""); setBusy("Saving…");
    try {
      const made = await api(`/api/economy/merch/${id ? `${id}/` : ""}`, { method: id ? "PATCH" : "POST", body: formBody(f) });
      setId(made.item.id);
      await send(made.item.id, photos, setPhotos, true);
      await send(made.item.id, files, setFiles, false);
      onDone((await api(`/api/economy/merch/${made.item.id}/`, { method: "PATCH", body: { active: true } })).item);
    } catch (x) { setErr(x.message); setBusy(""); }
  };
  return (
    <form onSubmit={save} className="space-y-5" data-tour="merchz-sell">
      <div className="flex items-center justify-between gap-3"><h3 className="text-lg font-semibold">{it ? "Edit your listing" : "Sell something"}</h3><button type="button" className="re-link py-2 text-sm" onClick={onCancel}>Cancel</button></div>
      <fieldset className="space-y-2"><legend className="text-sm font-semibold">How do buyers get it?</legend>
        <div className="grid gap-2 sm:grid-cols-2">{HOW.map(([k, l, why]) => (
          <button key={k} type="button" aria-pressed={f.delivery === k} onClick={() => setF({ ...f, delivery: k, category: !it && k === "file" && f.category === "apparel" ? "digital" : !it && k === "ship" && f.category === "digital" ? "apparel" : f.category })} className={`rounded-xl border p-3 text-left ${f.delivery === k ? "border-mcz-gold bg-mcz-gold/10" : "border-white/20 hover:border-white/50"}`}>
            <span className="block font-semibold text-white">{l}</span><span className="block text-xs text-white/65">{why}</span></button>))}</div></fieldset>
      {f.delivery && <>
        <label className="block space-y-1 text-sm"><span className="font-semibold">What is it called?</span><input className="neon-input" maxLength={120} value={f.title} onChange={set("title")} /></label>
        <label className="block space-y-1 text-sm"><span className="font-semibold">Tell them about it</span><textarea className="neon-input" rows={4} maxLength={500} value={f.description} onChange={set("description")} /><span className="block text-right text-xs text-white/55">{f.description.length}/500</span></label>
        <div className="space-y-2 text-sm"><p className="font-semibold">Pictures</p>
          <div className="flex flex-wrap gap-2">
            {have.photos.map((p) => <span key={p.url} className="relative"><img src={p.url} alt="" className="h-20 w-20 rounded-lg object-cover" />{p.id && <button type="button" aria-label="Take this picture off" className="absolute -right-1 -top-1 rounded-full bg-black p-1" onClick={() => drop(p.id)}><X size={14} /></button>}</span>)}
            {photos.map((p, i) => <span key={i} className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg bg-white/10 p-1 text-center text-[10px] text-white/70"><span className="w-full truncate">{p.name}</span><button type="button" className="re-link" onClick={() => setPhotos(photos.filter((x) => x !== p))}>Remove</button></span>)}
            <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-white/35 text-xs text-white/75 focus-within:border-white"><Plus size={18} />Add<input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={pick(setPhotos)} /></label>
          </div></div>
        {!ship && <div className="space-y-2 text-sm"><p className="font-semibold">The files they get</p>
          <ul className="space-y-1">{have.files.map((x) => <li key={x.id} className="flex items-center gap-2 text-white/80"><span className="min-w-0 break-all">{x.name} · {sizeText(x.size_bytes)}</span><button type="button" className="re-link shrink-0 py-1" onClick={() => drop(x.id)}>Remove</button></li>)}
            {files.map((x, i) => <li key={i} className="flex items-center gap-2 text-white/80"><span className="min-w-0 break-all">{x.name} · {sizeText(x.size)}</span><button type="button" className="re-link shrink-0 py-1" onClick={() => setFiles(files.filter((y) => y !== x))}>Remove</button></li>)}</ul>
          <label className="re-btn !w-auto cursor-pointer px-4">Add files<input type="file" multiple className="sr-only" onChange={pick(setFiles)} /></label>
          <p className="text-xs text-white/60">Only people who bought it can open these. They count toward your storage.</p></div>}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1 text-sm"><span className="font-semibold">Price, in dollars</span><input className="neon-input" inputMode="decimal" value={f.price} onChange={set("price")} /></label>
          <label className="block space-y-1 text-sm"><span className="font-semibold">Where it goes in the shop</span><select className="neon-input" data-nomemo="true" value={f.category} onChange={set("category")}>{CATS.filter(([k]) => k && (k !== "beats" || f.category === "beats")).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          {ship && <>
            <label className="block space-y-1 text-sm"><span className="font-semibold">Shipping, in dollars</span><input className="neon-input" inputMode="decimal" placeholder="0 is free shipping" value={f.shipping} onChange={set("shipping")} /></label>
            <label className="block space-y-1 text-sm"><span className="font-semibold">Where you send to</span><input className="neon-input" maxLength={80} placeholder="US only, or anywhere" value={f.ships_to} onChange={set("ships_to")} /></label>
            <label className="block space-y-1 text-sm"><span className="font-semibold">Sizes or colours</span><input className="neon-input" placeholder="S, M, L" value={f.options} onChange={set("options")} /></label>
            <label className="block space-y-1 text-sm"><span className="font-semibold">How many you have</span><input className="neon-input" inputMode="numeric" placeholder="Empty is no limit" value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value.replace(/\D/g, "") })} /></label></>}
        </div>
        {mine && <p className="text-sm text-white/75">Listing is free. Each sale pays you <span className="text-emerald-300">+{mine[0] === mine[1] ? usd(mine[0]) : `${usd(mine[0])} to ${usd(mine[1])}`} {MONEY}</span>, depending on the buyer's plan{ship ? ", shipping included" : ""}.</p>}
        {ship && rule && <p className="text-xs text-white/60">{rule}</p>}
        <p className="text-xs text-white/60">Legal things that are yours to sell. Selling a beat with a license? <button type="button" className="re-link" onClick={() => goToSpot("beatz", "beatz-mine")}>That's BeatZ</button>.</p>
        <button className="neon-btn-primary" disabled={!!busy || !!bad}>{busy ? <><Loader2 className="mr-1 inline animate-spin" size={16} />{busy}</> : "Put it on sale"}</button>
        {bad && !busy && <p className="text-sm text-white/70">{bad}</p>}
        {err && <p role="alert" className="text-sm text-mcz-ember">{err} {id && !it ? "What you've done so far is kept in My shop." : ""}</p>}
      </>}
    </form>
  );
}

export default function MyShop({ me, onEdit, onSell, onOpen }) {
  const [items, setItems] = useState(null), [err, setErr] = useState(""), busy = useRef(false);
  const load = () => api("/api/economy/merch/?mine=1").then((d) => { setItems(d.items); setErr(""); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const change = async (path, opts) => {
    if (busy.current) return;
    busy.current = true; setErr("");
    try { await api(path, opts); await load(); } catch (e) { setErr(e.message); } finally { busy.current = false; }
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3"><button type="button" className="neon-btn-primary !w-auto px-5" onClick={onSell}>Sell something · free</button>{items?.some((i) => i.active) && <ShareLink path={`/merch?by=${me}`} title={`@${me}'s shop`} />}</div>
      {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
      {!items && !err && <p className="text-sm text-white/60"><Loader2 className="mr-2 inline animate-spin" size={16} />Loading…</p>}
      {items?.length === 0 && <p className="text-sm text-white/75">Your shop is empty. Anything you made can go in it: a sample pack, a print, a hoodie.</p>}
      <ul className="divide-y divide-white/15">{items?.map((it) => (
        <li key={it.id} className="flex gap-3 py-4">
          <div className="w-20 shrink-0"><Picture it={it} /></div>
          <div className="min-w-0 flex-1 space-y-1 text-sm">
            <p className="break-words font-semibold text-white">{it.title}</p>
            <p className="text-white/70">{usd(it.price_cents)}{getsLine(it) && ` · ${getsLine(it)}`} · {it.sold} sold</p>
            <p className={it.active && !it.needs ? "text-emerald-300" : "text-mcz-gold"}>{it.needs || (it.active ? "On sale" : "Not on sale")}</p>
            {!it.taken_down && <div className="flex flex-wrap gap-x-4">
              {it.active && !it.needs && <button type="button" className="re-link py-2" onClick={() => onOpen(it)}>Open</button>}
              <button type="button" className="re-link py-2" onClick={() => onEdit(it)}>{it.needs ? "Finish it" : "Edit"}</button>
              {!it.needs && <button type="button" className="re-link py-2" onClick={() => change(`/api/economy/merch/${it.id}/`, { method: "PATCH", body: { active: !it.active } })}>{it.active ? "Take off sale" : "Put back on sale"}</button>}
              {it.sold === 0 && <button type="button" className="re-link py-2" onClick={() => window.confirm(`Delete “${it.title}” and its files? This can't be undone.`) && change(`/api/economy/merch/${it.id}/`, { method: "DELETE" })}>Delete</button>}</div>}
          </div>
        </li>))}</ul>
    </div>
  );
}
