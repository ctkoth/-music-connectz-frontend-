import { useEffect, useState } from "react";
import { Loader2, Clock } from "lucide-react";
import { api } from "../api.js";
import { describeSchedule, scheduleBody } from "../habitSchedule.js";
import ScheduleEditor from "./ScheduleEditor.jsx";

/**
 * The member's habits and when each one reminds them. A habit with no
 * reminder time can't be saved, and the editor says so before Save.
 */
export default function HabitSchedules() {
  const [habits, setHabits] = useState(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    let on = true;
    api("/api/economy/habits/list/")
      .then((d) => { if (on) setHabits(Array.isArray(d?.habits) ? d.habits : []); })
      .catch(() => { if (on) setFailed(true); });
    return () => { on = false; };
  }, []);

  function edit(h) {
    setOpen(h.id);
    setDraft({ weekdays: h.weekdays || [], times: h.reminder_times || [] });
    setNote("");
  }

  async function save(h) {
    setSaving(true);
    setNote("");
    try {
      const body = scheduleBody(draft.weekdays, draft.times);
      const d = await api(`/api/economy/habits/${h.id}/schedule/`, { method: "PATCH", body });
      setHabits((all) => all.map((x) => (x.id === h.id
        ? { ...x, weekdays: d.weekdays, reminder_times: d.reminder_times } : x)));
      setOpen(null);
    } catch (err) {
      setNote(err?.message || "That schedule wasn't saved. Nothing changed.");
    } finally {
      setSaving(false);
    }
  }

  if (failed) return null;
  if (habits === null) return <Loader2 className="animate-spin text-mcz-cyan" size={16} />;
  const daily = habits.filter((h) => h.frequency === "daily");
  if (!daily.length) return null;

  return (
    <section className="space-y-2" data-tour="habit-schedules">
      <p className="text-[11px] uppercase tracking-widest text-white/55 flex items-center gap-1.5">
        <Clock size={12} /> Habit reminders
      </p>
      {daily.map((h) => (
        <div key={h.id} className="rounded-lg border border-white/10 bg-white/[0.03] p-3 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm text-white truncate">{h.title}</p>
              <p className="text-xs text-white/60">{describeSchedule(h.weekdays, h.reminder_times)}</p>
            </div>
            {open !== h.id && (
              <button type="button" onClick={() => edit(h)} className="re-btn text-xs shrink-0">Change</button>
            )}
          </div>
          {open === h.id && draft && (
            <div className="space-y-3">
              <ScheduleEditor weekdays={draft.weekdays} times={draft.times} onChange={setDraft} />
              {note && <p className="text-xs text-red-300">{note}</p>}
              <div className="flex gap-2">
                <button type="button" onClick={() => setOpen(null)} className="flex-1 re-btn text-xs">Cancel</button>
                <button type="button" onClick={() => save(h)} disabled={saving || !draft.times.length}
                  className="flex-1 neon-btn-primary text-xs disabled:opacity-40">
                  {saving ? "Saving…" : "Save reminders · free"}
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
