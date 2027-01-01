// Teaching: whether you can, what you've put up, and the two forms (a recorded lesson and a live one).
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Trash2, Upload } from "lucide-react";
import { api } from "../../api.js";
import { centsFrom, usd } from "../../beatStore.js";
import { goToSpot } from "../../goto.js";
import { DAYS, eachCents, extraHours, lengthText, nameOf, watchText, weekBody, weekProblem, weekRows } from "../../lessons.js";
import { sizeText } from "../../shrink.js";
import { uploadBlob } from "../../uploadWork.js";
import RangeGates from "../../RangeGates.jsx";
import ShrinkIt from "../ShrinkIt.jsx";
import SkillZPanel from "../../skillz/SkillZPanel.jsx";
import { Failed, Refused, ShareLink, Stars, chip, useList } from "./bits.jsx";
import { Back, Cover } from "./Watch.jsx";

/** How long a sound or a video plays, asked of the device. 0 when it can't say. */
const playsFor = (file) => new Promise((ok) => {
  const kind = file.type.split("/")[0];
  if (kind !== "video" && kind !== "audio") { ok(0); return; }
  const el = document.createElement(kind), url = URL.createObjectURL(file);
  const end = (s) => { clearTimeout(t); URL.revokeObjectURL(url); el.removeAttribute("src"); ok(Number.isFinite(s) ? Math.round(s) : 0); };
  const t = setTimeout(() => end(0), 8000);
  el.preload = "metadata"; el.onloadedmetadata = () => end(el.duration); el.onerror = () => end(0); el.src = url;
});

const Field = ({ label, children }) => <label className="block space-y-1 text-sm text-white/80"><span>{label}</span>{children}</label>;

function SkillPick({ meta, value, onPick }) {
  const [d, setD] = useState(null);
  useEffect(() => {
    let on = true;
    setD(null);
    if (value) api(`/api/lessonz/eligibility/?skill=${encodeURIComponent(value)}`).then((r) => on && setD(r)).catch(() => {});
    return () => { on = false; };
  }, [value]);
  return (
    <div className="space-y-2">
      <p className="text-sm text-white/80">What do you teach?</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Skill">{meta.skills.map((s) => <button key={s.key} type="button" className={chip(value === s.key)} aria-pressed={value === s.key} onClick={() => onPick(s.key)}>{s.emoji} {s.label}</button>)}</div>
      {d && (d.can_teach ? <p className="text-sm text-emerald-300">You can teach this: {d.rating}/10. {d.why}.</p>
        : <p className="text-sm text-mcz-ember">Not yet: {d.rating ? `you're at ${d.rating}/10 and it opens at ${d.min_required}.` : d.next} {d.coach && <button type="button" className="re-link" onClick={() => goToSpot(d.coach, d.coach === "designz" ? "design-coach" : "bosstake-mic")}>{d.coach === "designz" ? "Get a design scored" : "Get a take scored"}</button>}</p>)}
    </div>
  );
}

/* ------------------------------------------------------------ a recorded lesson */
function AddPart({ id, n, onAdded }) {
  const [file, setFile] = useState(null), [title, setTitle] = useState(""), [free, setFree] = useState(n === 0), [pct, setPct] = useState(null), [err, setErr] = useState(null), pick = useRef(null);
  const kind = file?.type.split("/")[0];
  const send = async () => {
    setErr(null); setPct(0);
    try {
      const form = new FormData();
      form.append("title", title); form.append("free", free ? "1" : "0"); form.append("seconds", String(await playsFor(file)));
      form.append("file", file, file.name || "part");
      onAdded(await api(`/api/lessonz/posts/${id}/parts/`, { method: "POST", body: form, onProgress: (p) => setPct(p.pct) }));
      setFile(null); setTitle(""); setFree(false);
    } catch (e) { setErr(e); } finally { setPct(null); }
  };
  return (
    <div className="space-y-3 rounded-xl border border-dashed border-white/25 p-4">
      <input ref={pick} type="file" hidden accept="video/*,audio/*,image/png,image/jpeg,image/webp,application/pdf" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFile(f); setTitle((t) => t || nameOf(f.name)); setErr(null); } e.target.value = ""; }} />
      {!file ? <button type="button" className="re-btn w-full" onClick={() => pick.current.click()}><Upload size={16} className="mr-2" />{n ? "Add another part" : "Add your first part"}</button> : (
        <>
          <p className="break-words text-sm text-white/75">{file.name} · {sizeText(file.size)} <button type="button" className="re-link" onClick={() => setFile(null)}>Change</button></p>
          {["video", "audio", "image"].includes(kind) && <ShrinkIt file={file} kind={kind} onFile={setFile} />}
          <Field label="Name of this part"><input className="neon-input w-full" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <label className="flex min-h-[40px] items-center gap-2 text-sm text-white/80"><input type="checkbox" checked={free} onChange={(e) => setFree(e.target.checked)} />Free to try before anybody pays</label>
          <button type="button" className="neon-btn-primary !w-full" disabled={pct !== null} onClick={send}>{pct === null ? "Add this part · free" : pct >= 100 ? "Saving…" : `Sending… ${Math.round(pct)}%`}</button>
        </>
      )}
      {!file && <p className="text-xs text-white/60">Video, sound, a PDF or a picture. Each counts toward your storage.</p>}
      {err && <p role="alert" className="text-sm text-mcz-ember">{err.message}</p>}
    </div>
  );
}

function Part({ p, i, n, sold, onChange, onMove }) {
  const [t, setT] = useState(p.title), [err, setErr] = useState("");
  const call = (method, body) => { setErr(""); return api(`/api/lessonz/parts/${p.id}/`, { method, body }).then(onChange).catch((e) => setErr(e.message)); };
  const icon = "grid h-10 w-10 shrink-0 place-items-center rounded-lg text-white/65 hover:text-white disabled:opacity-25";
  return (
    <li className="space-y-1 py-2">
      <div className="flex flex-wrap items-center gap-1">
        <span className="w-6 text-sm text-white/60">{i + 1}.</span>
        <input className="neon-input flex-1" maxLength={120} aria-label={`Name of part ${i + 1}`} value={t} onChange={(e) => setT(e.target.value)} onBlur={() => t !== p.title && call("PATCH", { title: t })} />
        <button type="button" className={icon} disabled={!i} aria-label="Move up" onClick={() => onMove(i, -1)}><ArrowUp size={16} /></button>
        <button type="button" className={icon} disabled={i === n - 1} aria-label="Move down" onClick={() => onMove(i, 1)}><ArrowDown size={16} /></button>
        <button type="button" className={icon} disabled={sold} title={sold ? "Students paid for this, so it stays" : ""} aria-label="Take this part out" onClick={() => window.confirm("Take this part out? The file is deleted.") && call("DELETE")}><Trash2 size={16} /></button>
      </div>
      <p className="flex flex-wrap items-center gap-x-4 pl-7 text-xs text-white/60"><span>{[p.kind, watchText(p.seconds), sizeText(p.size_bytes)].filter(Boolean).join(" · ")}</span><label className="flex min-h-[32px] items-center gap-2"><input type="checkbox" checked={p.free} onChange={(e) => call("PATCH", { free: e.target.checked })} />Free to try</label></p>
      {err && <p role="alert" className="pl-7 text-xs text-mcz-ember">{err}</p>}
    </li>
  );
}

const priceText = (cents) => (cents ? (cents / 100).toFixed(2) : "0");

function Recorded({ meta, id, onBack, onOpen }) {
  const [p, setP] = useState(null), [f, setF] = useState({ skill: "", title: "", description: "", price: "", visibility: "public" }), [err, setErr] = useState(null), [busy, setBusy] = useState(false), [note, setNote] = useState(""), pic = useRef(null);
  const take = (d) => { setP(d); setF((c) => ({ ...c, skill: d.skill })); };
  const load = () => api(`/api/lessonz/posts/${id}/`).then((d) => { setP(d); setF({ skill: d.skill, title: d.title, description: d.description, price: priceText(d.price_cents), visibility: d.visibility }); }).catch(setErr);
  useEffect(() => { if (id) load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k, v) => { setNote(""); setF((c) => ({ ...c, [k]: v })); };
  const body = () => ({ title: f.title, description: f.description, price: f.price.trim() || "0", visibility: f.visibility });
  const run = async (fn, said) => { setBusy(true); setErr(null); setNote(""); try { take(await fn()); setNote(said); } catch (e) { setErr(e); } finally { setBusy(false); } };
  const patch = (extra) => api(`/api/lessonz/posts/${p.id}/`, { method: "PATCH", body: { ...body(), ...extra } });
  const move = (i, by) => { const o = p.parts.map((x) => x.id); [o[i], o[i + by]] = [o[i + by], o[i]]; run(() => api(`/api/lessonz/posts/${p.id}/parts/`, { method: "PATCH", body: { order: o } }), ""); };
  const cover = (file) => file && run(async () => { const { storage } = await uploadBlob(file, "image"); return patch({ preview_ref: storage.upload.id }); }, "Cover saved.");
  if (id && !p) return <div className="space-y-3"><Back onBack={onBack} />{err ? <Failed err={err} onAgain={load} /> : <Loader2 className="animate-spin" size={16} />}</div>;
  const cents = f.price.trim() ? centsFrom(f.price) : 0;
  return (
    <div className="space-y-5">
      <Back onBack={onBack}>What you teach</Back>
      <h3 className="font-display text-2xl font-extrabold">{p ? "Your recorded lesson" : "Record a lesson"}</h3>
      {!p && <SkillPick meta={meta} value={f.skill} onPick={(v) => set("skill", v)} />}
      <Field label="Title"><input className="neon-input w-full" maxLength={140} value={f.title} onChange={(e) => set("title", e.target.value)} /></Field>
      <Field label="What they'll be able to do after it"><textarea className="neon-input w-full" rows={3} maxLength={5000} value={f.description} onChange={(e) => set("description", e.target.value)} /></Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Price in dollars (empty is free)"><input className="neon-input w-full" inputMode="decimal" value={f.price} onChange={(e) => set("price", e.target.value.replace(/[^0-9.]/g, ""))} /></Field>
        <Field label="Who can see it"><select className="neon-input w-full" data-nomemo="true" value={f.visibility} onChange={(e) => set("visibility", e.target.value)}><option value="public">Everybody</option><option value="premium">Premium and StatZ members</option><option value="statz">StatZ members</option><option value="private">Only me</option></select></Field>
      </div>
      {!p ? <button type="button" className="neon-btn-primary !w-full" disabled={busy || !f.skill || !f.title.trim() || cents === null} onClick={() => run(() => api("/api/lessonz/posts/", { method: "POST", body: { ...body(), skill: f.skill } }), "Saved as a draft. Now add what's in it.")}>Next: add the videos</button> : (
        <>
          <section className="space-y-3">
            <h4 className="font-semibold">Parts</h4>
            {p.parts.length > 0 && <ol className="divide-y divide-white/10 border-y border-white/10">{p.parts.map((x, i) => <Part key={x.id} p={x} i={i} n={p.parts.length} sold={p.students > 0} onChange={take} onMove={move} />)}</ol>}
            <AddPart id={p.id} n={p.parts.length} onAdded={(d) => { take(d); setNote("Added."); }} />
          </section>
          <section className="space-y-2">
            <h4 className="font-semibold">Cover</h4>
            <div className="max-w-xs"><Cover url={p.cover} skill={meta.skills.find((s) => s.key === p.skill)} className="rounded-xl" /></div>
            <input ref={pic} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(e) => { cover(e.target.files?.[0]); e.target.value = ""; }} />
            <button type="button" className="re-link py-1 text-sm" disabled={busy} onClick={() => pic.current.click()}>{p.cover ? "Change the picture" : "Add a picture"} · free</button>
          </section>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {p.is_active ? <button type="button" className="neon-btn-primary !w-auto px-6" disabled={busy || cents === null} onClick={() => run(() => patch(), "Saved.")}>Save</button>
              : <button type="button" className="neon-btn-primary !w-auto px-6" disabled={busy || !p.parts.length || cents === null} onClick={() => run(() => patch({ is_active: true }), "It's up.")}>Put it up · free</button>}
            {!p.is_active && <button type="button" className="min-h-[40px] text-sm text-white/65 underline" disabled={busy} onClick={() => run(() => patch(), "Draft saved.")}>Save the draft</button>}
            {p.is_active && <button type="button" className="min-h-[40px] text-sm text-white/65 underline" disabled={busy} onClick={() => run(() => patch({ is_active: false }), "It's down. Students who have it keep it.")}>Take it down</button>}
            <button type="button" className="min-h-[40px] text-sm text-white/65 underline" onClick={() => onOpen(p.id)}>See it as a student</button>
            {p.is_active && p.visibility === "public" && <ShareLink path={`/l/c${p.id}`} title={p.title} />}
          </div>
        </>
      )}
      {cents > 0 && <p className="text-xs text-white/60">Each student pays {usd(cents)} once. The platform's fee comes off it, set by the student's plan.</p>}
      {note && <p role="status" className="text-sm text-emerald-300">{note}</p>}
      <Refused err={err} />
    </div>
  );
}

/* ------------------------------------------------------------------ a live lesson */
function LiveForm({ meta, offer, onBack }) {
  const [f, setF] = useState(() => ({ skill: offer?.skill || "", title: offer?.title || "", description: offer?.description || "", price: offer ? String(offer.price) : "", pricing_mode: offer?.pricing_mode || "per_lesson",
    minutes: offer?.minutes || 60, remote_ok: offer ? offer.remote_ok : true, in_person_ok: offer ? offer.in_person_ok : false, callz_ok: !!offer?.callz_ok, city: offer?.city || "" }));
  const [rows, setRows] = useState(() => weekRows(offer?.weekly)), [extra] = useState(() => extraHours(offer?.weekly)), [gates, setGates] = useState(offer?.gates || {}), [spot, setSpot] = useState(null), [msg, setMsg] = useState(""), [err, setErr] = useState(null), [busy, setBusy] = useState(false);
  const tz = offer?.tz || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const set = (k, v) => setF((c) => ({ ...c, [k]: v })), row = (d, v) => setRows((c) => c.map((r, i) => (i === d ? { ...r, ...v } : r)));
  const cents = eachCents(f.price, f.pricing_mode, f.minutes), wrong = weekProblem(rows, f.minutes), ways = f.remote_ok || f.in_person_ok || f.callz_ok;
  const here = () => navigator.geolocation?.getCurrentPosition((p) => { setSpot({ latitude: p.coords.latitude, longitude: p.coords.longitude }); setMsg("Got it, to about a kilometre."); }, () => setMsg("Your browser didn't say where you are."));
  const save = async () => {
    setBusy(true); setErr(null);
    const body = { ...f, ...(spot || {}), gates, weekly: weekBody(rows, extra), tz };
    if (offer) delete body.skill;
    try { await api(offer ? `/api/lessonz/offers/${offer.id}/` : "/api/lessonz/offers/", { method: offer ? "PATCH" : "POST", body }); onBack(offer ? "Saved." : "It's up. You'll be told when somebody asks for a time."); } catch (e) { setErr(e); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-5">
      <Back onBack={() => onBack()}>What you teach</Back>
      <h3 className="font-display text-2xl font-extrabold">{offer ? "Your live lesson" : "Teach live"}</h3>
      {!offer && <SkillPick meta={meta} value={f.skill} onPick={(v) => set("skill", v)} />}
      <Field label="Title"><input className="neon-input w-full" maxLength={140} value={f.title} onChange={(e) => set("title", e.target.value)} /></Field>
      <Field label="What you'll cover, and who it's for"><textarea className="neon-input w-full" rows={3} value={f.description} onChange={(e) => set("description", e.target.value)} /></Field>
      <div className="space-y-2"><p className="text-sm text-white/80">How long is a lesson?</p><div className="flex flex-wrap gap-2" role="group" aria-label="Length">{meta.lengths.map((m) => <button key={m} type="button" className={chip(f.minutes === m)} aria-pressed={f.minutes === m} onClick={() => set("minutes", m)}>{lengthText(m)}</button>)}</div></div>
      <div className="space-y-2">
        <Field label="Price in dollars"><input className="neon-input w-full" inputMode="decimal" value={f.price} onChange={(e) => set("price", e.target.value.replace(/[^0-9.]/g, ""))} /></Field>
        <div className="flex flex-wrap gap-2" role="group" aria-label="What the price is for">{[["per_lesson", "a lesson"], ["per_hour", "an hour"]].map(([k, l]) => <button key={k} type="button" className={chip(f.pricing_mode === k)} aria-pressed={f.pricing_mode === k} onClick={() => set("pricing_mode", k)}>{l}</button>)}</div>
        {cents > 0 && <p className="text-xs text-white/60">A student pays {usd(cents)} for one. You get it after the lesson, less the platform's fee on their plan.</p>}
      </div>
      <div className="space-y-2">
        <p className="text-sm text-white/80">How do you teach?</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="How">{[["remote_ok", "Online"], ["in_person_ok", "In person"], ["callz_ok", "CallZ"]].map(([k, l]) => <button key={k} type="button" className={chip(f[k])} aria-pressed={f[k]} disabled={k === "callz_ok" && !meta.callz && !f[k]} onClick={() => set(k, !f[k])}>{l}{k === "callz_ok" && !meta.callz ? " (StatZ)" : ""}</button>)}</div>
        {f.in_person_ok && <div className="space-y-1"><Field label="City"><input className="neon-input w-full" maxLength={80} value={f.city} onChange={(e) => set("city", e.target.value)} /></Field><button type="button" className="re-link py-1 text-sm" onClick={here}>Use where I am, so people nearby find me</button><p className="text-xs text-white/55">{msg || "Kept to about a kilometre. The address is only for students you say yes to."}</p></div>}
      </div>
      <fieldset className="space-y-1">
        <legend className="mb-1 text-sm text-white/80">When? Students book an open time. Leave it empty and they suggest one.</legend>
        {rows.map((r, d) => (
          <div key={d} className="flex min-h-[44px] flex-wrap items-center gap-2 text-sm">
            <label className="flex w-32 items-center gap-2"><input type="checkbox" checked={r.on} onChange={(e) => row(d, { on: e.target.checked })} />{DAYS[d]}</label>
            {r.on && <><input type="time" step="1800" className="neon-input !w-32 !flex-none" aria-label={`${DAYS[d]} from`} value={r.from} onChange={(e) => row(d, { from: e.target.value })} /><span className="text-white/60">to</span><input type="time" step="1800" className="neon-input !w-32 !flex-none" aria-label={`${DAYS[d]} until`} value={r.to} onChange={(e) => row(d, { to: e.target.value })} /></>}
          </div>
        ))}
        <p className="text-xs text-white/55">On the clock in {tz.replace(/_/g, " ")}.</p>
        {wrong && <p role="alert" className="text-sm text-mcz-ember">{wrong}</p>}
      </fieldset>
      <RangeGates requirements value={gates} onChange={setGates} title="Who can book this lesson" />
      <button type="button" className="neon-btn-primary !w-full" disabled={busy || !cents || !f.title.trim() || !f.skill || !ways || !!wrong} onClick={save}>{offer ? "Save" : "Put it up · free"}</button>
      <Refused err={err} />
    </div>
  );
}

/* --------------------------------------------------------------------- what's up */
function Problems() {
  const { rows, setRows } = useList("/api/lessonz/problems/"), [err, setErr] = useState("");
  if (!rows?.problems?.length) return null;
  const act = (b, action, ask) => window.confirm(ask) && api(`/api/lessonz/bookings/${b.id}/${action}/`, { method: "POST", body: {} }).then(() => setRows({ problems: rows.problems.filter((x) => x.id !== b.id) })).catch((e) => setErr(e.message));
  return (
    <section className="space-y-2 rounded-xl border border-mcz-ember/50 p-4 text-sm">
      <h3 className="font-semibold">Lessons that need your decision</h3>
      {rows.problems.map((b) => <div key={b.id} className="space-y-1 border-t border-white/10 pt-2"><p className="break-words">{b.title}: @{b.student} and teacher @{b.teacher}, {usd(b.held_cents)} held.</p><p className="break-words text-white/70">“{b.problem}”</p>
        {b.yours ? <p className="text-white/60">You're in this one, so you can't decide it.</p> : <div className="flex gap-4"><button type="button" className="re-link" onClick={() => act(b, "refund", `Give @${b.student} the money back?`)}>Give it back</button><button type="button" className="re-link" onClick={() => act(b, "paid", `Pay @${b.teacher}?`)}>Pay the teacher</button></div>}</div>)}
      {err && <p role="alert" className="text-mcz-ember">{err}</p>}
    </section>
  );
}

export default function Teach({ meta, owner, onOpen, onTurn }) {
  const posts = useList("/api/lessonz/posts/?mine=1"), offers = useList(meta.verified ? "/api/lessonz/offers/?mine=1" : null), [form, setPage] = useState(null), [note, setNote] = useState("");
  const setForm = (v) => { setPage(v); onTurn(); };
  const back = (said = "") => { setForm(null); setNote(said); posts.load(); if (meta.verified) offers.load(); };
  if (meta.minor) return <p className="text-sm text-white/75">Teaching opens at 18. Until then every coach in SkillZ is yours, and so are the recorded lessons.</p>;
  if (form?.kind === "recorded") return <Recorded key={form.id || "new"} meta={meta} id={form.id} onBack={() => back()} onOpen={onOpen} />;
  if (form?.kind === "live") return <LiveForm key={form.offer?.id || "new"} meta={meta} offer={form.offer} onBack={back} />;
  const flip = (o) => api(`/api/lessonz/offers/${o.id}/`, { method: "PATCH", body: { is_active: !o.is_active } }).then(() => { setNote(o.is_active ? "It's down. Lessons already booked stay on." : "It's up again."); offers.load(); }).catch((e) => setNote(e.message));
  return (
    <div className="space-y-6">
      {owner && <Problems />}
      {!meta.verified ? (
        <div className="space-y-3 rounded-xl border border-mcz-gold/40 p-4 text-sm"><p className="font-semibold">Teach what you're good at, at your price.</p><p className="text-white/75">Teachers are checked: a quick ID check, once. {meta.teach_rule}</p><button type="button" className="neon-btn-primary !w-auto px-5" onClick={() => goToSpot("profilez", "verify-18")}>Check my ID · free</button></div>
      ) : (
        <div className="space-y-2">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button type="button" className="neon-btn-primary !w-full" onClick={() => setForm({ kind: "recorded" })}>🎬 Record a lesson</button>
            <button type="button" className="re-btn w-full" onClick={() => setForm({ kind: "live" })}>🗓️ Teach live</button>
          </div>
          <p className="text-xs text-white/60">{meta.teach_rule} You set the price. A lesson students can't open earns nothing, so drafts stay private until you put them up.</p>
        </div>
      )}
      {note && <p role="status" className="text-sm text-emerald-300">{note}</p>}
      {(posts.err || offers.err) && <Failed err={posts.err || offers.err} onAgain={() => { posts.load(); if (meta.verified) offers.load(); }} />}
      {posts.rows?.length > 0 && (
        <section><h3 className="mb-1 font-semibold">Recorded</h3><ul className="divide-y divide-white/10 border-y border-white/10">{posts.rows.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
            <div className="min-w-0"><p className="break-words text-sm font-semibold">{p.title} {!p.is_active && <span className="font-normal text-white/55">· draft</span>}</p><p className="flex flex-wrap gap-x-3 text-xs text-white/60"><span>{p.price_cents ? usd(p.price_cents) : "Free"} · {p.parts_n} part{p.parts_n === 1 ? "" : "s"} · {p.students} student{p.students === 1 ? "" : "s"}</span><Stars r={p.reviews} /></p></div>
            <button type="button" className="re-btn !w-auto px-4" onClick={() => setForm({ kind: "recorded", id: p.id })}>Edit</button>
          </li>))}</ul></section>
      )}
      {offers.rows?.length > 0 && (
        <section><h3 className="mb-1 font-semibold">Live</h3><ul className="divide-y divide-white/10 border-y border-white/10">{offers.rows.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
            <div className="min-w-0"><p className="break-words text-sm font-semibold">{o.title} {!o.is_active && <span className="font-normal text-white/55">· down</span>}</p><p className="flex flex-wrap gap-x-3 text-xs text-white/60"><span>{usd(o.lesson_cents)} · {lengthText(o.minutes)}{o.weekly.length ? "" : " · no hours set"}</span><Stars r={o.reviews} /></p></div>
            <div className="flex flex-wrap items-center gap-4"><button type="button" className="re-btn !w-auto px-4" onClick={() => setForm({ kind: "live", offer: o })}>Edit</button><button type="button" className="min-h-[40px] text-sm text-white/65 underline" onClick={() => flip(o)}>{o.is_active ? "Take it down" : "Put it up"}</button></div>
          </li>))}</ul></section>
      )}
      <details><summary className="cursor-pointer py-2 text-sm text-white/75">Drills for getting better at teaching</summary><SkillZPanel basePath="/api/lessonz" accent="#ffcf3f" /></details>
    </div>
  );
}
