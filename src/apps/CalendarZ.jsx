import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { api } from "../api.js";
import { asList } from "../shape.js";
import { IconImg } from "../IconImg.jsx";
import { goToSpot } from "../goto.js";
import { onHandoff } from "../handoff.js";
import { dayFromHandoff, buildQuery, dayOf, gridDays, gridRange, groupByDay, iso, timeOf, toggleSource } from "../calendarz.js";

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
  const ticket = useRef(0);

  useEffect(() => onHandoff("calendarz", (p) => {
    const d = dayFromHandoff(p);
    if (d) { setYm({ y: d.y, m: d.m }); setPick(d.key); }
  }), []);

  const days = useMemo(() => gridDays(ym.y, ym.m), [ym]);
  useEffect(() => {
    const id = ++ticket.current;
    const t = setTimeout(() => {
      const { start, end } = gridRange(ym.y, ym.m);
      api(`/api/economy/calendarz/?${buildQuery({ start, end, sources, q, member, group })}`)
        .then((d) => { if (id === ticket.current) { setData(d); setErr(""); } })
        .catch((e) => { if (id === ticket.current) setErr(e.message || "Couldn't load your calendar."); });
    }, 300);
    return () => clearTimeout(t);
  }, [ym, sources, q, member, group]);

  const events = asList(data?.events);
  const byDay = useMemo(() => groupByDay(events), [events]);
  const shown = pick ? { [pick]: byDay[pick] || [] } : Object.fromEntries(Object.entries(byDay).filter(([k]) => k.slice(0, 7) === `${ym.y}-${String(ym.m + 1).padStart(2, "0")}`));
  const move = (n) => { setPick(null); setYm(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; }); };
  const today = iso(now);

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
        <p className="text-sm font-bold">{new Date(ym.y, ym.m, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</p>
        <div className="flex gap-1">
          <button type="button" className="neon-btn-ghost !w-auto px-3 py-1 text-xs" onClick={() => { setPick(null); setYm({ y: now.getFullYear(), m: now.getMonth() }); }}>Today</button>
          <button type="button" className="neon-btn-ghost !w-auto px-2 py-1" onClick={() => move(1)} aria-label="Next month"><ChevronRight size={16} /></button>
        </div>
      </div>
      {err && <p className="text-sm text-mcz-gold">{err}</p>}

      <div className="grid grid-cols-7 gap-px text-center text-[10px] text-white/45">{DOW.map((d) => <span key={d}>{d}</span>)}</div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const list = byDay[d.key] || [];
          const kinds = [...new Set(list.map((e) => e.emoji))].slice(0, 3);
          return (
            <button key={d.key} type="button" onClick={() => setPick(pick === d.key ? null : d.key)} aria-label={`${d.key}, ${list.length} events`}
                    className={`min-h-[3.2rem] rounded-lg border p-1 text-left text-[11px] ${d.key === today ? "border-mcz-cyan" : "border-white/10"} ${pick === d.key ? "bg-white/15" : "hover:bg-white/5"} ${d.inMonth ? "" : "opacity-40"}`}>
              <span className="block">{d.date.getDate()}</span>
              <span className="block text-[12px] leading-none">{kinds.join("")}{list.length > 3 ? <span className="text-white/50"> {list.length}</span> : null}</span>
            </button>
          );
        })}
      </div>

      {!data ? <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p> : (
        <div className="space-y-3">
          <p className="text-xs text-white/55">{pick ? `On ${pick}` : "This month"} · {Object.values(shown).flat().length} event{Object.values(shown).flat().length === 1 ? "" : "s"}{data.cut ? " (cut — narrow the filters)" : ""}</p>
          {Object.values(shown).flat().length === 0
            ? <p className="text-sm text-white/50">Nothing here. Try another month, or clear a filter.</p>
            : Object.keys(shown).sort().map((k) => (
              <section key={k} className="space-y-1">
                <h3 className="text-[11px] font-bold uppercase tracking-wide text-white/45">{new Date(`${k}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}</h3>
                <div className="neon-frame divide-y divide-white/5">
                  {shown[k].map((e) => (
                    <button key={e.id} type="button" onClick={() => e.open_in?.tab && goToSpot(e.open_in.tab, e.open_in.target)}
                            className="flex w-full items-start gap-2 px-3 py-2 text-left hover:bg-white/5">
                      <span aria-hidden>{e.emoji}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{e.title}</span>
                        <span className="block text-[11px] text-white/50">{[timeOf(e), ...(e.who || []).slice(0, 4).map((w) => `@${w}`)].filter(Boolean).join(" · ") || dayOf(e)}</span>
                      </span>
                      <span className="shrink-0 text-[11px] text-mcz-cyan">Open →</span>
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
