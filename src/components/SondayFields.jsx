import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { api } from "../api.js";
import { completeMention, mentionQuery, suggestPeople } from "../sondayFields.js";

// Sonday's own columns and the notes on a card. Everything that decides — the kinds, the
// options, who is on the board, how many fields the plan holds, who was told — is the
// server's; this draws it and sends a choice. Free: nothing is spent or earned.

const BASE = "/api/economy/sonday/";
const sel = "neon-input !py-1 text-xs";

export function FieldManager({ boardId, fields, quota, canEdit, onChanged }) {
  const [kinds, setKinds] = useState([]);
  const [maxOptions, setMaxOptions] = useState(12);
  const [note, setNote] = useState("");
  const [f, setF] = useState({ label: "", kind: "", options: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api(`${BASE}${boardId}/fields/`).then((d) => { setKinds(d.kinds || []); setMaxOptions(d.max_options || 12); setNote(d.note || ""); }).catch(() => {});
  }, [boardId]);

  const send = async (path, opts) => {
    setBusy(true); setErr("");
    try { await api(path, opts); onChanged(); return true; }
    catch (e) { setErr(e.message); return false; }
    finally { setBusy(false); }
  };
  const needs = kinds.find((k) => k.key === f.kind)?.needs;
  const full = quota && quota.left === 0;
  const body = { label: f.label, kind: f.kind, ...(needs === "options" ? { options: f.options.split(",").map((o) => o.trim()).filter(Boolean) } : {}) };

  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-3 text-xs" data-tour="sonday-fields">
      <p className="font-semibold">
        🧩 Your fields
        {quota && (
          <span className="ml-1 font-normal text-white/50">
            · <span className={quota.left === 0 ? "text-mcz-ember" : "text-emerald-300"}>{quota.used}{quota.per_tier != null ? ` of ${quota.per_tier}` : ""}</span> on this board's plan
            {quota.next_per_tier != null && quota.left === 0 ? ` · the next plan holds ${quota.next_per_tier}` : ""} · Free
          </span>
        )}
      </p>
      {fields.length === 0 && <p className="text-white/55">No fields yet. Add a column of your own — a cost, a stage, who's on it — and every card gets it.</p>}
      <ul className="space-y-1">
        {fields.map((x) => (
          <li key={x.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-black/40 p-2">
            <span className="min-w-0 flex-1 break-words">
              <b>{x.label}</b> <span className="text-white/50">· {kinds.find((k) => k.key === x.kind)?.label || x.kind}{x.options?.length ? ` · ${x.options.join(", ")}` : ""}</span>
            </span>
            {canEdit && (
              <span className="flex gap-1">
                <button className="re-btn !w-auto px-2 py-1" disabled={busy} onClick={() => {
                  const label = window.prompt("Rename the field", x.label);
                  if (label && label.trim()) send(`${BASE}${boardId}/fields/${x.id}/`, { method: "PATCH", body: { label } });
                }}>Rename</button>
                {x.kind === "select" && (
                  <button className="re-btn !w-auto px-2 py-1" disabled={busy} onClick={() => {
                    const o = window.prompt("Options, separated by commas (taking one away hides it on cards that have it)", x.options.join(", "));
                    if (o !== null) send(`${BASE}${boardId}/fields/${x.id}/`, { method: "PATCH", body: { options: o.split(",").map((s) => s.trim()).filter(Boolean) } });
                  }}>Options</button>
                )}
                <button className="re-btn !w-auto px-2 py-1 text-mcz-ember" disabled={busy} aria-label={`Delete field ${x.label}`}
                  onClick={() => window.confirm(`Delete “${x.label}” and its value on every card? It can't be undone.`) && send(`${BASE}${boardId}/fields/${x.id}/`, { method: "DELETE" })}>
                  <Trash2 size={12} />
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
      {canEdit && !full && (
        <div className="space-y-1 rounded-lg border border-white/10 p-2">
          <div className="flex flex-wrap items-center gap-1">
            <input className="neon-input flex-1 !py-1 text-xs" placeholder="Field name" aria-label="Field name" maxLength={60}
              value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} />
            <select aria-label="Kind" className={sel} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
              <option value="">what kind…</option>
              {kinds.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
            </select>
          </div>
          {needs === "options" && (
            <input className="neon-input w-full !py-1 text-xs" aria-label="Options" placeholder={`Options, separated by commas (up to ${maxOptions})`}
              value={f.options} onChange={(e) => setF({ ...f, options: e.target.value })} />
          )}
          <button className="re-btn re-btn-primary !w-auto px-3 py-1 text-xs" disabled={busy || !f.label.trim() || !f.kind || (needs === "options" && !f.options.trim())}
            onClick={async () => { if (await send(`${BASE}${boardId}/fields/`, { method: "POST", body })) setF({ label: "", kind: "", options: "" }); }}>
            {busy ? <Loader2 size={12} className="inline animate-spin" /> : <Plus size={12} className="inline" />} Add field · free
          </button>
        </div>
      )}
      {canEdit && full && <p className="text-white/55">This board's plan holds {quota.per_tier} fields. Every field it has stays; delete one to add another.</p>}
      {!canEdit && <p className="text-white/50">Only the owner and editors can change fields.</p>}
      {err && <p role="alert" className="text-mcz-ember">{err}</p>}
      {note && <p className="text-[10px] text-white/45">{note}</p>}
    </div>
  );
}

// One input per field inside the card editor. `draft` is {field id: value}, a person by username.
export function FieldInputs({ fields, people, draft, setDraft, canEdit }) {
  if (!fields?.length) return null;
  const set = (id, v) => setDraft({ ...draft, [id]: v });
  return (
    <div className="grid gap-2 sm:grid-cols-2" data-tour="sonday-card-fields">
      {fields.map((f) => {
        const v = draft[String(f.id)];
        return (
          <label key={f.id} className="text-[11px] text-white/50">{f.label}
            {f.kind === "text" && <input className="neon-input !py-1.5 text-sm" maxLength={200} disabled={!canEdit} value={v ?? ""} onChange={(e) => set(f.id, e.target.value)} />}
            {f.kind === "number" && <input type="number" inputMode="decimal" className="neon-input !py-1.5 text-sm" disabled={!canEdit} value={v ?? ""} onChange={(e) => set(f.id, e.target.value)} />}
            {f.kind === "date" && <input type="date" className="neon-input !py-1.5 text-sm" disabled={!canEdit} value={v ?? ""} onChange={(e) => set(f.id, e.target.value)} />}
            {f.kind === "select" && (
              <select className="neon-input !py-1.5 text-sm" disabled={!canEdit} value={v ?? ""} onChange={(e) => set(f.id, e.target.value)}>
                <option value="">—</option>
                {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            )}
            {f.kind === "person" && (
              <select className="neon-input !py-1.5 text-sm" disabled={!canEdit} value={v ?? ""} onChange={(e) => set(f.id, e.target.value)}>
                <option value="">—</option>
                {(people || []).map((p) => <option key={p} value={p}>@{p}</option>)}
              </select>
            )}
            {f.kind === "checkbox" && (
              <span className="mt-1 flex items-center gap-2 text-sm text-white/80">
                <input type="checkbox" disabled={!canEdit} checked={v === true} onChange={(e) => set(f.id, e.target.checked)} /> {v === true ? "Yes" : "No"}
              </span>
            )}
          </label>
        );
      })}
    </div>
  );
}

// The card's notes. @name tells that person if they are on the board — the server answers who
// was told and says the same sentence for everybody who could not be reached.
export function CardNotes({ cardId, canWrite: canWriteProp, onCount }) {
  const url = `${BASE}cards/${cardId}/comments/`;
  const [d, setD] = useState(null);
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => api(url).then((r) => { setD(r); onCount?.(r.comments.length); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [cardId]);
  if (!d) return err ? <p className="text-xs text-mcz-ember">{err}</p> : null;

  const canWrite = d.can_write && canWriteProp !== false;
  const suggestions = suggestPeople(d.people, mentionQuery(text));
  async function post() {
    setBusy(true); setErr(""); setResult(null);
    try {
      const r = await api(url, { method: "POST", body: { text } });
      setResult(r); setText(""); await load();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <div className="space-y-2 border-t border-white/10 pt-2" data-tour="sonday-notes">
      <p className="text-[11px] font-semibold text-white/70">Notes <span className="font-normal text-white/45">· {d.comments.length}</span></p>
      <ul className="space-y-1">
        {d.comments.map((c) => (
          <li key={c.id} className="rounded-lg border border-white/10 bg-black/40 p-2 text-xs">
            <p className="flex items-center justify-between gap-2 text-[10px] text-white/50">
              <span>@{c.user_display} · {new Date(c.created_at).toLocaleString()}</span>
              {(c.mine || d.can_delete_all) && (
                <button aria-label="Delete note" className="hover:text-mcz-ember"
                  onClick={async () => { if (window.confirm("Delete this note?")) { try { await api(`${url}${c.id}/`, { method: "DELETE" }); load(); } catch (e) { setErr(e.message); } } }}>
                  <X size={11} />
                </button>
              )}
            </p>
            <p className="mt-0.5 whitespace-pre-wrap break-words">{c.text}</p>
          </li>
        ))}
      </ul>
      {canWrite ? (
        <div className="space-y-1">
          <textarea className="neon-input min-h-16 w-full text-sm" placeholder="Write a note — @name tells them" value={text}
            maxLength={d.char_limit || undefined} onChange={(e) => setText(e.target.value)} aria-label="Note" />
          {suggestions.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {suggestions.map((p) => (
                <button key={p} className="re-btn !w-auto px-2 py-0.5 text-[11px]" onClick={() => setText(completeMention(text, p))}>@{p}</button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button className="re-btn re-btn-primary !w-auto px-3 py-1 text-xs" disabled={busy || !text.trim()} onClick={post}>
              {busy ? <Loader2 size={12} className="inline animate-spin" /> : null} Add note · free
            </button>
            {(d.people || []).length > 0 && mentionQuery(text) === null && (
              <span className="text-[11px] text-white/45">On this board: {d.people.map((p) => `@${p}`).join(" ")}</span>
            )}
          </div>
        </div>
      ) : <p className="text-[11px] text-white/50">Only the owner and editors can write on a card.</p>}
      {result && (result.told.length > 0 || result.not_told.length > 0) && (
        <div role="status" className="space-y-0.5 text-[11px]">
          {result.told.length > 0 && <p className="text-emerald-300">Told {result.told.map((p) => `@${p}`).join(", ")}.</p>}
          {result.not_told.map((s) => <p key={s} className="text-white/60">{s}</p>)}
        </div>
      )}
      {err && <p role="alert" className="text-xs text-mcz-ember">{err}</p>}
      <p className="text-[10px] text-white/45">{d.note}</p>
    </div>
  );
}
