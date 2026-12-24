// Clean ConnectZ, after a scan: where the space went, and what is allowed to go. cleanFilter.js does the counting; the member
// decides here before a single file is chosen.
import { useState } from "react";
import { AGES, KINDS } from "../cleanFilter.js";
import { human } from "../cleanPlan.js";

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

function Rows({ rows, total, on, onToggle, label, verb }) {
  return (
    <ul className="space-y-1">
      {rows.map((r) => {
        const picked = on.includes(r.key);
        return (
          <li key={r.key || "(loose)"}>
            <button aria-pressed={picked} onClick={() => onToggle(r.key)} title={verb(r, picked)}
              className={`relative w-full overflow-hidden rounded-lg border px-2.5 py-1.5 text-left text-[13px] ${picked ? "border-violet-300 bg-violet-500/25" : "border-white/10"}`}>
              <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-violet-400/20" style={{ width: `${pct(r.bytes, total)}%` }} />
              <span className="relative flex items-center justify-between gap-2">
                <span className="min-w-0 truncate">{label(r)}</span>
                <span className="shrink-0 text-white/65">{human(r.bytes)} · {r.n.toLocaleString()} file{r.n === 1 ? "" : "s"}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default function CleanSpace({ space, rules, onRules, safeCount, safeBytes, usedNote }) {
  const [all, setAll] = useState(false);
  const flip = (k, v) => onRules({ ...rules, [k]: rules[k].includes(v) ? rules[k].filter((x) => x !== v) : [...rules[k], v] });
  const folders = all ? space.folders : space.folders.slice(0, 8);
  return (
    <div className="space-y-3" data-tour="cleanconnectz-space">
      <details open className="rounded-[16px] border border-white/10 p-3">
        <summary className="cursor-pointer text-[14px] font-semibold">📊 What is taking the space</summary>
        <p className="mb-1.5 mt-2 text-[12px] text-white/65">Tap a kind to clean only that. None picked means every kind.</p>
        <Rows rows={space.kinds} total={space.total} on={rules.kinds} onToggle={(k) => flip("kinds", k)}
          label={(r) => `${KINDS[r.key].emoji} ${KINDS[r.key].label}`} verb={(r, p) => (p ? "Stop choosing only this kind" : "Clean only this kind")} />
        <p className="mb-1.5 mt-3 text-[12px] text-white/65">Tap a folder to keep it. Nothing in a kept folder can go.</p>
        <Rows rows={folders} total={space.total} on={rules.keep} onToggle={(k) => flip("keep", k)}
          label={(r) => `${rules.keep.includes(r.key) ? "🔒 Keeping" : "📁"} ${r.key || "Loose files"}`} verb={(r, p) => (p ? "Stop keeping this folder" : "Keep this folder")} />
        {space.folders.length > 8 && <button className="mt-1.5 text-[12px] text-violet-300 underline" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${space.folders.length} folders`}</button>}
      </details>
      <label className="flex flex-wrap items-center gap-2 text-[13px]">Only files
        <select data-nomemo="true" value={rules.days} onChange={(e) => onRules({ ...rules, days: Number(e.target.value) })} className="neon-input !w-auto !py-1 text-[13px]" title={usedNote}>
          {AGES.map(([d, l]) => <option key={d} value={d}>{l}</option>)}
        </select>
      </label>
      {safeCount > 0 && (
        <label className="flex items-start gap-2 rounded-[14px] border border-emerald-300/30 bg-emerald-400/10 p-2.5 text-[13px]">
          <input type="checkbox" className="mt-0.5" checked={rules.sessions} onChange={(e) => onRules({ ...rules, sessions: e.target.checked })} />
          <span><b>Keep my music sessions whole.</b> {safeCount.toLocaleString()} file{safeCount === 1 ? "" : "s"} ({human(safeBytes)}) sit with a session like an Ableton, FL Studio or Pro Tools project.
            {rules.sessions ? " None of them can go." : <span className="text-mcz-gold"> Off: deleting them can leave a project with missing sounds.</span>}</span>
        </label>
      )}
    </div>
  );
}
