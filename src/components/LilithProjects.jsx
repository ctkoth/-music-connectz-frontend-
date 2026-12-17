// Lilith projects: a name for a group of tasks. A container only: it pays nothing and finishing its tasks does not
// finish it. Counts, the plan's number, the note and every refusal are the server's (`board.projects`).
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { api } from "../api.js";
import { areaBody, areaOfTaskBody, areaHint, headingBody, headingHint, moveBody, projectBody, projectCounts, projectHint, projectLabel } from "../lilithTasks.js";

// The filter strip above the list, with the manager folded under it.
export function ProjectBar({ projects, value, onPick, onChanged }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [area, setArea] = useState("");
  const rows = projects?.projects || [];
  const areas = projects?.areas || [];
  if (!projects) return null;
  async function run(path, opts) {
    try { const out = await api(path, opts); setErr(""); onChanged(); return out; }
    catch (e) { setErr(e.message || "That didn't go through."); return null; }
  }
  async function add(e) {
    e.preventDefault();
    if (!name.trim()) return;
    if (await run("/api/economy/lilith/projects/", { method: "POST", body: { name } })) setName("");
  }
  async function addArea(e) {
    e.preventDefault();
    if (!area.trim()) return;
    if (await run("/api/economy/lilith/areas/", { method: "POST", body: { name: area } })) setArea("");
  }
  const chip = (key, label) => (
    <button key={key} type="button" onClick={() => onPick(key)}
            className={`pill !text-[11px] ${String(value) === String(key) ? "!border-mcz-cyan" : ""}`}>{label}</button>
  );
  return (
    <div className="space-y-2" data-tour="lilith-projects">
      <div className="flex flex-wrap items-center gap-1.5">
        {chip("", "All projects")}
        {rows.filter((p) => !p.done).map((p) => chip(String(p.id), projectLabel(p, projects.areas)))}
        {rows.length > 0 && chip("none", "No project")}
        {areas.map((a) => chip(`area:${a.id}`, `🗂 ${a.name}`))}
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
                className="ml-auto text-[11px] text-white/55 hover:text-white">{open ? "Close" : "Manage projects"}</button>
      </div>
      {open && (
        <div className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-3 text-[12px]">
          <p className="text-[11px] text-white/45">Free. {projects.note} {projectHint(projects)}</p>
          <ul className="space-y-1">
            {rows.map((p) => {
              const openIds = rows.filter((x) => !x.done).map((x) => x.id);
              const k = openIds.indexOf(p.id);
              return (
              <li key={p.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-white/10 px-2 py-1.5">
                {!p.done && (<>
                <button type="button" aria-label={`Move project ${p.name} up`} disabled={k === 0} className="text-white/60 hover:text-white disabled:opacity-25"
                        onClick={() => run(`/api/economy/lilith/projects/${p.id}/`, { method: "PATCH", body: moveBody("up") })}>▲</button>
                <button type="button" aria-label={`Move project ${p.name} down`} disabled={k === openIds.length - 1} className="text-white/60 hover:text-white disabled:opacity-25"
                        onClick={() => run(`/api/economy/lilith/projects/${p.id}/`, { method: "PATCH", body: moveBody("down") })}>▼</button>
                </>)}
                <span className={`min-w-0 flex-1 break-words ${p.done ? "text-white/45 line-through" : ""}`}>{p.name}</span>
                <span className="text-[11px] text-white/55">{projectCounts(p)}</span>
                <button type="button" className="text-[11px] text-white/70 hover:text-white"
                        onClick={() => run(`/api/economy/lilith/projects/${p.id}/`, { method: "PATCH", body: { done: !p.done } })}>
                  {p.done ? "Reopen" : "Finish"}
                </button>
                <button type="button" aria-label={`Delete ${p.name}`} className="text-white/30 hover:text-mcz-ember"
                        onClick={() => window.confirm(`Delete "${p.name}"? Its ${p.tasks_total} tasks stay where they are.`) &&
                          run(`/api/economy/lilith/projects/${p.id}/`, { method: "DELETE" })}><Trash2 size={12} /></button>
                {areas.length > 0 && (
                  <select aria-label={`Area of ${p.name}`} data-nomemo="true" value={p.area || ""} className="neon-input !w-40 !py-1 text-[11px]"
                          onChange={(e) => run(`/api/economy/lilith/projects/${p.id}/`, { method: "PATCH", body: areaBody(e.target.value) })}>
                    <option value="">No area</option>
                    {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                )}
                <Headings project={p} run={run} />
              </li>
              );
            })}
          </ul>
          <form onSubmit={add} className="flex gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="New project" aria-label="New project name" className="neon-input flex-1" />
            <button className="pill !text-[11px]">Make it</button>
          </form>
          <div className="space-y-1 border-t border-white/10 pt-2" data-tour="lilith-areas">
            {areas.map((a, i) => (
              <div key={a.id} className="flex flex-wrap items-center gap-2 text-[11px]">
                <button type="button" aria-label={`Move area ${a.name} up`} disabled={i === 0} className="text-white/60 hover:text-white disabled:opacity-25"
                        onClick={() => run(`/api/economy/lilith/areas/${a.id}/`, { method: "PATCH", body: moveBody("up") })}>▲</button>
                <button type="button" aria-label={`Move area ${a.name} down`} disabled={i === areas.length - 1} className="text-white/60 hover:text-white disabled:opacity-25"
                        onClick={() => run(`/api/economy/lilith/areas/${a.id}/`, { method: "PATCH", body: moveBody("down") })}>▼</button>
                <span className="min-w-0 flex-1 break-words text-white/75">◧ {a.name}</span>
                <button type="button" className="text-white/60 hover:text-white"
                        onClick={() => { const n = window.prompt("Rename area", a.name); if (n && n.trim() && n !== a.name) run(`/api/economy/lilith/areas/${a.id}/`, { method: "PATCH", body: { name: n } }); }}>Rename</button>
                <button type="button" aria-label={`Delete area ${a.name}`} className="text-white/30 hover:text-mcz-ember"
                        onClick={() => window.confirm(`Delete the area "${a.name}"? Its projects and tasks stay.`) &&
                          run(`/api/economy/lilith/areas/${a.id}/`, { method: "DELETE" })}><Trash2 size={11} /></button>
              </div>
            ))}
            <form onSubmit={addArea} className="flex gap-2">
              <input value={area} onChange={(e) => setArea(e.target.value)} maxLength={60} placeholder="New area (Work, Health…)" aria-label="New area name" className="neon-input flex-1 !py-1 text-[11px]" />
              <button className="pill !text-[11px]">Add area</button>
            </form>
            <p className="text-[10px] text-white/40">Free. {projects.areas_note} {areaHint(projects)}</p>
          </div>
          {err && <p className="text-[11px] text-mcz-ember">{err}</p>}
        </div>
      )}
    </div>
  );
}

// A project's headings: add, rename and delete, inside its row in the manager.
function Headings({ project, run }) {
  const [name, setName] = useState("");
  const list = project.headings || [];
  async function add(e) {
    e.preventDefault();
    if (!name.trim()) return;
    if (await run(`/api/economy/lilith/projects/${project.id}/headings/`, { method: "POST", body: { name } })) setName("");
  }
  return (
    <div className="w-full space-y-1 pl-3" data-tour="lilith-headings">
      {list.map((h, i) => (
        <div key={h.id} className="flex flex-wrap items-center gap-2 text-[11px]">
          <button type="button" aria-label={`Move heading ${h.name} up`} disabled={i === 0} className="text-white/60 hover:text-white disabled:opacity-25"
                  onClick={() => run(`/api/economy/lilith/headings/${h.id}/`, { method: "PATCH", body: moveBody("up") })}>▲</button>
          <button type="button" aria-label={`Move heading ${h.name} down`} disabled={i === list.length - 1} className="text-white/60 hover:text-white disabled:opacity-25"
                  onClick={() => run(`/api/economy/lilith/headings/${h.id}/`, { method: "PATCH", body: moveBody("down") })}>▼</button>
          <span className="min-w-0 flex-1 break-words text-white/75">§ {h.name}</span>
          <span className="text-white/45">{projectCounts(h)}</span>
          <button type="button" className="text-white/60 hover:text-white"
                  onClick={() => { const n = window.prompt("Rename heading", h.name); if (n && n.trim() && n !== h.name) run(`/api/economy/lilith/headings/${h.id}/`, { method: "PATCH", body: { name: n } }); }}>Rename</button>
          <button type="button" aria-label={`Delete heading ${h.name}`} className="text-white/30 hover:text-mcz-ember"
                  onClick={() => window.confirm(`Delete the heading "${h.name}"? Its ${h.tasks_total} tasks stay in the project.`) &&
                    run(`/api/economy/lilith/headings/${h.id}/`, { method: "DELETE" })}><Trash2 size={11} /></button>
        </div>
      ))}
      <form onSubmit={add} className="flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="New heading" aria-label={`New heading in ${project.name}`} className="neon-input flex-1 !py-1 text-[11px]" />
        <button className="pill !text-[11px]">Add heading</button>
      </form>
      <p className="text-[10px] text-white/40">Free. {project.headings_note} {headingHint(project)}</p>
    </div>
  );
}

// Which project a task is in, on the task panel.
export function ProjectField({ task, projects, onSaved }) {
  const [err, setErr] = useState("");
  const rows = (projects?.projects || []).filter((p) => !p.done || p.id === task.project);
  if (!rows.length) return null;
  async function pick(v) {
    try {
      const out = await api(`/api/economy/lilith/tasks/${task.id}/`, { method: "PATCH", body: projectBody(v) });
      setErr(""); onSaved(out);
    } catch (e) { setErr(e.message || "That didn't save."); }
  }
  const current = rows.find((p) => p.id === task.project);
  const heads = current?.headings || [];
  async function pickHeading(v) {
    try {
      const out = await api(`/api/economy/lilith/tasks/${task.id}/`, { method: "PATCH", body: headingBody(v) });
      setErr(""); onSaved(out);
    } catch (e) { setErr(e.message || "That didn't save."); }
  }
  return (
    <div className="space-y-1" data-tour="lilith-project">
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-white/60" htmlFor={`proj-${task.id}`}>Project</label>
        <select id={`proj-${task.id}`} data-nomemo="true" value={task.project || ""} className="neon-input !w-52"
                onChange={(e) => pick(e.target.value)}>
          <option value="">None</option>
          {rows.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {heads.length > 0 && (
          <>
            <label className="text-white/60" htmlFor={`head-${task.id}`}>Heading</label>
            <select id={`head-${task.id}`} data-nomemo="true" value={task.heading || ""} className="neon-input !w-44"
                    onChange={(e) => pickHeading(e.target.value)}>
              <option value="">None</option>
              {heads.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
          </>
        )}
      </div>
      {err && <p className="text-[11px] text-mcz-ember">{err}</p>}
    </div>
  );
}

// Wave 11: put a task straight in an area. Only a task with no project takes one; a project's task reads the project's.
export function AreaField({ task, projects, onSaved }) {
  const [err, setErr] = useState("");
  const areas = projects?.areas || [];
  if (!areas.length) return null;
  if (task.project) {
    return <p className="text-[11px] text-white/50" data-tour="lilith-task-area">
      {task.area_name ? `In the area ${task.area_name}, through its project.` : "Its project is in no area."}</p>;
  }
  async function pick(v) {
    try {
      const out = await api(`/api/economy/lilith/tasks/${task.id}/`, { method: "PATCH", body: areaOfTaskBody(v) });
      setErr(""); onSaved(out);
    } catch (e) { setErr(e.message || "That didn't save."); }
  }
  return (
    <div className="flex flex-wrap items-center gap-2" data-tour="lilith-task-area">
      <label className="text-white/60" htmlFor={`tarea-${task.id}`}>Area</label>
      <select id={`tarea-${task.id}`} data-nomemo="true" value={task.area || ""} className="neon-input !w-52" onChange={(e) => pick(e.target.value)}>
        <option value="">None</option>
        {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select>
      <span className="text-[11px] text-white/45">Free. A label only; it pays nothing.</span>
      {err && <span className="text-[11px] text-mcz-ember">{err}</span>}
    </div>
  );
}
