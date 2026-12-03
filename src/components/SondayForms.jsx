import { useEffect, useState } from "react";
import { Check, Copy, Loader2, RotateCw, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { answersBody, firstMissing, formLink, leftLine, questionsBody, setQuestion, toggleTarget } from "../sondayForms.js";

// Sonday forms. A form is a link: whoever has it, signed in, answers a few questions and a card
// lands on the board. Everything that decides — what a question may fill, who can reach the link,
// the daily ceilings, the plan's count, the one sentence for a closed link — is the server's
// (sonday_forms.py). This draws it and sends a choice. Free: nothing is spent or earned.

const BASE = "/api/economy/sonday/";
const sel = "neon-input !py-1 text-xs";

function FormEditor({ d, form, onSave, onCancel, busy }) {
  const [title, setTitle] = useState(form?.title || "");
  const [intro, setIntro] = useState(form?.intro || "");
  const [column, setColumn] = useState(form?.column ? String(form.column) : "");
  const [qs, setQs] = useState(() => (form
    ? form.questions.map((q) => ({ target: q.target, label: q.label, required: q.required }))
    : [{ target: "title", label: "Title", required: true }, { target: "description", label: "Details", required: false }]));
  const has = (t) => qs.some((q) => q.target === t);
  const save = () => onSave({ title, intro, column_id: column || null, questions: questionsBody(qs) });

  return (
    <div className="space-y-2 rounded-lg border border-white/10 p-2">
      <label className="block">Name
        <input className="neon-input mt-0.5 !py-1 text-xs" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="Requests" />
      </label>
      <label className="block">What to tell people (optional)
        <input className="neon-input mt-0.5 !py-1 text-xs" value={intro} maxLength={500} onChange={(e) => setIntro(e.target.value)} />
      </label>
      <label className="block">Cards land in
        <select className={`${sel} mt-0.5`} value={column} onChange={(e) => setColumn(e.target.value)}>
          <option value="">the board's first column</option>
          {d.columns.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </label>
      <fieldset className="space-y-1">
        <legend className="font-semibold text-white/80">Questions</legend>
        {d.targets.map((t) => {
          const q = qs.find((x) => x.target === t.target);
          return (
            <div key={t.target} className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1">
                <input type="checkbox" checked={has(t.target)} disabled={t.target === "title"}
                  onChange={() => setQs(toggleTarget(qs, d.targets, t.target))} />
                <span className="text-white/70">{t.label}</span>
              </label>
              {q && (
                <>
                  <input aria-label={`Wording for ${t.label}`} className={`${sel} !w-40`} value={q.label} maxLength={80}
                    onChange={(e) => setQs(setQuestion(qs, t.target, { label: e.target.value }))} />
                  <label className="flex items-center gap-1 text-white/60">
                    <input type="checkbox" checked={q.required} disabled={t.target === "title"}
                      onChange={(e) => setQs(setQuestion(qs, t.target, { required: e.target.checked }))} />
                    {t.kind === "checkbox" ? "must be ticked" : "required"}
                  </label>
                </>
              )}
            </div>
          );
        })}
        <p className="text-[10px] text-white/45">The title is always asked. People on the board can't be a question, so a form never asks who is on it.</p>
      </fieldset>
      <div className="flex gap-2">
        <button className="re-btn re-btn-primary !w-auto px-3 py-1 text-xs" disabled={busy || !title.trim()} onClick={save}>
          {busy ? <Loader2 size={12} className="inline animate-spin" /> : null} Save form · free
        </button>
        {onCancel && <button className="re-btn !w-auto px-3 py-1 text-xs" onClick={onCancel}>Cancel</button>}
      </div>
    </div>
  );
}

function CopyLink({ token }) {
  const [done, setDone] = useState(false);
  const link = formLink(token, typeof window !== "undefined" ? window.location.origin : "");
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setDone(true); setTimeout(() => setDone(false), 2000); }
    catch { /* the box beside it can still be copied by hand */ }
  };
  return (
    <div className="flex items-center gap-1">
      <input readOnly aria-label="Form link" className={`${sel} min-w-0 flex-1`} value={link} onFocus={(e) => e.target.select()} />
      <button className="re-btn !w-auto px-2 py-1" onClick={copy} aria-label="Copy link">
        {done ? <Check size={12} /> : <Copy size={12} />}
      </button>
    </div>
  );
}

export function FormManager({ boardId, onChanged }) {
  const url = `${BASE}${boardId}/forms/`;
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);       // a form id, or "new"

  useEffect(() => { api(url).then(setD).catch((e) => setErr(e.message)); }, [url]);

  const send = async (path, opts) => {
    setBusy(true); setErr("");
    try { const r = await api(path, opts); setD(r); setEditing(null); onChanged?.(); return true; }
    catch (e) { setErr(e.message); return false; }
    finally { setBusy(false); }
  };

  if (!d) return err ? <p className="text-xs text-mcz-ember">{err}</p> : <p className="flex items-center gap-2 text-xs text-white/50"><Loader2 size={12} className="animate-spin" /> Loading forms…</p>;
  const q = d.quota;
  const full = q && q.left === 0;

  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-3 text-xs" data-tour="sonday-forms">
      <p className="font-semibold">
        📝 Forms
        {q && (
          <span className="ml-1 font-normal text-white/50">
            · <span className={full ? "text-mcz-ember" : "text-emerald-300"}>{q.used}{q.per_tier != null ? ` of ${q.per_tier}` : ""}</span> on this board's plan
            {q.next_per_tier != null && full ? ` · the next plan holds ${q.next_per_tier}` : ""} · Free
          </span>
        )}
      </p>
      {d.forms.length === 0 && <p className="text-white/55">No forms yet. A form is a link: whoever has it, signed in, fills it in and a card lands on this board.</p>}
      <ul className="space-y-2">
        {d.forms.map((f) => (
          <li key={f.id} className={`space-y-1 rounded-lg border border-white/10 bg-black/40 p-2 ${f.enabled ? "" : "opacity-70"}`}>
            {editing === f.id ? (
              <FormEditor d={d} form={f} busy={busy} onCancel={() => setEditing(null)}
                onSave={(body) => send(`${url}${f.id}/`, { method: "PATCH", body })} />
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <b className="min-w-0 flex-1 break-words">{f.title}</b>
                  <span className="text-[10px] text-white/50">
                    {f.enabled ? "On" : "Off"} · {f.answers_today} today · {f.answers_total} in all · lands in {f.column_label || "the first column"}
                  </span>
                </div>
                <p className="text-[10px] text-white/55">
                  Asks: {f.questions.map((x) => x.label + (x.required ? "*" : "")).join(", ")}
                  {f.questions_dropped > 0 && <span className="text-amber-300"> · {f.questions_dropped} question{f.questions_dropped === 1 ? "" : "s"} left off because that field was deleted</span>}
                </p>
                <CopyLink token={f.token} />
                <div className="flex flex-wrap gap-1">
                  <button className="re-btn !w-auto px-2 py-1" disabled={busy} onClick={() => setEditing(f.id)}>Edit</button>
                  <button className="re-btn !w-auto px-2 py-1" disabled={busy}
                    onClick={() => send(`${url}${f.id}/`, { method: "PATCH", body: { enabled: !f.enabled } })}>
                    {f.enabled ? "Turn off" : "Turn on"}
                  </button>
                  <button className="re-btn !w-auto px-2 py-1" disabled={busy} title="Makes a new link and switches the old one off"
                    onClick={() => window.confirm("Make a new link? The old one stops working straight away.") && send(`${url}${f.id}/`, { method: "PATCH", body: { rotate: true } })}>
                    <RotateCw size={12} className="inline" /> New link
                  </button>
                  <button className="re-btn !w-auto px-2 py-1 text-mcz-ember" disabled={busy} aria-label="Delete form"
                    onClick={() => window.confirm(`Delete “${f.title}”? The cards it already made stay.`) && send(`${url}${f.id}/`, { method: "DELETE" })}>
                    <Trash2 size={12} />
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>

      {editing === "new" && <FormEditor d={d} busy={busy} onCancel={() => setEditing(null)} onSave={(body) => send(url, { method: "POST", body })} />}
      {editing !== "new" && !full && (
        <button className="re-btn re-btn-primary !w-auto px-3 py-1 text-xs" onClick={() => setEditing("new")}>New form · free</button>
      )}
      {full && <p className="text-white/55">This board holds {q.per_tier} forms{q.next_per_tier != null ? `; the next plan holds ${q.next_per_tier}` : ""}. Delete one to add another — every form it has stays.</p>}

      {err && <p role="alert" className="text-mcz-ember">{err}</p>}
      <p className="text-[10px] text-white/45">{d.note} Each person can send {d.per_person_daily} through one form in 24 hours, and a form takes {d.per_form_daily} a day.</p>
    </div>
  );
}

// The page somebody lands on from a form link. It states, before Send, who gets it, where it
// lands, that it is free and that their username goes with it — the price and the audience first.
export function FormFill({ token, onClose }) {
  const url = `${BASE}forms/${token}/`;
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [closed, setClosed] = useState("");
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(null);

  useEffect(() => {
    api(url).then(setD).catch((e) => (e.status === 404 || /isn't taking/i.test(e.message) ? setClosed(e.message) : setErr(e.message)));
  }, [url]);

  const set = (t, v) => setDraft((x) => ({ ...x, [t]: v }));
  const missing = d ? firstMissing(d.questions, draft) : "";
  const blocked = d && (d.left_today <= 0 || d.full_today);

  const submit = async () => {
    setBusy(true); setErr("");
    try {
      const r = await api(url, { method: "POST", body: { answers: answersBody(d.questions, draft) } });
      setSent(r); setDraft({}); setD({ ...d, left_today: r.left_today });
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  if (closed) return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-4 text-sm">
      <p role="alert">{closed}</p>
      <button className="re-btn !w-auto px-3 py-1 text-xs" onClick={onClose}>Go to Sonday</button>
    </div>
  );
  if (!d) return err ? <p className="text-sm text-mcz-ember">{err}</p> : <p className="flex items-center gap-2 text-sm text-white/50"><Loader2 size={14} className="animate-spin" /> Opening the form…</p>;

  return (
    <div className="space-y-3 rounded-xl border border-white/10 bg-black/30 p-4" data-tour="sonday-form-fill">
      <div>
        <h3 className="text-xl font-bold [overflow-wrap:anywhere]">{d.title}</h3>
        <p className="text-[11px] text-white/55">For @{d.owner}'s board “{d.board}” · lands in {d.lands_in || "its first column"}</p>
        {d.intro && <p className="mt-1 text-sm text-white/80">{d.intro}</p>}
      </div>

      {sent ? (
        <div className="space-y-2" role="status">
          <p className="text-emerald-300">✓ {sent.note}</p>
          <div className="flex gap-2">
            {sent.left_today > 0 && <button className="re-btn !w-auto px-3 py-1 text-xs" onClick={() => setSent(null)}>Send another</button>}
            <button className="re-btn !w-auto px-3 py-1 text-xs" onClick={onClose}>Done</button>
          </div>
        </div>
      ) : (
        <>
          {d.questions.map((q) => (
            <label key={q.target} className="block text-sm">
              <span className="text-white/80">{q.label}{q.required && !q.must_tick ? <span className="text-mcz-ember"> *</span> : ""}</span>
              {q.kind === "longtext" ? (
                <textarea className="neon-input mt-0.5 min-h-[5rem]" value={draft[q.target] || ""} onChange={(e) => set(q.target, e.target.value)} />
              ) : q.kind === "select" ? (
                <select className="neon-input mt-0.5" value={draft[q.target] || ""} onChange={(e) => set(q.target, e.target.value)}>
                  <option value="">{q.required ? "pick one…" : "—"}</option>
                  {q.options.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              ) : q.kind === "checkbox" ? (
                <span className="mt-0.5 flex items-center gap-2">
                  <input type="checkbox" checked={draft[q.target] === true} onChange={(e) => set(q.target, e.target.checked)} />
                  <span className="text-xs text-white/60">{q.must_tick ? "required" : "yes"}</span>
                </span>
              ) : (
                <input className="neon-input mt-0.5" type={q.kind === "date" ? "date" : q.kind === "number" ? "number" : "text"}
                  value={draft[q.target] ?? ""} onChange={(e) => set(q.target, e.target.value)} />
              )}
            </label>
          ))}

          <div className="space-y-1">
            <button className="re-btn re-btn-primary" disabled={busy || !!missing || blocked} onClick={submit}>
              {busy ? <Loader2 size={14} className="mr-1 inline animate-spin" /> : null} Send it · free
            </button>
            <p className="text-[11px] text-white/55">{d.cost} {d.failed}</p>
            <p className="text-[11px] text-white/50">
              {d.full_today ? "This form has taken everything it can today — try again later." : leftLine(d.left_today, d.per_person_daily)}
              {missing && !blocked ? ` · ${missing}` : ""}
            </p>
          </div>
        </>
      )}
      {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
    </div>
  );
}
