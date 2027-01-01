// Putting a posting up, or changing one. One screen, mostly taps, and the pay is part of it.
import { useEffect, useState } from "react";
import { api } from "../../api.js";
import { BLANK, bodyOf, formFromNote, formProblem, roomText, today } from "../../opportunities.js";
import { chip } from "../lessonz/bits.jsx";

const Field = ({ label, children }) => <label className="block text-sm text-white/80"><span className="mb-1 block">{label}</span>{children}</label>;
function Picks({ label, rows, value, onPick, off }) {
  return (
    <fieldset className="space-y-2" disabled={off}>
      <legend className="text-sm text-white/80">{label}</legend>
      <div className="flex flex-wrap gap-2">{rows.map((r) => <button key={r.key} type="button" className={`${chip(value === r.key)} disabled:opacity-50`} aria-pressed={value === r.key} onClick={() => onPick(r.key)}>{r.emoji ? `${r.emoji} ` : ""}{r.label}</button>)}</div>
    </fieldset>
  );
}

export default function PostForm({ meta, start, id, locked, onDone, onBack }) {
  const [f, setF] = useState(start || BLANK), [note, setNote] = useState(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  // What they already wrote on their profile, offered as a start and never filled in by itself.
  useEffect(() => { if (!id && !start) api("/api/economy/profile/").then((p) => p?.seeking?.help_needed && setNote(p.seeking)).catch(() => {}); }, [id, start]);
  const set = (k, v) => { setErr(""); setF((c) => ({ ...c, [k]: v })); };
  const stop = formProblem(f, meta), full = !id && meta.room.full;
  const send = async () => {
    setBusy(true); setErr("");
    try { onDone(await api(`/api/economy/opportunitiez/open/${id ? `${id}/` : ""}`, { method: id ? "PATCH" : "POST", body: bodyOf(f) })); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const pay = meta.pays.find((p) => p.key === f.pay);
  return (
    <div className="space-y-6" data-tour="opportunitiez-post">
      <button type="button" className="re-link py-2 text-sm" onClick={onBack}>← Back</button>
      <h3 className="font-display text-2xl font-extrabold">{id ? "Change your posting" : "What do you need?"}</h3>
      {note && f.title === "" && <button type="button" className="re-link py-1 text-left text-sm" onClick={() => setF(formFromNote(note))}>Start from your profile: “{note.help_needed}”</button>}
      <Picks label="Who are you looking for?" rows={meta.skills} value={f.skill} onPick={(v) => set("skill", v)} off={locked} />
      <Field label="In one line"><input className="neon-input w-full" maxLength={meta.title_max} placeholder="Singer for a sad hook" value={f.title} onChange={(e) => set("title", e.target.value)} /></Field>
      <div className="space-y-3">
        <Picks label="What does it pay?" rows={meta.pays} value={f.pay} onPick={(v) => set("pay", v)} off={locked} />
        <p className="text-xs text-white/65">{pay?.hint}{locked && " People answered for this skill and pay, so they stay."}</p>
        {f.pay === "money" && (
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Dollars"><input className="neon-input !w-32" inputMode="decimal" disabled={locked} value={f.amount} onChange={(e) => set("amount", e.target.value.replace(/[^0-9.]/g, ""))} /></Field>
            <Field label="Each"><select className="neon-input !w-auto" disabled={locked} value={f.unit} onChange={(e) => set("unit", e.target.value)}>{meta.units.map((u) => <option key={u.key} value={u.key}>{u.label}</option>)}</select></Field>
          </div>
        )}
        {f.pay === "split" && <Field label="Percent of the royalties"><input className="neon-input !w-32" inputMode="numeric" disabled={locked} value={f.pct} onChange={(e) => set("pct", e.target.value.replace(/\D/g, "").slice(0, 3))} /></Field>}
      </div>
      <Field label="The details"><textarea className="neon-input w-full" rows={5} maxLength={meta.about_max} placeholder="The song, the sound you want, what you'd like to hear from them" value={f.about} onChange={(e) => set("about", e.target.value)} /></Field>
      <Picks label="Where?" rows={meta.ways} value={f.way} onPick={(v) => set("way", v)} />
      {f.way !== "online" && <Field label="City or area. Never your home address"><input className="neon-input w-full max-w-sm" maxLength={80} value={f.place} onChange={(e) => set("place", e.target.value)} /></Field>}
      <div className="flex flex-wrap gap-4">
        <Field label="How many people"><input className="neon-input !w-24" inputMode="numeric" value={f.spots} onChange={(e) => set("spots", e.target.value.replace(/\D/g, "").slice(0, 2))} /></Field>
        <Field label="Closes (optional)"><input type="date" className="neon-input !w-auto" min={today()} value={f.deadline} onChange={(e) => set("deadline", e.target.value)} /></Field>
      </div>
      <div className="space-y-2">
        <button type="button" className="neon-btn-primary !w-full sm:!w-auto sm:px-10" disabled={busy || !!stop || full} onClick={send}>{id ? "Save" : "Put it up · free"}</button>
        <p className="text-sm text-white/70">{full ? `${roomText(meta.room)} Close one to put up another.` : stop || (id ? "" : `Members who have this skill get a bell. It comes down ${f.deadline ? "after the closing date" : `in ${meta.up_days} days`}.`)}</p>
        <p className="text-xs text-white/60">{meta.money_note}</p>
        {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
      </div>
    </div>
  );
}
