// List a beat, or change one. The producer gives one file; its tempo and key are read and the tagged preview, the MP3 and the WAV are
// made on this device. It goes up as a draft and is put on sale last, so a dropped connection leaves a draft and never a half listing.
import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Play, Square, Upload } from "lucide-react";
import { api } from "../../api.js";
import { remember, recall } from "../../remember.js";
import { MONEY } from "../../resources.js";
import { captureMic } from "../../micCapture.js";
import { micWords, mediaError, openPlainMic } from "../../recorder.js";
import { chime, canMake, lacks, listingProblem, optionsBody, rowsFrom, sizeText, usd } from "../../beatStore.js";
import { forgetTag, keptTag, makeFiles, readBeat, tagFromFile, tagFromMic } from "../../beatPrep.js";

function TagPicker({ tag, setTag, busy }) {
  const [rec, setRec] = useState(null), [err, setErr] = useState(""), [wait, setWait] = useState(false);
  const live = useRef(null), ctxOut = useRef(null);
  const drop = () => { const l = live.current; live.current = null; if (l) { clearTimeout(l.timer); l.stream.getTracks().forEach((t) => t.stop()); l.ctx.close().catch(() => {}); } };
  useEffect(() => () => { drop(); ctxOut.current?.close().catch(() => {}); }, []);
  const hear = () => {
    const ctx = ctxOut.current || (ctxOut.current = new (window.AudioContext || window.webkitAudioContext)());
    ctx.resume().catch(() => {});
    const x = tag ? tag.x : chime(44100), b = ctx.createBuffer(1, x.length, tag ? tag.rate : 44100), n = ctx.createBufferSource();
    b.copyToChannel(x, 0); n.buffer = b; n.connect(ctx.destination); n.start();
  };
  const start = async () => {
    setErr("");
    let stream = null, ctx = null;
    try {
      stream = await openPlainMic();
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      await ctx.resume();
      const mic = await captureMic(ctx, stream);
      mic.begin(ctx.currentTime);
      live.current = { mic, ctx, stream, timer: setTimeout(stop, 6000) };
      setRec(true);
    } catch (e) { stream?.getTracks().forEach((t) => t.stop()); ctx?.close().catch(() => {}); setErr(micWords(mediaError(e).why)); }
  };
  const stop = async () => {
    const l = live.current;
    if (!l) return;
    const x = l.mic.stop(), rate = l.ctx.sampleRate;
    drop(); setRec(null); setWait(true);
    try { setTag(await tagFromMic(x, rate)); } catch (e) { setErr(e.message); } finally { setWait(false); }
  };
  const file = async (e) => {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    setErr(""); setWait(true);
    try { setTag(await tagFromFile(f)); } catch (x) { setErr(x.message); } finally { setWait(false); }
  };
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-white">Your tag</legend>
      <p className="text-xs text-white/65">Laid over the preview every 15 seconds, so people can hear the beat and can't use it until they license it. {tag ? `Using your own (${tag.seconds.toFixed(1)} seconds), kept on this device for next time.` : "With no tag of your own it's a soft bell. Your voice saying your name is better."}</p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="re-btn !w-auto px-3" onClick={hear}><Play size={13} className="mr-1" />Hear it</button>
        {rec ? <button type="button" className="re-btn re-btn-red !w-auto px-3" onClick={stop}><Square size={13} className="mr-1" />Stop</button>
          : <button type="button" className="re-btn !w-auto px-3" disabled={busy || wait} onClick={start}><Mic size={13} className="mr-1" />Record one</button>}
        <label className="re-btn !w-auto cursor-pointer px-3"><Upload size={13} className="mr-1" />Use a file<input type="file" accept="audio/*" className="hidden" disabled={busy || wait} onChange={file} /></label>
        {tag && <button type="button" className="re-link py-2 text-xs" onClick={() => { forgetTag(); setTag(null); }}>Back to the bell</button>}
        {rec && <span role="status" className="text-xs text-white/70">Say it now. Stops by itself after 6 seconds.</span>}
        {wait && <Loader2 size={14} className="animate-spin" />}
      </div>
      {err && <p role="alert" className="text-xs text-mcz-ember">{err}</p>}
    </fieldset>
  );
}

function LicenseRow({ l, row, set, why, limits }) {
  const id = `lic-${l.kind}`;
  return (
    <li className="space-y-2 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <label htmlFor={id} className="flex min-h-[40px] min-w-0 flex-1 items-center gap-3">
          <input id={id} type="checkbox" className="h-5 w-5 shrink-0 accent-mcz-pink" checked={row.on} disabled={!!why && !row.on} onChange={(e) => set({ ...row, on: e.target.checked })} />
          <span className="min-w-0"><span className="block text-sm font-semibold text-white">{l.label}</span><span className="block text-xs text-white/65">{l.says}</span></span>
        </label>
        {l.paid && <span className="flex items-center gap-1 text-sm">$<input className="neon-input !w-24" inputMode="decimal" aria-label={`${l.label} price`} placeholder="Price" disabled={!row.on} value={row.price} onChange={(e) => set({ ...row, price: e.target.value.replace(/[^0-9.]/g, "") })} /></span>}
      </div>
      {why && <p className={`pl-8 text-xs ${row.on ? "text-mcz-ember" : "text-white/55"}`}>{why}</p>}
      {row.on && (
        <details className="pl-8 text-xs">
          <summary className="cursor-pointer py-1 text-white/75">Limits{l.paid ? " and offers" : ""}</summary>
          <div className="mt-2 flex flex-wrap gap-3">
            {!l.fixed && limits.map((x) => (
              <label key={x.key} className="flex flex-col text-white/70">{x.label}<input className="neon-input mt-0.5 !w-28" inputMode="numeric" placeholder="No limit" value={row.terms[x.key] ?? ""} onChange={(e) => set({ ...row, terms: { ...row.terms, [x.key]: e.target.value.replace(/\D/g, "") } })} /></label>
            ))}
            {l.kind !== "free" && <label className="flex flex-col text-white/70">Your share of the songwriting, %<input className="neon-input mt-0.5 !w-28" inputMode="numeric" value={row.terms.share ?? ""} onChange={(e) => set({ ...row, terms: { ...row.terms, share: e.target.value.replace(/\D/g, "") } })} /></label>}
          </div>
          {!l.fixed && <label className="mt-2 flex min-h-[36px] items-center gap-2 text-white/80"><input type="checkbox" className="h-4 w-4 accent-mcz-pink" checked={!!row.terms.shows} onChange={(e) => set({ ...row, terms: { ...row.terms, shows: e.target.checked } })} />They may perform it at paid shows</label>}
          {l.paid && <label className="flex min-h-[36px] items-center gap-2 text-white/80"><input type="checkbox" className="h-4 w-4 accent-mcz-pink" checked={row.offers} onChange={(e) => set({ ...row, offers: e.target.checked })} />Artists may offer me a lower price</label>}
          {!l.fixed && <p className="text-white/55">Leave one blank for no limit.</p>}
        </details>
      )}
    </li>
  );
}

const PRICES = "mcz_beatz_prices";       // what the last listing sold and for how much, on this device
const lastPrices = () => { try { return JSON.parse(localStorage.getItem(PRICES)) || {}; } catch { return {}; } };

export default function SellBeat({ meta, beat = null, onDone, onCancel }) {
  const lics = meta.licenses;
  const [f, setF] = useState(() => ({ title: beat?.title || "", genre: beat?.genre || recall("beatz.genre") || "", bpm: beat?.tempo_bpm ? String(beat.tempo_bpm) : "", key: beat?.key || "", tags: (beat?.tags || []).join(", "), description: beat?.description || "" }));
  const [rows, setRows] = useState(() => {
    const r = rowsFrom(beat, lics);
    if (!beat) for (const [k, price] of Object.entries(lastPrices())) if (r[k]) r[k] = { ...r[k], on: true, price: String(price) };
    return r;
  });
  const [src, setSrc] = useState(null), [stems, setStems] = useState(null), [tag, setTag] = useState(null);
  const [busy, setBusy] = useState(""), [pct, setPct] = useState(0), [err, setErr] = useState(""), [draft, setDraft] = useState(beat?.id || null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  useEffect(() => { let on = true; keptTag().then((t) => { if (on && t) setTag(t); }); return () => { on = false; }; }, []);

  const there = (beat?.files || []).map((x) => x.kind);
  const have = [...new Set([...there, ...(src ? canMake(src.lossless) : []), ...(stems ? ["stems"] : [])])];
  const wants = lics.filter((l) => rows[l.kind]?.on);
  const wav = wants.some((l) => ["wav", "stems", "unlimited", "exclusive"].includes(l.kind));
  const why = listingProblem(f, rows, lics, have);

  const pick = async (e) => {
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file) return;
    setErr(""); setBusy("Listening for the tempo and key"); setPct(0);
    try {
      const b = await readBeat(file);
      setSrc(b);
      setF((c) => ({ ...c, title: c.title || file.name.replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " ").trim().slice(0, 80), bpm: b.bpm || c.bpm, key: b.key || c.key }));
    } catch (x) { setErr(x.message); } finally { setBusy(""); }
  };
  const pickStems = (e) => {
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file) return;
    if (!/\.zip$/i.test(file.name)) { setErr("Stems go up as one .zip file."); return; }
    setErr(""); setStems(file);
  };
  const say = (words, p) => { setBusy(words); setPct(Math.round((p || 0) * 100)); };

  const submit = async (ev) => {
    ev.preventDefault();
    if (why) { setErr(why); return; }
    setErr("");
    try {
      const body = { title: f.title, genre: f.genre, tempo_bpm: Number(f.bpm), key: f.key, tags: f.tags, description: f.description, options: optionsBody(rows, lics) };
      let made = {};
      if (src) made = await makeFiles(src, tag, { wav }, say);
      say("Saving the details", 0);
      let id = draft;
      if (id) await api(`/api/economy/beatz/${id}/`, { method: "PATCH", body });
      else { id = (await api("/api/economy/beatz/", { method: "POST", body })).id; setDraft(id); }
      const up = [["preview", made.preview, "Sending the preview"], ["mp3", made.mp3, "Sending the MP3"], ["wav", made.wav, "Sending the WAV"], ["stems", stems, "Sending the stems"]].filter((x) => x[1]);
      for (const [kind, blob, words] of up) {
        const form = new FormData();
        form.append("kind", kind); form.append("file", blob, `beat.${kind === "stems" ? "zip" : kind === "wav" ? "wav" : "mp3"}`);
        say(words, 0);
        await api(`/api/economy/beatz/${id}/files/`, { method: "POST", body: form, onProgress: (p) => say(words, (p.pct || 0) / 100) });
      }
      say("Putting it on sale", 1);
      const done = await api(`/api/economy/beatz/${id}/`, { method: "PATCH", body: { listed: true } });
      remember("beatz.genre", f.genre);
      try { localStorage.setItem(PRICES, JSON.stringify(Object.fromEntries(wants.filter((l) => l.paid).map((l) => [l.kind, rows[l.kind].price])))); } catch { /* storage blocked */ }
      onDone(done);
    } catch (x) { setErr(x.message || "That didn't go through."); } finally { setBusy(""); }
  };

  return (
    <form onSubmit={submit} className="space-y-6" data-tour="beatz-sell">
      <section className="space-y-3">
        <h3 className="font-display text-lg font-bold">{beat ? `Change “${beat.title}”` : "Sell a beat"}</h3>
        <label className={`flex min-h-[72px] cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-white/25 px-4 hover:border-mcz-cyan ${busy ? "pointer-events-none opacity-60" : ""}`}>
          <Upload size={22} className="shrink-0 text-mcz-cyan" />
          <span className="min-w-0 text-sm"><span className="block truncate font-semibold text-white">{src ? src.file.name : there.length ? "Give a new file" : "Pick the beat"}</span>
            <span className="block text-xs text-white/65">{src ? `${Math.floor(src.seconds / 60)}:${String(Math.floor(src.seconds % 60)).padStart(2, "0")} · ${sizeText(src.file.size)}${src.lossless ? "" : " · an MP3 lease or free only, because this file has already lost quality"}` : there.length ? "Only if the sound changed. A file somebody licensed can't be swapped." : "A WAV or FLAC with no tag on it. We make the tagged preview and the MP3 from it."}</span></span>
          <input type="file" accept="audio/*,.wav,.flac,.aif,.aiff" className="hidden" onChange={pick} />
        </label>
        <label className="block text-xs text-white/70">Title<input className="neon-input mt-1" maxLength={200} value={f.title} onChange={set("title")} /></label>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block text-xs text-white/70">Genre<input className="neon-input mt-1" maxLength={50} list="beatz-genres" value={f.genre} onChange={set("genre")} /></label>
          <label className="block text-xs text-white/70">BPM{src?.bpm ? " (we heard this)" : ""}<input className="neon-input mt-1" inputMode="numeric" value={f.bpm} onChange={(e) => setF({ ...f, bpm: e.target.value.replace(/\D/g, "").slice(0, 3) })} /></label>
          <label className="block text-xs text-white/70">Key{src?.key ? " (we heard this)" : ""}
            <select data-nomemo="true" className="neon-input mt-1" value={f.key} onChange={set("key")}><option value="">Not sure</option>{meta.keys.map((k) => <option key={k} value={k}>{k.replace("m", "")} {k.endsWith("m") ? "minor" : "major"}</option>)}</select></label>
        </div>
        <datalist id="beatz-genres">{(meta.genres || []).map((g) => <option key={g.name} value={g.name} />)}</datalist>
        <label className="block text-xs text-white/70">Tags, up to {meta.tags_max}, with commas between<input className="neon-input mt-1" maxLength={160} placeholder="dark, piano, 90s" value={f.tags} onChange={set("tags")} /></label>
        <label className="block text-xs text-white/70">About it (optional)<textarea className="neon-input mt-1" rows={2} maxLength={2000} value={f.description} onChange={set("description")} /></label>
      </section>

      <TagPicker tag={tag} setTag={setTag} busy={!!busy} />

      <section>
        <h3 className="text-sm font-semibold text-white">What you're selling</h3>
        <ul className="divide-y divide-white/10">{lics.map((l) => <LicenseRow key={l.kind} l={l} row={rows[l.kind]} set={(r) => setRows({ ...rows, [l.kind]: r })} why={have.length || rows[l.kind].on ? lacks(l, have) : ""} limits={meta.limits} />)}</ul>
        <label className="mt-1 inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-xs text-white/75"><span className="re-btn !w-auto px-3"><Upload size={13} className="mr-1" />{stems ? "Another zip" : there.includes("stems") ? "New stems" : "Add stems (.zip)"}</span>{stems ? `${stems.name} · ${sizeText(stems.size)}` : there.includes("stems") ? "Stems are attached" : "Only for the stems lease"}<input type="file" accept=".zip,application/zip" className="hidden" onChange={pickStems} /></label>
        <p className="mt-2 text-xs text-white/60">{meta.rules_note}</p>
      </section>

      <div className="space-y-2">
        <p className="text-xs text-white/65">Listing is free. When one sells you get the price in {MONEY}, less the platform fee for your plan. The files use your FileZ storage. List only what you made or have the right to sell.</p>
        {busy && <div role="status" className="space-y-1 text-sm text-white/80"><p><Loader2 size={14} className="mr-1 inline animate-spin" />{busy}{pct ? ` ${pct}%` : "…"}</p><div className="h-1.5 overflow-hidden rounded bg-white/10"><div className="h-full bg-mcz-cyan" style={{ width: `${pct}%` }} /></div></div>}
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" className="neon-btn-primary !w-auto px-6" disabled={!!busy || !!why}>{beat?.listed ? "Save the changes" : "Put it on sale · free"}</button>
          {onCancel && <button type="button" className="py-2 text-sm text-white/60 underline" onClick={onCancel}>Cancel</button>}
          {why && !busy && <span className="text-xs text-white/65">{why}</span>}
        </div>
        {err && <p role="alert" className="text-sm text-mcz-ember">{err}{draft && !beat ? " What was saved is kept as a draft in My beats." : ""}</p>}
      </div>
    </form>
  );
}
