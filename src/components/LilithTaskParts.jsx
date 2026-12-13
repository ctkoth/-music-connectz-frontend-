// A task's due date and its checklist. Both show how far along a thing is and neither pays anything: the
// server says so (`due_note`, `checklist_note` live in lilith_checklist.py) and so does the line on each.
// Every ceiling is the server's: a refused line shows its sentence unreworded.
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { dueBody, dueText, lineHint } from "../lilithTasks.js";

export function DueField({ task, onSaved }) {
  const [err, setErr] = useState("");
  const shown = dueText(task);
  async function save(value) {
    try {
      const out = await api(`/api/economy/lilith/tasks/${task.id}/`, { method: "PATCH", body: dueBody(value) });
      setErr(""); onSaved(out);
    } catch (e) { setErr(e.message || "That date didn't save."); }
  }
  return (
    <div className="space-y-1" data-tour="lilith-due">
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-white/60" htmlFor={`due-${task.id}`}>Due</label>
        <input id={`due-${task.id}`} type="date" data-nomemo="true" defaultValue={task.due_day || ""}
               onChange={(e) => save(e.target.value)} className="neon-input !w-40" />
        {task.due_day && (
          <button type="button" onClick={() => save("")} className="text-[11px] text-white/55 hover:text-white">Clear</button>
        )}
        {shown && <span className={`text-[11px] ${shown.late ? "text-mcz-ember" : "text-white/60"}`}>{shown.text}</span>}
      </div>
      <p className="text-[11px] text-white/45">Free. A date shows what is late; it never pays anything or moves the task.</p>
      {err && <p className="text-[11px] text-mcz-ember">{err}</p>}
    </div>
  );
}

export function Checklist({ task, limit, onChange }) {
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const lines = task.checklist || [];
  async function run(path, opts) {
    try {
      const out = await api(path, opts);
      setErr(""); onChange(out); return out;
    } catch (e) { setErr(e.message || "That didn't go through."); return null; }
  }
  const base = `/api/economy/lilith/tasks/${task.id}/checklist/`;
  async function add(e) {
    e.preventDefault();
    if (!text.trim()) return;
    if (await run(base, { method: "POST", body: { text } })) setText("");
  }
  return (
    <div className="space-y-2" data-tour="lilith-checklist">
      <h4 className="text-[13px] font-semibold text-white">Checklist</h4>
      <ul className="space-y-1">
        {lines.map((c) => (
          <li key={c.id} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-[12px]">
            <input type="checkbox" checked={c.done} aria-label={`Done: ${c.text}`}
                   onChange={(e) => run(`${base}${c.id}/`, { method: "PATCH", body: { done: e.target.checked } })} />
            <span className={`min-w-0 flex-1 break-words ${c.done ? "text-white/45 line-through" : ""}`}>{c.text}</span>
            <button type="button" aria-label={`Remove: ${c.text}`} onClick={() => run(`${base}${c.id}/`, { method: "DELETE" })}
                    className="text-white/30 hover:text-mcz-ember"><Trash2 size={12} /></button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="flex items-center gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={140} placeholder="Add a step"
               aria-label="Add a checklist step" className="neon-input flex-1" />
        <button className="pill !text-[11px]" disabled={!text.trim()}><Plus size={12} /> Add · free</button>
      </form>
      <p className="text-[11px] text-white/45">
        {lineHint(task, limit)}{limit ? " · " : ""}Steps pay nothing, and finishing them doesn't tick the task — that's yours to press.
      </p>
      {err && <p className="text-[11px] text-mcz-ember">{err}</p>}
    </div>
  );
}
