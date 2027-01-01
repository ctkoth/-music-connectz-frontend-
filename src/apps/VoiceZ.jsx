import ReportAI from "../components/ReportAI.jsx";
import AiEnergy from "../components/AiEnergy.jsx";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import { goToSpot } from "../goto.js";
import { IN_SHELL } from "../standalone.js";
import { PROMPTZ } from "../resources.js";
import { IconImg } from "../IconImg.jsx";
import PersonalitieZ from "../PersonalitieZ.jsx";
import { voiceArt } from "../voiceArt.js";
import VoiceCard from "../components/VoiceCard.jsx";
import { blankForm, countAgainst, dialOption, formProblems, fromVoice, surfaceResult, toBody } from "../voicez.js";

// VoiceZ — the library of voices and which one each surface speaks in. Every
// number, cap, option and result sentence is the server's (/api/economy/voicez/).

function Chips({ dial, value, onChange, disabled }) {
  const opt = dialOption([dial], dial.key, value);
  return (
    <div>
      <p className="mb-1 text-[11px] text-white/50">{dial.label} — {dial.question}</p>
      <div className="flex flex-wrap gap-2">
        {dial.options.map((o) => (
          <button key={String(o.key)} type="button" disabled={disabled} aria-pressed={value === o.key}
            onClick={() => onChange(o.key)}
            className={`rounded-full border px-3 py-1 text-xs ${value === o.key ? "border-mcz-cyan bg-mcz-cyan/15 text-white" : "border-white/15 text-white/60"}`}>
            {o.label}
          </button>
        ))}
      </div>
      {opt && <p className="mt-1 text-[11px] text-white/55">{opt.result}</p>}
    </div>
  );
}

function Count({ text, cap }) {
  const c = countAgainst(text, cap);
  return <span className={`text-[11px] ${c.over ? "text-mcz-ember" : "text-white/50"}`}>{c.label}</span>;
}

export default function VoiceZ() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [form, setForm] = useState(null);      // {id?, ...fields}
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [sample, setSample] = useState(null);  // {for, text}

  const load = () => api("/api/economy/voicez/").then(setD).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  if (!d) return <p className="text-sm text-white/50">{err || "Loading VoiceZ…"}</p>;
  const can = d.limits.can_use_custom;
  const readOnly = !can;
  // Free: the four we made and the voices you write share four places (the server's rule, `limits.shared`). Paid plans have none.
  const shared = d.limits.shared;
  const noPlaceToPutBack = !!shared && shared.kept + shared.own >= shared.slots;

  async function pick(surface, choice) {
    setMsg("");
    try { setD(await api("/api/economy/voicez/", { method: "PATCH", body: { surface_voices: { [surface]: choice } } })); }
    catch (e) { setMsg(e.message); }
  }
  async function setMine(key, on) {
    setMsg("");
    const now = d.characters?.mine || [];
    const next = on ? [...now, key] : now.filter((k) => k !== key);
    try {
      const r = await api("/api/economy/voicez/", { method: "PATCH", body: { my_characters: next } });
      setD(r);
      if (r.reset_surfaces?.length) setMsg(`Taken out. ${r.reset_surfaces.length} place${r.reset_surfaces.length === 1 ? "" : "s"} that spoke in it went back to the default.`);
    } catch (e) { setMsg(e.message); }
  }
  async function save() {
    const problems = formProblems(form, d.caps);
    if (problems.length) { setMsg(problems[0]); return; }
    setBusy(true); setMsg("");
    try {
      const body = toBody(form);
      if (form.id) await api(`/api/economy/voicez/voices/${form.id}/`, { method: "PATCH", body });
      else await api("/api/economy/voicez/voices/", { method: "POST", body });
      setForm(null); await load();
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  }
  async function remove(v) {
    if (!window.confirm(`Delete the voice “${v.name || "this voice"}”? It can't be undone.`)) return;
    setMsg("");
    try { const r = await api(`/api/economy/voicez/voices/${v.id}/`, { method: "DELETE" }); setMsg(r.detail); await load(); }
    catch (e) { setMsg(e.message); }
  }
  async function test(voice, key) {
    setBusy(true); setMsg(""); setSample(null);
    try { const r = await api("/api/economy/voicez/preview/", { method: "POST", body: { voice }, timeoutMs: 45000 }); setSample({ for: key, ...r }); load(); }
    catch (e) { setMsg(e.message); }
    setBusy(false);
  }
  const price = (
    <span className="text-[11px]">
      {d.free_today
        ? <span className="text-emerald-300">Free today <span className="text-white/60">— uses 1 of your {d.daily_remaining} free PromptZ left</span></span>
        : <span className="text-mcz-ember">−{d.preview_cost_cents} {PROMPTZ}</span>} <AiEnergy />
      <span className="text-white/55"> · A reply that fails isn't charged.</span>
    </span>
  );
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setSpec = (k, v) => setForm((f) => ({ ...f, spec: { ...f.spec, [k]: v } }));

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-4">
        <IconImg icon="voicez.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon sm:h-24 sm:w-24" />
        <div>
          <h2 className="sr-only">VoiceZ</h2>
          <p className="text-sm text-white/60">A voice changes how things are worded. It never changes a score, a price or a rule.</p>
        </div>
      </header>
      {msg && <p role="alert" className="text-sm text-mcz-ember">{msg}</p>}

      {d.characters?.all?.length > 0 && (
        <section className="neon-frame space-y-2 p-4" data-tour="voicez-characters">
          <h3 className="font-semibold">Your voices from us</h3>
          <p className="text-[11px] text-white/60">{d.characters.note}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {d.characters.all.map((c) => {
              const on = d.characters.mine.includes(c.key);
              return (
                <label key={c.key} className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2 text-sm ${on ? "border-mcz-cyan bg-mcz-cyan/10" : "border-white/15"}`}>
                  <input type="checkbox" className="mt-1" checked={on} disabled={!on && noPlaceToPutBack}
                    title={!on && noPlaceToPutBack ? "No place free: delete one of your own voices first." : undefined}
                    onChange={(e) => setMine(c.key, e.target.checked)} />
                  {voiceArt(c.key) && <img src={voiceArt(c.key)} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-lg object-cover" />}
                  <span className="min-w-0"><b>{c.emoji ? `${c.emoji} ` : ""}{c.label}</b>{c.type && <span className="ml-1 text-[11px] text-white/55">({c.type})</span>}<span className="block text-[11px] text-white/60">{c.desc}</span></span>
                </label>
              );
            })}
          </div>
          {shared && <p className="text-[11px] text-mcz-gold">{d.limits.shared_note} You hold {shared.kept} of ours and {shared.own} of yours, so {shared.room} {shared.room === 1 ? "place is" : "places are"} free.</p>}
          <p className="text-[11px] text-white/50">Voices you make yourself are below, and sit beside these wherever you pick one.</p>
        </section>
      )}

      <section className="neon-frame space-y-4 p-4" data-tour="voicez-surfaces">
        <h3 className="font-semibold">Where each voice speaks</h3>
        {d.surfaces.map((s) => (
          <div key={s.key} className="space-y-1">
            <label className="text-sm font-semibold text-white/80" htmlFor={`vz-${s.key}`}>{s.label}</label>
            <p className="text-[11px] text-white/60">{s.desc}</p>
            <select data-nomemo="true" id={`vz-${s.key}`} className="neon-input w-full" value={s.choice} onChange={(e) => pick(s.key, e.target.value)}>
              {s.options.map((o) => <option key={o.choice} value={o.choice}>{o.label}</option>)}
            </select>
            <p className="text-xs text-white/60">{surfaceResult(s, s.choice) || s.result}</p>
            {s.paused && <p className="text-[11px] text-mcz-gold">Your chosen voice is paused, so this follows your style.</p>}
          </div>
        ))}
      </section>

      <section className="neon-frame space-y-3 p-4">
        <h3 className="font-semibold">Your voices ({d.limits.used}{shared ? "" : ` / ${d.limits.voices == null ? "unlimited" : d.limits.voices}`})</h3>
        {d.custom_paused && <p className="text-sm text-mcz-gold">Your {d.voices.length} voice{d.voices.length === 1 ? " is" : "s are"} paused, not deleted.</p>}
        {!d.voices.length && <p className="text-xs text-white/50">None yet. Make one below.</p>}
        {d.voices.map((v) => (
          <div key={v.id} className="rounded-lg border border-white/10 p-3">
            <p className="font-semibold">{v.name} <span className="text-[11px] font-normal text-white/60">{v.summary}</span></p>
            {v.used_by.length > 0 && <p className="text-[11px] text-white/60">Speaking on: {v.used_by.join(", ")}. Deleting it sends those back to your style.</p>}
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {can && <button className="re-btn !w-auto px-3" onClick={() => setForm({ id: v.id, ...fromVoice(v) })}>Edit</button>}
              <button className="re-btn !w-auto px-3" onClick={() => remove(v)}>Delete</button>
              {can && <><button className="re-btn !w-auto px-3" disabled={busy} onClick={() => test(`custom:${v.id}`, v.id)}>Test it</button>{price}</>}
            </div>
            {sample?.for === v.id && <SampleBox s={sample} />}
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-white/55">Built-in voices — test one:</span>
          {d.presets.map((p) => <button key={p.key} className="re-btn !w-auto px-3" disabled={busy} onClick={() => test(`preset:${p.key}`, p.key)}>{p.label}</button>)}
          {price}
        </div>
        {d.presets.map((p) => sample?.for === p.key && <SampleBox key={p.key} s={sample} />)}
      </section>

      <section className="neon-frame space-y-4 p-4">
        <h3 className="font-semibold">Make a voice</h3>
        {shared && (
          <p className="text-sm text-white/70">
            {d.limits.shared_note} Premium keeps all four of ours and adds {d.limits.premium_voices ?? "more"} of your own, StatZ {d.limits.statz_voices == null ? "unlimited" : d.limits.statz_voices}.{" "}
            {!IN_SHELL && <button className="re-link" onClick={() => goToSpot("membershipz", "membershipz-plans")}>See plans</button>}
          </p>
        )}
        {shared && !d.limits.can_make && !d.custom_paused && <p role="status" className="text-sm text-mcz-gold">{d.limits.give_up} <span className="text-white/60">Untick one of the four above, then write yours here.</span></p>}
        {!form && !readOnly && <button className="re-btn !w-auto px-4" disabled={!d.limits.can_make}
          onClick={() => setForm({ ...blankForm(d.dials) })}>{d.limits.can_make ? (shared ? "New voice (uses one of your four places)" : "New voice") : shared ? "No place free: leave one of ours out first" : `You hold ${d.limits.used} — delete one to make room`}</button>}
        {(form || (readOnly && !shared)) && (() => {
          const f = form || blankForm(d.dials);
          return (
            <fieldset disabled={readOnly} className="space-y-3">
              <label className="block text-sm">Name <Count text={f.name} cap={d.caps.name} />
                <input className="neon-input mt-1 w-full" value={f.name} onChange={(e) => set("name", e.target.value)} /></label>
              <label className="block text-sm">Who is talking? <Count text={f.bio} cap={d.caps.bio} />
                <span className="block text-[11px] text-white/60">A character, or you. Never a real person you aren't.</span>
                <textarea className="neon-input mt-1 min-h-20 w-full" value={f.bio} onChange={(e) => set("bio", e.target.value)} /></label>
              <PersonalitieZ value={f.personality} onChange={(c) => set("personality", c)} />
              {d.letter_styles && /[A-Z]/.test(f.personality || "") && (
                <ul className="space-y-0.5 text-[11px] text-white/60" aria-label="What these letters make the voice do">
                  <li className="text-white/60">The letters drive how this voice writes:</li>
                  {[...String(f.personality)].filter((x) => d.letter_styles[x]).map((x) => <li key={x}>• {d.letter_styles[x]}</li>)}
                </ul>
              )}
              {d.dials.map((dl, i) => (
                <div key={dl.key} className="space-y-3">
                  {dl.group_label && dl.group !== d.dials[i - 1]?.group && (
                    <h4 className="pt-2 text-sm font-semibold text-mcz-cyan">
                      {dl.group_label}
                      {dl.group !== "tone" && <span className="block text-[11px] font-normal text-white/55">Voice paradigm. Each rule is on or off, and off changes nothing.</span>}
                    </h4>
                  )}
                  <Chips dial={dl} value={f.spec[dl.key] ?? dl.default} onChange={(v) => setSpec(dl.key, v)} disabled={readOnly} />
                </div>
              ))}
              <label className="block text-sm">Signature phrases (one per line, up to {d.caps.phrases})
                <span className="block text-[11px] text-white/60">Used at most once per reply, never forced.</span>
                <textarea className="neon-input mt-1 w-full" value={f.phrases} onChange={(e) => set("phrases", e.target.value)} /></label>
              <label className="block text-sm">Words to avoid (one per line, up to {d.caps.avoid})
                <textarea className="neon-input mt-1 w-full" value={f.avoid} onChange={(e) => set("avoid", e.target.value)} /></label>
              <label className="block text-sm">Paste something you wrote <Count text={f.sample} cap={d.caps.sample} />
                <span className="block text-[11px] text-white/60">Used only to match tone. Private to you, and deleted with the voice.</span>
                <textarea className="neon-input mt-1 min-h-24 w-full" value={f.sample} onChange={(e) => set("sample", e.target.value)} /></label>
              {!readOnly && (
                <div className="flex flex-wrap items-center gap-3">
                  <button className="neon-btn-primary !w-auto px-5" disabled={busy} onClick={save}>{busy ? <Loader2 className="animate-spin" size={16} /> : null} Save</button>
                  <button className="re-btn !w-auto px-4" disabled={busy} onClick={() => test(toBody(f), "draft")}>Test it</button>{price}
                  <button className="text-xs text-white/50" onClick={() => setForm(null)}>Cancel</button>
                </div>
              )}
              {sample?.for === "draft" && <SampleBox s={sample} />}
            </fieldset>
          );
        })()}
      </section>

      <section className="space-y-2" data-tour="voicez-switches">
        <h3 className="font-semibold">How the app talks to you on screen</h3>
        <p className="text-xs text-white/50">Slang, emoji and explicit wording in the app's own screens. BookZ summaries follow them too.</p>
        <VoiceCard />
      </section>
    </div>
  );
}

function SampleBox({ s }) {
  return (
    <div className="mt-2 rounded-lg bg-white/5 p-3 text-sm text-white/80">
      <p>{s.text}</p>
      <p className="mt-1 text-[11px] text-white/55">{s.note} {s.free_prompt ? "Used a free PromptZ." : `Charged ${s.charged_cents} ${PROMPTZ}.`}</p>
      <ReportAI app="voicez" said={s.text} />
    </div>
  );
}
