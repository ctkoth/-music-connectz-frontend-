// The shelf and its filters. Every answer is the server's; this waits for a pause in typing before it asks, and a slow old answer
// never lands on top of a newer one.
import { useEffect, useRef, useState } from "react";
import { Loader2, SlidersHorizontal } from "lucide-react";
import { api } from "../../api.js";
import { browseQuery, filtersOn } from "../../beatStore.js";
import BeatCard from "./BeatCard.jsx";

const BLANK = { q: "", genre: "", key: "", license: "", sort: "", bpm_min: "", bpm_max: "", max: "", tag: "", by: "", saved: false };

export default function Browse({ meta, onMeta, onLicensed, onSell, one = null, by = "" }) {
  const [f, setF] = useState({ ...BLANK, by }), [more, setMore] = useState(false);
  const [beats, setBeats] = useState(null), [next, setNext] = useState(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const [first, setFirst] = useState(null);
  const ticket = useRef(0);
  const ask = async (offset = 0) => {
    const mine = ++ticket.current;
    setErr(""); if (offset) setBusy(true);
    try {
      const d = await api(`/api/economy/beatz/${browseQuery(f, offset)}`);
      if (mine !== ticket.current) return;
      setBeats((cur) => (offset ? [...cur, ...d.beats.filter((b) => !cur.some((x) => x.id === b.id))] : d.beats));
      setNext(d.next_offset); onMeta(d);
    } catch (e) { if (mine === ticket.current) { setErr(e.message); setBeats((c) => c || []); } } finally { if (mine === ticket.current) setBusy(false); }
  };
  useEffect(() => { const t = setTimeout(() => ask(0), beats === null ? 0 : 300); return () => clearTimeout(t); }, [JSON.stringify(f)]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (one) api(`/api/economy/beatz/${one}/`).then(setFirst).catch(() => setErr("That beat isn't on sale any more.")); }, [one]);
  const set = (k, v) => setF((c) => ({ ...c, [k]: v }));
  const swap = (b) => { setBeats((cur) => (cur || []).map((x) => (x.id === b.id ? { ...x, ...b } : x))); setFirst((x) => (x && x.id === b.id ? { ...x, ...b } : x)); };
  const chip = (on) => `min-h-[40px] shrink-0 rounded-full border px-4 text-sm transition ${on ? "border-mcz-cyan bg-mcz-cyan/15 text-white" : "border-white/20 text-white/75 hover:border-white/50"}`;
  const card = (b, open) => <BeatCard key={b.id} beat={b} startOpen={open} onChange={swap} onTag={(t) => set("tag", t)} onProducer={(p) => setF({ ...BLANK, by: p })} onLicensed={onLicensed} />;
  const rest = (beats || []).filter((b) => b.id !== first?.id);
  return (
    <div className="space-y-4">
      {first && <section className="space-y-2" aria-label="The beat you opened">{card(first, true)}<h3 className="pt-3 font-display text-base font-bold">More beats</h3></section>}
      <div className="flex gap-2">
        <input type="search" className="neon-input flex-1" maxLength={60} placeholder="Title, tag or producer" aria-label="Search beats" value={f.q} onChange={(e) => set("q", e.target.value)} />
        <button type="button" aria-expanded={more} aria-label="Filters" className={`re-btn !w-auto px-3 ${filtersOn(f) ? "re-btn-cyan" : ""}`} onClick={() => setMore(!more)}><SlidersHorizontal size={16} /></button>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Genre">
        <button type="button" aria-pressed={!f.genre && !f.saved} className={chip(!f.genre && !f.saved)} onClick={() => setF((c) => ({ ...c, genre: "", saved: false }))}>All</button>
        <button type="button" aria-pressed={f.saved} className={chip(f.saved)} onClick={() => set("saved", !f.saved)}>Saved</button>
        {(meta?.genres || []).map((g) => <button key={g.name} type="button" aria-pressed={f.genre === g.name} className={chip(f.genre === g.name)} onClick={() => set("genre", f.genre === g.name ? "" : g.name)}>{g.name} <span className="text-white/50">{g.n}</span></button>)}
      </div>
      {more && meta && (
        <div className="flex flex-wrap items-end gap-3 text-xs text-white/70">
          <label className="flex flex-col">BPM from<input className="neon-input mt-1 !w-20" inputMode="numeric" value={f.bpm_min} onChange={(e) => set("bpm_min", e.target.value.replace(/\D/g, ""))} /></label>
          <label className="flex flex-col">to<input className="neon-input mt-1 !w-20" inputMode="numeric" value={f.bpm_max} onChange={(e) => set("bpm_max", e.target.value.replace(/\D/g, ""))} /></label>
          <label className="flex flex-col">Key<select data-nomemo="true" className="neon-input mt-1" value={f.key} onChange={(e) => set("key", e.target.value)}><option value="">Any</option>{meta.keys.map((k) => <option key={k} value={k}>{k.replace("m", "")} {k.endsWith("m") ? "minor" : "major"}</option>)}</select></label>
          <label className="flex flex-col">License<select data-nomemo="true" className="neon-input mt-1" value={f.license} onChange={(e) => set("license", e.target.value)}><option value="">Any</option>{meta.licenses.map((l) => <option key={l.kind} value={l.kind}>{l.label}</option>)}</select></label>
          <label className="flex flex-col">Up to $<input className="neon-input mt-1 !w-24" inputMode="decimal" value={f.max} onChange={(e) => set("max", e.target.value.replace(/[^0-9.]/g, ""))} /></label>
          <label className="flex flex-col">Order<select data-nomemo="true" className="neon-input mt-1" value={f.sort} onChange={(e) => set("sort", e.target.value)}><option value="">Newest</option><option value="popular">Most licensed</option><option value="cheap">Lowest price</option></select></label>
          {f.key && <p className="w-full text-white/55">Shows its relative key too, because the two share every note.</p>}
        </div>
      )}
      {(f.tag || f.by) && <p className="flex flex-wrap gap-2">{f.by && <button type="button" className="pill" onClick={() => set("by", "")}>By @{f.by} ✕</button>}{f.tag && <button type="button" className="pill" onClick={() => set("tag", "")}>#{f.tag} ✕</button>}</p>}
      {err && <p role="alert" className="text-sm text-mcz-ember">{err} <button type="button" className="re-link" onClick={() => ask(0)}>Try again</button></p>}
      {beats === null ? <p className="text-sm text-white/60"><Loader2 size={14} className="mr-1 inline animate-spin" />Loading beats…</p>
        : rest.length === 0 && !err ? (
          <p className="text-sm text-white/70">{f.saved ? "Nothing saved yet. The bookmark on a beat keeps it here." : f.q || filtersOn(f) ? <>No beat matches that. <button type="button" className="re-link" onClick={() => setF(BLANK)}>Clear the search</button></> : <>No beats on sale yet. <button type="button" className="re-link" onClick={onSell}>Put the first one up</button></>}</p>
        ) : <div className="space-y-4">{rest.map((b) => card(b, false))}</div>}
      {next !== null && <button type="button" className="re-btn !w-auto px-5" disabled={busy} onClick={() => ask(next)}>{busy ? "Loading…" : "Show more"}</button>}
    </div>
  );
}
