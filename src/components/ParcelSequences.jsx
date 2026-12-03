import { useEffect, useState } from "react";
import { Eye, Loader2, Pause, Pencil, Play, Plus, Trash2, Workflow } from "lucide-react";
import { api } from "../api.js";
import { StatzSample } from "./StatzSample.jsx";
import {
  EMPTY_SEQUENCE, STATE_WORDS, addStep, dayLabel, formFrom, missing, removeStep, sentPerStep, sequenceBody, setStep, statsLine,
  toggleChannel,
} from "../parcelSequences.js";

// Parcel Primate sequences: a welcome (and up to two follow-ups) that goes to each NEW follower by itself. Everything
// here is the server's — the triggers, the limits, whether it is resting and why, the counts and the note. This
// draws them and sends a choice. Free: it spends nothing and does not use the week's campaigns, and the panel says so
// before anything is pressed. Counts only: it never shows who is on a sequence or who stopped it.

const URL = "/api/economy/parcel/sequences/";

export default function ParcelSequences() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [f, setF] = useState(EMPTY_SEQUENCE);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [prev, setPrev] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => { api(URL).then((r) => { setD(r); if (r.sequences.length) setOpen(true); }).catch((e) => setErr(e.message)); }, []);

  const send = async (path, opts) => {
    setBusy(true); setErr("");
    try { const r = await api(path, opts); setD(r); return true; }
    catch (e) { setErr(e.message); return false; }
    finally { setBusy(false); }
  };

  if (!d) return err ? <p className="text-xs text-mcz-ember">{err}</p> : null;

  const full = d.count >= d.max;
  const why = missing(f, d.max_day);
  const reset = () => { setF(EMPTY_SEQUENCE); setEditing(null); setPrev(null); };
  const save = async () => {
    const ok = editing
      ? await send(`${URL}${editing}/`, { method: "PATCH", body: sequenceBody(f) })
      : await send(URL, { method: "POST", body: sequenceBody(f) });
    if (ok) reset();
  };
  const preview = async () => {
    setErr("");
    try { setPrev((await api(`${URL}preview/`, { method: "POST", body: { steps: sequenceBody(f).steps, channels: f.channels } })).steps); }
    catch (e) { setErr(e.message); }
  };
  const canCompose = d.allowed || editing;
  const input = "neon-input !py-1 text-xs";

  return (
    <section className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-3 text-xs" data-tour="parcel-sequences">
      <button className="flex w-full flex-wrap items-center gap-1 text-left font-semibold" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Workflow size={13} className="text-mcz-cyan" /> Sequences
        <span className="font-normal text-white/50">· a welcome to each new follower, by itself · {d.cost}</span>
      </button>

      {open && (
        <div className="space-y-2">
          <p className="text-[11px] leading-relaxed text-white/55">{d.note}</p>
          {d.sequences.length === 0 && <p className="text-white/55">No sequences yet. Start one with a welcome for whoever follows you next.</p>}

          <ul className="space-y-1">
            {d.sequences.map((s) => (
              <li key={s.id} className={`space-y-1 rounded-lg border border-white/10 bg-black/40 p-2 ${s.state === "off" ? "opacity-70" : ""}`}>
                <div className="flex flex-wrap items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-semibold">{s.name}</p>
                    <p className="text-[10px] text-white/50">
                      {s.state === "resting" ? <span className="text-amber-300">{s.resting_why}</span> : STATE_WORDS[s.state]}
                      {" · "}{s.steps.length} step{s.steps.length === 1 ? "" : "s"} · {s.channels.map((c) => (c === "message" ? "DM" : "email")).join(" + ")}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button className="re-btn !w-auto px-2 py-1" disabled={busy || (!s.enabled && !d.allowed)}
                      title={s.enabled ? "Pause (free)" : d.allowed ? "Turn it on — it reaches people who follow you from now" : "Turning it on needs StatZ"}
                      aria-label={s.enabled ? "Pause sequence" : "Turn sequence on"}
                      onClick={() => send(`${URL}${s.id}/`, { method: "PATCH", body: { enabled: !s.enabled } })}>
                      {s.enabled ? <Pause size={12} /> : <Play size={12} />}
                    </button>
                    <button className="re-btn !w-auto px-2 py-1" disabled={busy} title="Edit (free)" aria-label="Edit sequence"
                      onClick={() => { setF(formFrom(s)); setEditing(s.id); setPrev(null); }}>
                      <Pencil size={12} />
                    </button>
                    <button className="re-btn !w-auto px-2 py-1 text-mcz-ember" disabled={busy} title="Delete (free)" aria-label="Delete sequence"
                      onClick={() => window.confirm(`Delete “${s.name}”? People already on it stop getting it.`) && send(`${URL}${s.id}/`, { method: "DELETE" })}>
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
                <p className="text-white/65">{statsLine(s.stats)}</p>
                {s.stats.enrolled > 0 && (
                  <ul className="text-white/55">
                    {sentPerStep(s.steps, s.stats).map((x) => <li key={x.step}>Step {x.step} “{x.subject}” — went to {x.sent}</li>)}
                  </ul>
                )}
                {s.stats.stopped_why.length > 0 && (
                  <ul className="text-[10px] text-white/45">
                    {s.stats.stopped_why.map((w) => <li key={w.key}>{w.people} stopped — {w.label}</li>)}
                  </ul>
                )}
              </li>
            ))}
          </ul>

          {!d.allowed && (
            <div className="space-y-1">
              <p className="text-white/70">{d.locked}</p>
              <StatzSample what="Sequences" />
            </div>
          )}

          {canCompose && !(full && !editing) && (
            <div className="space-y-2 rounded-lg border border-white/10 p-2">
              <p className="font-semibold text-white/80">{editing ? "Edit the sequence" : "New sequence"}</p>
              <div className="flex flex-wrap items-center gap-2">
                <input className={`${input} min-w-0 flex-1`} aria-label="Sequence name" placeholder="Name — e.g. Welcome" maxLength={60}
                  value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
                <span className="text-white/60">When</span>
                <span className="rounded-lg border border-white/15 px-2 py-1">{d.triggers[0]?.label}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {d.channels.map((c) => (
                  <label key={c.key} className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2 ${f.channels.includes(c.key) ? "border-mcz-cyan/60" : "border-white/10"}`}>
                    <input type="checkbox" className="mt-0.5" checked={f.channels.includes(c.key)} onChange={() => setF({ ...f, channels: toggleChannel(f.channels, c.key) })} />
                    <span><b>{c.label}</b><span className="block text-white/60">{c.what}</span></span>
                  </label>
                ))}
              </div>
              {f.channels.includes("email") && !d.email_ready && <p className="text-mcz-ember">Email isn't switched on for the platform yet, so no email will go.</p>}

              {f.steps.map((s, i) => (
                <div key={i} className="space-y-1 rounded-lg bg-white/5 p-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <b>Step {i + 1}</b>
                    <label className="flex items-center gap-1 text-white/70">
                      <input aria-label={`Step ${i + 1} days after they follow`} type="number" min="0" max={d.max_day} className="neon-input !w-16 !py-1 text-xs"
                        value={s.day} onChange={(e) => setF({ ...f, steps: setStep(f.steps, i, { day: e.target.value }) })} />
                      <span>{dayLabel(s.day)}</span>
                    </label>
                    {f.steps.length > 1 && (
                      <button className="re-link ml-auto text-mcz-ember" onClick={() => setF({ ...f, steps: removeStep(f.steps, i) })}>Remove step</button>
                    )}
                  </div>
                  <input className={`${input} w-full font-semibold`} aria-label={`Step ${i + 1} subject`} placeholder="Subject" maxLength={160}
                    value={s.subject} onChange={(e) => setF({ ...f, steps: setStep(f.steps, i, { subject: e.target.value }) })} />
                  <textarea className="neon-input min-h-20 w-full text-xs" aria-label={`Step ${i + 1} words`} placeholder="What do you want them to know?"
                    value={s.body} onChange={(e) => setF({ ...f, steps: setStep(f.steps, i, { body: e.target.value }) })} />
                </div>
              ))}
              {f.steps.length < d.max_steps && (
                <button className="re-btn !w-auto px-2 py-1" onClick={() => setF({ ...f, steps: addStep(f.steps, d.max_steps, d.max_day) })}>
                  <Plus size={12} className="inline" /> Add a step ({f.steps.length} of {d.max_steps})
                </button>
              )}

              {err && <p role="alert" className="text-mcz-ember">{err}</p>}
              <div className="flex flex-wrap items-center gap-2">
                <button className="re-btn re-btn-primary !w-auto px-3 py-1 text-xs" disabled={busy || !!why} onClick={save}>
                  {busy ? <Loader2 size={12} className="inline animate-spin" /> : null} {editing ? "Save changes" : "Save the sequence"} · free
                </button>
                <button className="re-btn !w-auto px-3 py-1 text-xs" disabled={busy || !!why} onClick={preview}><Eye size={12} className="inline" /> Preview</button>
                {editing && <button className="re-link" onClick={reset}>Cancel</button>}
                {why && <span className="text-white/50">{why}</span>}
              </div>
              {!editing && <p className="text-[11px] text-white/50">It saves turned off. Turn it on with ▶ — it reaches only people who follow you after that.</p>}
              {prev && (
                <div className="space-y-1 rounded-lg border border-mcz-cyan/30 bg-black/40 p-2">
                  <p className="font-semibold text-white/80">Exactly what each step sends</p>
                  {prev.map((p) => (
                    <div key={p.step}>
                      <p className="text-white/50">Step {p.step} · {dayLabel(p.day)}</p>
                      {p.message && <p className="whitespace-pre-wrap rounded-lg bg-white/5 p-2 text-white/75">{p.message}</p>}
                      {p.email && <p className="whitespace-pre-wrap rounded-lg bg-white/5 p-2 text-white/75">Email “{p.email.subject}”{"\n"}{p.email.text}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {canCompose && full && !editing && <p className="text-white/55">You have {d.max} sequences. Delete one to make another.</p>}
          {!canCompose || (!editing && full) ? (err && <p role="alert" className="text-mcz-ember">{err}</p>) : null}
        </div>
      )}
    </section>
  );
}
