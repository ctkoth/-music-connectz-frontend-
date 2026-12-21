// BodieZ: the days you finished a workout, month by month. Counts of what was logged, never a verdict.
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "../api.js";
import { dayLabel, monthGrid, monthTitle } from "../bodiezNotes.js";

const WEEK = ["M", "T", "W", "T", "F", "S", "S"];

export default function BodiezCalendar({ onPickDay, activeDay = "" }) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState("");
  const [cal, setCal] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!open) return undefined;
    let live = true;
    api(`/api/economy/bodiez/calendar/${month ? `?month=${month}` : ""}`)
      .then((r) => { if (live) { setCal(r); setErr(""); } })
      .catch((e) => { if (live) setErr(e.message || "The calendar didn't load."); });
    return () => { live = false; };
  }, [open, month]);
  const rows = monthGrid(cal);
  return (
    <details className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs" data-tour="bodiez-calendar"
             onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer font-semibold">📅 Calendar of days you trained · free</summary>
      {err && <p role="alert" className="mt-2 text-mcz-ember">{err}</p>}
      {open && !cal && !err && <p className="mt-2 text-white/50">Loading…</p>}
      {cal && (
        <div className="mt-2 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button className="pill !px-2 disabled:opacity-30" disabled={!cal.prev} onClick={() => setMonth(cal.prev)} aria-label="Previous month with workouts"><ChevronLeft size={13} /></button>
            <div className="text-center">
              <p className="text-sm font-bold">{monthTitle(cal.month)}</p>
              <p className="text-[11px] text-white/55">{cal.sessions} session{cal.sessions === 1 ? "" : "s"} on {cal.days_trained} day{cal.days_trained === 1 ? "" : "s"}</p>
            </div>
            <button className="pill !px-2 disabled:opacity-30" disabled={!cal.next} onClick={() => setMonth(cal.next)} aria-label="Next month with workouts"><ChevronRight size={13} /></button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-white/40">{WEEK.map((w, i) => <span key={i}>{w}</span>)}</div>
          <div className="grid grid-cols-7 gap-1">
            {rows.flat().map((c, i) => !c ? <span key={i} /> : (
              <button key={c.day} type="button" disabled={!c.sessions} onClick={() => onPickDay?.(c.day)}
                      title={c.sessions ? `${dayLabel(c)} — show it in the list` : dayLabel(c)} aria-label={dayLabel(c)}
                      className={`relative flex h-9 items-center justify-center rounded-lg border text-[12px] disabled:cursor-default ${
                        c.sessions ? "border-emerald-400/50 bg-emerald-500/15 font-bold text-white" : "border-white/[0.06] text-white/50"} ${activeDay === c.day ? "ring-1 ring-mcz-cyan" : ""}`}>
                {c.n}
                {c.sessions > 1 && <span className="absolute bottom-0.5 right-1 text-[8px] text-emerald-300">{c.sessions}</span>}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-white/45">{cal.note} Press a marked day to list its workouts below. The arrows jump to the nearest month that has one.</p>
        </div>
      )}
    </details>
  );
}
