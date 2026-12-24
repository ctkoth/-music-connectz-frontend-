import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { api } from "../api.js";
import { asList } from "../shape.js";
import { IconImg } from "../IconImg.jsx";
import { goToSpot } from "../goto.js";
import { onHandoff } from "../handoff.js";
import { saveText } from "../download.js";
import CalendarImport from "../components/CalendarImport.jsx";
import { dayFromHandoff, buildQuery, dayOf, gridDays, groupByDay, iso, timeOf, toggleSource, weekOf, shiftDay, rangeFor, eventBody, eventProblem, formFrom, repeatLine, skipBody, isOccurrenceForm, remindChoices, remindHint, remindLine, remindProblem, placeLine } from "../calendarz.js";

// CalendarZ: every date the platform already holds for you, read from the app that owns it. It decides nothing: what is on it,
// who an event involves, the birthday privacy rule and the search rule are the server's (calendarz.py). Free; pays nothing.
const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function CalendarZ() {
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [sources, setSources] = useState([]);       // none ticked = every kind
  const [q, setQ] = useState("");
  const [member, setMember] = useState("");
  const [group, setGroup] = useState("");
  const [pick, setPick] = useState(null);            // a day key, or null for the whole month
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [view, setView] = useState("month");       // month | week
  const [anchor, setAnchor] = useState(iso(new Date()));   // a day in the week being looked at
  const [form, setForm] = useState(null);             // an own event being made or edited
  const [msg, setMsg] = useState("");
  const [bump, setBump] = useState(0);
  const ticket = useRef(0);
  const [meta, setMeta] = useState(null);             // the server's repeat choices and note (an older server sends none: no repeat control)
  // Read again after every change, so "2 of 3 events with a reminder" is the count now and not the count at mount.
  useEffect(() => { api("/api/economy/calendarz/events/").then((d) => setMeta(d)).catch(() => {}); }, [bump]);

  useEffect(() => onHandoff("calendarz", (p) => {
    const d = dayFromHandoff(p);
    if (d) { setYm({ y: d.y, m: d.m }); setPick(d.key); setAnchor(d.key); }
  }), []);

  const days = useMemo(() => (view === "week" ? weekOf(anchor) : gridDays(ym.y, ym.m)), [ym, view, anchor]);
  useEffect(() => {
    const id = ++ticket.current;
    const t = setTimeout(() => {
      const { start, end } = rangeFor(view, ym, anchor);
      api(`/api/economy/calendarz/?${buildQuery({ start, end, sources, q, member, group })}`)
        .then((d) => { if (id === ticket.current) { setData(d); setErr(""); } })
        .catch((e) => { if (id === ticket.current) setErr(e.message || "Couldn't load your calendar."); });
    }, 300);
    return () => clearTimeout(t);
  }, [ym, sources, q, member, group, view, anchor, bump]);

  const events = asList(data?.events);
  const today = iso(now);
  const byDay = useMemo(() => groupByDay(events), [events]);
  const inView = (k) => (view === "week" ? days.some((d) => d.key === k) : k.slice(0, 7) === `${ym.y}-${String(ym.m + 1).padStart(2, "0")}`);
  const shown = pick ? { [pick]: byDay[pick] || [] } : Object.fromEntries(Object.entries(byDay).filter(([k]) => inView(k)));
  const save = async () => {
    const why = eventProblem(form); if (why) { setMsg(why); return; }
    try {
      await api(form.id ? `/api/economy/calendarz/events/${form.id}/` : "/api/economy/calendarz/events/", { method: form.id ? "PATCH" : "POST", body: eventBody(form) });
      setForm(null); setMsg(""); setBump((n) => n + 1);
    } catch (e) { setMsg(e.message || "Couldn't save that."); }
  };
  const skipDay = async () => {
    try { await api(`/api/economy/calendarz/events/${form.id}/skip/`, { method: "POST", body: skipBody(form.occurrence, true) }); setForm(null); setMsg(""); setBump((n) => n + 1); }
    catch (e) { setMsg(e.message || "Couldn't take that day out."); }
  };
  const del = async (id, series) => {
    if (!window.confirm(series ? "Delete the whole series? Every day it falls on goes, past and future. It is only on your calendar, and nobody is told."
      : "Delete this event? It is only on your calendar, and nobody is told.")) return;
    try { await api(`/api/economy/calendarz/events/${id}/`, { method: "DELETE" }); setForm(null); setBump((n) => n + 1); }
    catch (e) { setMsg(e.message || "Couldn't delete that."); }
  };
  const exportIcs = async () => {
    const { start, end } = rangeFor(view, ym, anchor);
    try { saveText(await api(`/api/economy/calendarz/export/?${buildQuery({ start, end, sources, q, member, group })}&file=ics`)); setMsg(""); }
    catch (e) { setMsg(e.message || "Couldn't make the file."); }
  };
  const newOn = (day) => { setMsg(""); setForm({ id: null, title: "", day, start: "", end: "", note: "", location: "", repeat: "", until: "", occurrence: "", remind: "" }); };
  const move = (n) => {
    setPick(null);
    if (view === "week") { const k = shiftDay(anchor, 7 * n); setAnchor(k); setYm({ y: +k.slice(0, 4), m: +k.slice(5, 7) - 1 }); return; }
    setYm(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  };

  return (
    <div className="space-y-4" data-tour="calendarz">
      <header className="flex items-center gap-4">
        <IconImg icon="calendarz.png" alt="CalendarZ" className="h-16 w-16 rounded-2xl shadow-neon" />
        <div className="min-w-0">
          <h2 className="font-display text-3xl font-extrabold" style={{ color: "#22d3ee" }}>CalendarZ</h2>
          <p className="text-sm text-white/60">{data?.note || "Every date you have, from the apps that own them."}</p>
        </div>
      </header>

      <div className="neon-frame space-y-2 p-3" data-tour="calendarz-filters">
        <input className="neon-input" type="search" data-noemoji value={q} onChange={(e) => setQ(e.target.value)}
               placeholder="Search your calendar (every word has to match)" aria-label="Search your calendar" />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show these kinds">
          {asList(data?.sources).map((s) => (
            <button key={s.key} type="button" aria-pressed={sources.includes(s.key)} onClick={() => setSources((l) => toggleSource(l, s.key))}
                    className={`pill ${sources.includes(s.key) ? "ring-1 ring-mcz-cyan text-mcz-cyan" : ""}`}>{s.emoji} {s.label}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <input className="neon-input flex-1" data-noemoji value={member} onChange={(e) => setMember(e.target.value)}
                 placeholder="A member, e.g. @bob" aria-label="Only events with this member" />
          <select className="neon-input !w-auto" data-nomemo="true" value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Only events with this group">
            <option value="">Everyone</option>
            {asList(data?.groups).map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}
          </select>
        </div>
        <p className="text-[11px] text-white/45">None ticked shows every kind. A member or group keeps only the events they are in. Free, and it pays nothing.</p>
      </div>

      <div className="flex items-center justify-between gap-2">
        <button type="button" className="neon-btn-ghost !w-auto px-2 py-1" onClick={() => move(-1)} aria-label="Previous month"><ChevronLeft size={16} /></button>
        <p className="text-sm font-bold">{view === "week" ? `Week of ${new Date(`${days[0].key}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}` : new Date(ym.y, ym.m, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</p>
        <div className="flex flex-wrap gap-1">
          {["month", "week"].map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => { setView(v); setPick(null); }}
                    className={`pill ${view === v ? "ring-1 ring-mcz-cyan text-mcz-cyan" : ""}`}>{v === "month" ? "Month" : "Week"}</button>
          ))}
          <button type="button" className="neon-btn-ghost !w-auto px-3 py-1 text-xs" onClick={() => { setPick(null); setAnchor(today); setYm({ y: now.getFullYear(), m: now.getMonth() }); }}>Today</button>
          <button type="button" className="neon-btn-ghost !w-auto px-2 py-1" onClick={() => move(1)} aria-label="Next month"><ChevronRight size={16} /></button>
        </div>
      </div>
      {err && <p className="text-sm text-mcz-gold">{err}</p>}
      <div className="flex flex-wrap items-center gap-2" data-tour="calendarz-mine">
        <button type="button" className="neon-btn !w-auto px-3 py-1.5 text-xs" onClick={() => newOn(pick || today)}>+ Add an event · free</button>
        <button type="button" className="neon-btn-ghost !w-auto px-3 py-1.5 text-xs" onClick={exportIcs}>Download as .ics · free</button>
        <p className="text-[11px] text-white/45">Your own events are private: nobody is told or invited. The file holds what is shown now, for Google or Apple Calendar.</p>
      </div>
      <CalendarImport onDone={() => setBump((n) => n + 1)} />
      {msg && <p className="text-sm text-mcz-gold" role="status">{msg}</p>}
      {form && (
        <div className="neon-frame space-y-2 p-3" data-tour="calendarz-form">
          <p className="text-xs font-bold text-white/70">{form.id ? "Edit your event" : "New event on your calendar"}</p>
          <input className="neon-input" data-noemoji maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Title" aria-label="Event title" />
          <div className="flex flex-wrap gap-2">
            <input className="neon-input !w-auto" type="date" value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })} aria-label="Day" />
            <input className="neon-input !w-auto" type="time" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} aria-label="Start time (optional)" />
            <input className="neon-input !w-auto" type="time" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} aria-label="End time (optional)" />
          </div>
          {asList(meta?.repeats).length > 0 && (
            <div className="space-y-1" data-tour="calendarz-repeat">
              <div className="flex flex-wrap items-center gap-2">
                <select className="neon-input !w-auto" data-nomemo="true" value={form.repeat} onChange={(e) => setForm({ ...form, repeat: e.target.value, until: e.target.value ? form.until : "" })} aria-label="Repeat">
                  <option value="">Doesn't repeat</option>
                  {asList(meta.repeats).map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
                </select>
                {form.repeat && <label className="flex items-center gap-1 text-[11px] text-white/60">until
                  <input className="neon-input !w-auto" type="date" value={form.until} onChange={(e) => setForm({ ...form, until: e.target.value })} aria-label="Repeat until (optional)" />
                </label>}
              </div>
              {form.repeat && <p className="text-[11px] text-white/45">{meta.repeat_note}</p>}
              {isOccurrenceForm(form) && <p className="text-[11px] text-mcz-cyan">This is {form.occurrence}, one day of a series that starts {form.day}. Saving changes the whole series.</p>}
            </div>
          )}
          {asList(meta?.reminds).length > 0 && (
            <div className="space-y-1" data-tour="calendarz-remind">
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex min-w-0 max-w-full items-center gap-1 text-[11px] text-white/60">🔔 Remind me
                  <select className="neon-input !w-auto min-w-0 max-w-full" data-nomemo="true" value={form.remind || ""} onChange={(e) => setForm({ ...form, remind: e.target.value })} aria-label="Remind me">
                    <option value="">No reminder</option>
                    {remindChoices(meta.reminds, form.start).map((r) => <option key={r.key} value={r.key} disabled={!r.ok && form.remind !== r.key}>{r.label}{r.ok ? "" : ` (${r.short})`}</option>)}
                  </select>
                </label>
                <span className="text-[11px] text-white/45">{remindHint(meta)}</span>
              </div>
              {form.remind && <p className="text-[11px] text-white/45">{meta.remind_note}</p>}
              {remindProblem(form.remind, form.start) && <p className="text-[11px] text-mcz-gold">{remindProblem(form.remind, form.start)}</p>}
            </div>
          )}
          <input className="neon-input" data-noemoji maxLength={120} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Where (optional)" aria-label="Where" />
          <input className="neon-input" data-noemoji maxLength={300} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Note (optional)" aria-label="Note" />
          <p className="text-[11px] text-white/45">No times makes it an all-day event. Free; nothing is sent to anyone.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="neon-btn !w-auto px-3 py-1.5 text-xs" onClick={save}>{form.id ? "Save changes" : "Add event"} · free</button>
            <button type="button" className="neon-btn-ghost !w-auto px-3 py-1.5 text-xs" onClick={() => { setForm(null); setMsg(""); }}>Cancel</button>
            {isOccurrenceForm(form) && <button type="button" className="neon-btn-ghost !w-auto px-3 py-1.5 text-xs" onClick={skipDay}>Skip {form.occurrence} only · free</button>}
            {form.id && <button type="button" className="neon-btn-ghost !w-auto px-3 py-1.5 text-xs text-mcz-ember" data-nomemo="true" onClick={() => del(form.id, !!form.repeat)}>{form.repeat ? "Delete the series" : "Delete"}</button>}
          </div>
        </div>
      )}

      <div className="grid grid-cols-7 gap-px text-center text-[10px] text-white/45">{DOW.map((d) => <span key={d}>{d}</span>)}</div>
      <div className="grid grid-cols-7 gap-1" data-tour="calendarz-grid">
        {days.map((d) => {
          const list = byDay[d.key] || [];
          const kinds = [...new Set(list.map((e) => e.emoji))].slice(0, 3);
          return (
            <button key={d.key} type="button" onClick={() => setPick(pick === d.key ? null : d.key)} aria-label={`${d.key}, ${list.length} events`}
                    className={`${view === "week" ? "min-h-[5rem]" : "min-h-[3.2rem]"} rounded-lg border p-1 text-left text-[11px] ${d.key === today ? "border-mcz-cyan" : "border-white/10"} ${pick === d.key ? "bg-white/15" : "hover:bg-white/5"} ${d.inMonth ? "" : "opacity-40"}`}>
              <span className="block">{d.date.getDate()}</span>
              <span className="block text-[12px] leading-none">{kinds.join("")}{list.length > 3 ? <span className="text-white/50"> {list.length}</span> : null}</span>
            </button>
          );
        })}
      </div>

      {!data ? <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p> : (
        <div className="space-y-3">
          <p className="text-xs text-white/55">{pick ? `On ${pick}` : view === "week" ? "This week" : "This month"} · {Object.values(shown).flat().length} event{Object.values(shown).flat().length === 1 ? "" : "s"}{data.cut ? " (cut — narrow the filters)" : ""}</p>
          {Object.values(shown).flat().length === 0
            ? <p className="text-sm text-white/50">Nothing here. Try another month, or clear a filter.</p>
            : Object.keys(shown).sort().map((k) => (
              <section key={k} className="space-y-1">
                <h3 className="text-[11px] font-bold uppercase tracking-wide text-white/45">{new Date(`${k}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}</h3>
                <div className="neon-frame divide-y divide-white/5">
                  {shown[k].map((e) => (
                    <button key={e.id} type="button" onClick={() => (e.mine ? (setMsg(""), setForm(formFrom(e))) : e.open_in?.tab && goToSpot(e.open_in.tab, e.open_in.target))}
                            className="flex w-full items-start gap-2 px-3 py-2 text-left hover:bg-white/5">
                      <span aria-hidden>{e.emoji}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{e.title}</span>
                        <span className="block text-[11px] text-white/50">{[timeOf(e), placeLine(e), e.repeat ? `🔁 ${repeatLine(e.repeat, "", meta?.repeats)}` : "", e.remind ? `🔔 ${remindLine(e.remind, meta?.reminds)}` : "", ...(e.who || []).slice(0, 4).map((w) => `@${w}`)].filter(Boolean).join(" · ") || dayOf(e)}</span>
                      </span>
                      <span className="shrink-0 text-[11px] text-mcz-cyan">{e.mine ? "Edit →" : "Open →"}</span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
        </div>
      )}
    </div>
  );
}
