// A task's due date and its checklist. Both show how far along a thing is and neither pays anything: the
// server says so (`due_note`, `checklist_note` live in lilith_checklist.py) and so does the line on each.
// Every ceiling is the server's: a refused line shows its sentence unreworded.
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { afterBody, dueBody, dueText, eveningBody, eveningText, hourBody, hourLabel, lineHint, remindBody, remindHint, remindText, snoozeBody, snoozeText, repeatBody, repeatHint, timesBody, untilBody, untilText, whenBody, whenText } from "../lilithTasks.js";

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

// When it starts and whether it repeats. Both cost nothing and pay nothing; the server states the rules
// (`when.note`, `when.repeat_note`) and every refusal, shown unreworded.
export function WhenField({ task, when, onSaved }) {
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const shown = whenText(task);
  async function patch(body) {
    try {
      const out = await api(`/api/economy/lilith/tasks/${task.id}/`, { method: "PATCH", body });
      setErr(""); setMsg(out.start_cleared || ""); onSaved(out);
    } catch (e) { setErr(e.message || "That didn't save."); }
  }
  const repeats = when?.repeats || [];
  return (
    <div className="space-y-2" data-tour="lilith-when">
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-white/60" htmlFor={`when-${task.id}`}>When</label>
        <input id={`when-${task.id}`} type="date" data-nomemo="true" defaultValue={task.start || ""}
               onChange={(e) => patch(whenBody(e.target.value))} className="neon-input !w-40" />
        {task.start && (
          <button type="button" onClick={() => patch(whenBody(""))} className="text-[11px] text-white/55 hover:text-white">Clear</button>
        )}
        {shown && <span className="text-[11px] text-white/60">{shown.text}</span>}
      </div>
      {when?.note && <p className="text-[11px] text-white/45">Free. {when.note}</p>}
      {task.source === "self" && !task.action && repeats.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-white/60" htmlFor={`rep-${task.id}`}>Repeat</label>
          <select id={`rep-${task.id}`} data-nomemo="true" value={task.repeat || ""} className="neon-input !w-44"
                  onChange={(e) => patch(repeatBody(e.target.value))}>
            <option value="">Never</option>
            {repeats.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
          </select>
          <span className="text-[11px] text-white/45">{repeatHint(when)}</span>
        </div>
      )}
      {task.source === "self" && !task.action && task.repeat && (
        <div className="space-y-1" data-tour="lilith-repeat-refine">
          <label className="flex items-start gap-2 text-white/70">
            <input type="checkbox" className="mt-0.5" checked={!!task.repeat_after}
                   onChange={(e) => patch(afterBody(e.target.checked))} />
            <span>Count the next one from the day I tick it, not from the schedule.</span>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-white/60" htmlFor={`until-${task.id}`}>Until</label>
            <input id={`until-${task.id}`} type="date" data-nomemo="true" defaultValue={task.repeat_until || ""}
                   key={`${task.id}-until-${task.repeat_until || ""}`}
                   onChange={(e) => patch(untilBody(e.target.value))} className="neon-input !w-40" />
            {task.repeat_until && (
              <button type="button" onClick={() => patch(untilBody(""))} className="text-[11px] text-white/55 hover:text-white">Clear</button>
            )}
            <label className="text-white/60" htmlFor={`times-${task.id}`}>or</label>
            <input id={`times-${task.id}`} type="number" min="1" max="365" inputMode="numeric" data-nomemo="true"
                   placeholder="times" defaultValue={task.repeat_times ?? ""}
                   key={`${task.id}-times-${task.repeat_times ?? ""}`}
                   onBlur={(e) => { if (String(task.repeat_times ?? "") !== e.target.value) patch(timesBody(e.target.value)); }}
                   className="neon-input !w-24" />
            {untilText(task) && <span className={`text-[11px] ${task.repeat_last ? "text-amber-300" : "text-white/60"}`}>{untilText(task)}</span>}
          </div>
          <p className="text-[11px] text-white/45">Free. An end date is the last day a copy may land on, a count is how many times in all; neither pays anything.</p>
        </div>
      )}
      {task.source === "self" && !task.action && when?.repeat_note && (
        <p className="text-[11px] text-white/45">Free. {when.repeat_note}</p>
      )}
      {msg && <p className="text-[11px] text-white/60">{msg}</p>}
      {err && <p className="text-[11px] text-mcz-ember">{err}</p>}
    </div>
  );
}

// A reminder on a task: which day it is about and the hour it goes, in the member's own time. It only tells.
// The modes, the plan's count, the note and every refusal are the server's (`when.reminds`, `remind_limit`).
export function RemindField({ task, when, onSaved }) {
  const [err, setErr] = useState("");
  const reminds = when?.reminds || [];
  const shown = remindText(task);
  if (!reminds.length) return null;
  async function patch(body) {
    try {
      const out = await api(`/api/economy/lilith/tasks/${task.id}/`, { method: "PATCH", body });
      setErr(""); onSaved(out);
    } catch (e) { setErr(e.message || "That reminder didn't save."); }
  }
  async function snooze(key) {
    try {
      const out = await api(`/api/economy/lilith/tasks/${task.id}/snooze/`, { method: "POST", body: snoozeBody(key) });
      setErr(""); onSaved(out);
    } catch (e) { setErr(e.message || "That snooze didn't save."); }
  }
  const snz = snoozeText(task);
  return (
    <div className="space-y-1" data-tour="lilith-remind">
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-white/60" htmlFor={`rem-${task.id}`}>Remind me</label>
        <select id={`rem-${task.id}`} data-nomemo="true" value={task.remind || ""} className="neon-input !w-60"
                onChange={(e) => patch(remindBody(e.target.value, task.remind_hour))}>
          <option value="">Never</option>
          {reminds.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
        </select>
        {task.remind && (
          <>
            <label className="sr-only" htmlFor={`remh-${task.id}`}>Hour</label>
            <select id={`remh-${task.id}`} data-nomemo="true" value={task.remind_hour ?? 9} className="neon-input !w-28"
                    onChange={(e) => patch(hourBody(e.target.value))}>
              {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
            </select>
          </>
        )}
        {shown && <span className={`text-[11px] ${shown.resting ? "text-amber-300" : "text-white/60"}`}>{shown.text}</span>}
      </div>
      {snz && (
        <div className="flex flex-wrap items-center gap-1.5" data-tour="lilith-snooze">
          <span className={`text-[11px] ${snz.snoozed ? "text-mcz-cyan" : "text-amber-300"}`}>{snz.text}</span>
          {(when?.snoozes || []).map((s) => (
            <button key={s.key} type="button" className="re-btn !w-auto px-2 py-0.5 text-[11px]" onClick={() => snooze(s.key)}>{s.label}</button>
          ))}
          {snz.snoozed && <button type="button" className="re-btn !w-auto px-2 py-0.5 text-[11px]" onClick={() => snooze("off")}>Cancel snooze</button>}
          <span className="basis-full text-[11px] text-white/45">Free. {when?.snooze_note}</span>
        </div>
      )}
      <p className="text-[11px] text-white/45">
        Free. {when?.remind_note} {remindHint(when)}
      </p>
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

// Wave 13: mark a Today task for the evening. The server refuses it anywhere else and says why.
export function EveningField({ task, onSaved }) {
  const [err, setErr] = useState("");
  const blocked = task.bucket !== "today" && !task.evening;
  async function toggle(on) {
    try {
      const out = await api(`/api/economy/lilith/tasks/${task.id}/`, { method: "PATCH", body: eveningBody(on) });
      setErr(""); onSaved(out);
    } catch (e) { setErr(e.message || "That didn't save."); }
  }
  return (
    <div className="space-y-1" data-tour="lilith-evening">
      <label className={`flex items-center gap-2 ${blocked ? "text-white/40" : ""}`}>
        <input type="checkbox" checked={!!task.evening} disabled={blocked} onChange={(e) => toggle(e.target.checked)} /> 🌙 This evening
      </label>
      <p className="text-[11px] text-white/55">{eveningText(task)}</p>
      {err && <p className="text-[11px] text-mcz-ember">{err}</p>}
    </div>
  );
}
