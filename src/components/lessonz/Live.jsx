// Live lessons: find a teacher, see when they're free, book a time.
import { lazy, Suspense, useEffect, useState } from "react";
import { Loader2, MapPin, Phone, Wifi } from "lucide-react";
import { api } from "../../api.js";
import { usd } from "../../beatStore.js";
import { goToSpot } from "../../goto.js";
import { byDay, lengthText, lessonQuery, whenText } from "../../lessons.js";
import { distanceText } from "../../rangeSteps.js";
import { DistanceChips } from "../RangeControls.jsx";
import MemberName from "../../MemberName.jsx";
import { Failed, Refused, Reviews, ShareLink, Skills, Stars, chip, useList } from "./bits.jsx";
import { Back } from "./Watch.jsx";

const OfferMap = lazy(() => import("../../apps/OfferMap.jsx"));
export const WAYS = { remote: ["Online", Wifi], in_person: ["In person", MapPin], callz: ["CallZ", Phone] };
const waysOf = (o) => [o.remote_ok && "remote", o.in_person_ok && "in_person", o.callz_ok && "callz"].filter(Boolean);

function Card({ o, skill, onOpen }) {
  return (
    <button type="button" onClick={() => onOpen(o.id)} className="neon-frame flex min-w-0 flex-col gap-2 p-4 text-left transition hover:border-mcz-gold/60">
      <span className="flex items-start justify-between gap-3">
        <span className="min-w-0"><span className="line-clamp-2 font-semibold leading-snug">{o.title}</span><span className="block truncate text-xs text-white/60">@{o.teacher_username} · {skill?.emoji} {skill?.label || o.skill} {o.rating_snapshot}/10</span></span>
        <span className="shrink-0 text-right"><span className="block font-semibold">{usd(o.lesson_cents)}</span><span className="block text-xs text-white/60">{lengthText(o.minutes)}</span></span>
      </span>
      <span className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/65">
        <Stars r={o.reviews} />
        {waysOf(o).map((w) => { const [l, I] = WAYS[w]; return <span key={w} className="inline-flex items-center gap-1"><I size={12} />{w === "in_person" && o.city ? o.city : l}</span>; })}
        {o.distance_km != null && <span>{distanceText(o.distance_km)} away</span>}
      </span>
    </button>
  );
}

/** Days across, then that day's times. When the teacher gave no hours, the student names one. */
export function PickTime({ times, value, onPick, lead, furthest }) {
  const days = byDay(times), [day, setDay] = useState(days[0]?.key || "");
  const open = days.find((d) => d.key === day) || days[0];
  if (!days.length) {
    const local = (h) => { const d = new Date(Date.now() + h * 3600000); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
    return (
      <label className="block text-sm text-white/80">Suggest a day and time. The teacher says yes or no.
        <input type="datetime-local" className="neon-input mt-1 w-full" min={local(lead)} max={local(furthest * 24)} onChange={(e) => onPick(e.target.value ? new Date(e.target.value).toISOString() : "")} />
      </label>
    );
  }
  return (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Day">{days.map((d) => <button key={d.key} type="button" className={chip(d === open)} aria-pressed={d === open} onClick={() => { setDay(d.key); onPick(""); }}>{d.label}</button>)}</div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Time">{open.times.map((t) => <button key={t.iso} type="button" className={chip(value === t.iso)} aria-pressed={value === t.iso} onClick={() => onPick(t.iso)}>{t.label}</button>)}</div>
      <p className="text-xs text-white/55">Times are on your clock ({Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/_/g, " ")}).</p>
    </div>
  );
}

function Offer({ id, skills, meta, onBack, onBooked }) {
  const [o, setO] = useState(null), [err, setErr] = useState(null), [way, setWay] = useState(""), [at, setAt] = useState(""), [note, setNote] = useState(""), [no, setNo] = useState(null), [busy, setBusy] = useState(false);
  const load = () => api(`/api/lessonz/offers/${id}/`).then((d) => { setO(d); setErr(null); setWay((w) => w || waysOf(d).find((x) => x !== "callz" || meta.callz) || ""); }).catch(setErr);
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!o) return <div className="space-y-3"><Back onBack={onBack} />{err ? <Failed err={err} onAgain={load} /> : <p className="text-sm text-white/60"><Loader2 size={14} className="mr-1 inline animate-spin" />Loading…</p>}</div>;
  const skill = skills.find((s) => s.key === o.skill);
  const book = async () => {
    setBusy(true); setNo(null);
    try { onBooked(await api("/api/lessonz/bookings/", { method: "POST", body: { offer: o.id, starts_at: at, method: way, note, price_cents: o.lesson_cents } })); }
    catch (e) { setNo(e); if (e.status === 409) { setAt(""); load(); } } finally { setBusy(false); }
  };
  return (
    <article className="space-y-5">
      <Back onBack={onBack} />
      <header className="space-y-1">
        <h3 className="break-words font-display text-2xl font-extrabold leading-tight">{o.title}</h3>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/65"><span><MemberName username={o.teacher_username} /> · {skill?.label || o.skill} {o.rating_snapshot}/10</span><Stars r={o.reviews} />{o.is_active && <ShareLink path={`/l/${o.id}`} title={o.title} />}</p>
        <p className="text-lg font-semibold">{usd(o.lesson_cents)} <span className="text-sm font-normal text-white/60">for {lengthText(o.minutes)}</span></p>
      </header>
      {o.description && <p className="whitespace-pre-line break-words text-sm text-white/75">{o.description}</p>}
      {o.mine ? <p className="text-sm text-white/70">This is yours. <button type="button" className="re-link" onClick={() => goToSpot("lessonz", "lessonz-teach")}>Change it</button></p> : !meta.verified ? (
        <div className="space-y-2 rounded-xl border border-mcz-gold/40 p-4 text-sm"><p>Live lessons are one adult meeting another, so booking takes a quick ID check once.</p><button type="button" className="neon-btn-primary !w-auto px-5" onClick={() => goToSpot("profilez", "verify-18")}>Check my ID · free</button></div>
      ) : (
        <section className="space-y-4 rounded-xl border border-mcz-gold/40 p-4" aria-label="Book this lesson">
          <h4 className="font-semibold">Pick a time</h4>
          <PickTime times={o.times} value={at} onPick={setAt} lead={meta.lead_hours} furthest={meta.furthest_days} />
          {o.weekly.length > 0 && !o.times.length && <p className="text-xs text-white/60">Their usual hours are full for the next four weeks.</p>}
          <div className="flex flex-wrap gap-2" role="group" aria-label="How">{waysOf(o).map((w) => <button key={w} type="button" className={chip(way === w)} aria-pressed={way === w} disabled={w === "callz" && !meta.callz} onClick={() => setWay(w)}>{WAYS[w][0]}{w === "callz" && !meta.callz ? " (StatZ)" : ""}</button>)}</div>
          <input className="neon-input w-full" maxLength={280} placeholder="Anything they should know? (optional)" aria-label="A note for the teacher" value={note} onChange={(e) => setNote(e.target.value)} />
          <button type="button" className="neon-btn-primary !w-full" disabled={!at || !way || busy} onClick={book}>{at ? <>Book {whenText(at)} · −{usd(o.lesson_cents)}</> : "Pick a time first"}</button>
          <Refused err={no} />
          <p className="text-xs text-white/65">{o.money_rule}</p>
        </section>
      )}
      <Reviews of={`offer:${o.id}`} />
    </article>
  );
}

export default function Live({ meta, open, onOpen, onBooked, onTeach, onWatch }) {
  const [f, setF] = useState({ q: "", skill: "", sort: "", remote: false, max_km: "" }), [spot, setSpot] = useState(null), [map, setMap] = useState(false), [msg, setMsg] = useState("");
  const { rows, err, load } = useList(meta.minor || open ? null : `/api/lessonz/offers/${lessonQuery({ ...f, ...(spot || {}), max_km: spot ? f.max_km : "" })}`);
  const set = (k, v) => setF((c) => ({ ...c, [k]: v }));
  if (meta.minor) return <div className="space-y-3 text-sm text-white/75"><p>Live lessons are for adults. Recorded lessons are open to you, and so is every coach in SkillZ.</p><button type="button" className="neon-btn-primary !w-auto px-5" onClick={onWatch}>See recorded lessons</button></div>;
  if (open) return <Offer key={open} id={open} skills={meta.skills} meta={meta} onBack={() => onOpen(null)} onBooked={onBooked} />;
  const near = () => {
    if (spot) { setSpot(null); return; }
    if (!navigator.geolocation) { setMsg("This device can't say where it is."); return; }
    setMsg("Finding you…");
    navigator.geolocation.getCurrentPosition((p) => { setSpot({ lat: p.coords.latitude.toFixed(2), lng: p.coords.longitude.toFixed(2) }); setMsg(""); }, () => setMsg("Your browser didn't say where you are, so distance is off."));
  };
  const any = f.q || f.skill || f.remote || spot;
  return (
    <div className="space-y-4">
      <input type="search" className="neon-input w-full" placeholder="A skill, a teacher or a city" aria-label="Search live lessons" value={f.q} onChange={(e) => set("q", e.target.value)} />
      <Skills skills={meta.skills} value={f.skill} onPick={(v) => set("skill", v)} />
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filters">
        <button type="button" className={chip(f.remote)} aria-pressed={f.remote} onClick={() => set("remote", !f.remote)}>Online</button>
        <button type="button" className={chip(!!spot)} aria-pressed={!!spot} onClick={near}>Near me</button>
        {[["rated", "Best reviewed"], ["price", "Lowest price"]].map(([k, l]) => <button key={k} type="button" className={chip(f.sort === k)} aria-pressed={f.sort === k} onClick={() => set("sort", f.sort === k ? "" : k)}>{l}</button>)}
        <button type="button" className={chip(map)} aria-pressed={map} onClick={() => setMap(!map)}>Map</button>
      </div>
      {spot && <DistanceChips km={f.max_km} onChange={(v) => set("max_km", v ?? "")} />}
      {msg && <p role="status" className="text-xs text-white/65">{msg}</p>}
      {err && <Failed err={err} onAgain={load} />}
      {!rows && !err && <p className="text-sm text-white/60"><Loader2 size={14} className="mr-1 inline animate-spin" />Loading…</p>}
      {map && rows && <Suspense fallback={null}><OfferMap offers={rows} center={spot ? [Number(spot.lat), Number(spot.lng)] : null} /><p className="text-xs text-white/55">Pins are about a kilometre off on purpose.</p></Suspense>}
      {rows && !rows.length && <p className="text-sm text-white/70">{any ? "Nobody matches that yet. " : "Nobody is teaching live yet. "}{any ? <button type="button" className="re-link" onClick={() => { setSpot(null); setF({ q: "", skill: "", sort: "", remote: false, max_km: "" }); }}>Show everybody</button> : <button type="button" className="re-link" onClick={onTeach}>Be the first</button>}</p>}
      {rows && <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{rows.map((o) => <Card key={o.id} o={o} skill={meta.skills.find((s) => s.key === o.skill)} onOpen={onOpen} />)}</div>}
    </div>
  );
}
