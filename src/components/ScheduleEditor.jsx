import { useState } from "react";
import { X } from "lucide-react";
import {
  DAY_NAMES, MAX_TIMES, hourLabel, toggleDay, addTime, removeTime, timesLeft, describeSchedule,
} from "../habitSchedule.js";

/**
 * Days and times a habit reminds on. Controlled: the parent holds the lists and
 * saves them. Limits and the wording of the choice are the server's and
 * habitSchedule.js mirrors them only for the screen.
 */
export default function ScheduleEditor({ weekdays, times, onChange }) {
  const [pick, setPick] = useState(7);
  const days = Array.isArray(weekdays) ? weekdays : [];
  const list = Array.isArray(times) ? times : [];
  const every = days.length === 0;

  return (
    <div className="space-y-3">
      <div>
        <p className="text-[11px] uppercase tracking-widest text-white/55 mb-1">On which days?</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => onChange({ weekdays: [], times })}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${every ? "border-mcz-cyan bg-mcz-cyan/20 text-mcz-cyan" : "border-white/10 text-white/60"}`}>
            Every day
          </button>
          {DAY_NAMES.map((name, d) => (
            <button key={name} type="button" aria-pressed={days.includes(d)}
              onClick={() => onChange({ weekdays: toggleDay(days, d), times })}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${days.includes(d) ? "border-mcz-cyan bg-mcz-cyan/20 text-mcz-cyan" : "border-white/10 text-white/60"}`}>
              {name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[11px] uppercase tracking-widest text-white/55 mb-1">
          Reminder times <span className="normal-case tracking-normal text-white/45">· {timesLeft(list)} of {MAX_TIMES} left</span>
        </p>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {list.length === 0 && <span className="text-xs text-amber-300">Add at least one time.</span>}
          {list.map((h) => (
            <span key={h} className="inline-flex items-center gap-1 rounded-lg border border-mcz-cyan/40 bg-mcz-cyan/10 px-2 py-1 text-xs text-mcz-cyan">
              {hourLabel(h)}
              <button type="button" aria-label={`Remove the ${hourLabel(h)} reminder`}
                onClick={() => onChange({ weekdays: days, times: removeTime(list, h) })}
                className="text-white/60 hover:text-white">
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <select value={pick} onChange={(e) => setPick(Number(e.target.value))}
            className="neon-input flex-1 min-w-0 text-xs" data-nomemo="true" aria-label="Hour to add">
            {Array.from({ length: 24 }, (_, h) => (
              <option key={h} value={h}>{hourLabel(h)}</option>
            ))}
          </select>
          <button type="button" disabled={list.length >= MAX_TIMES || list.includes(pick)}
            onClick={() => onChange({ weekdays: days, times: addTime(list, pick) })}
            className="re-btn text-xs disabled:opacity-40">
            Add time
          </button>
        </div>
      </div>

      <p className="text-xs text-white/65">{describeSchedule(days, list)}.</p>
    </div>
  );
}
