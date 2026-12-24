import JournalMedia from "./JournalMedia.jsx";
import DateLink from "./DateLink.jsx";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Star } from "lucide-react";
import { api } from "../api.js";
import { asList } from "../shape.js";
import { barPercents, canPreview, dayAction, entriesWord, longestLine, monthGrid, monthShort, monthTitle, tagBody } from "../journalInsight.js";

const TABS = [["calendar", "Calendar"], ["media", "Pictures & recordings"], ["today", "On this day"], ["stats", "Counts"], ["tags", "Tags"], ["where", "Where & who"]];
const WEEK = ["M", "T", "W", "T", "F", "S", "S"];

// Calendar, counts and a tag manager for the diary. Decides nothing: which days have entries, every figure and what a
// tag rewrite would touch come from /api/economy/journalz/*. Free, spends nothing, and nothing here scores a day —
// the server's notes say so and are shown as sent. Words written is not a number this screen has.
export default function JournalInsight({ shelf, onOpenDay, onWriteDay, onPickTag, onPickPlace, onPickPerson, onChanged, flash }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("calendar");
  return (
    <section className="re-card space-y-2" data-tour="journalz-insight">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
              className="flex w-full items-center justify-between gap-2 text-left">
        <span className="re-label">Calendar, pictures, counts &amp; tags <span className="text-emerald-300">· free</span></span>
        <ChevronDown size={14} className={`text-white/50 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <>
          <div role="tablist" className="flex flex-wrap gap-1.5">
            {TABS.map(([k, label]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                      className={`pill text-[11px] ${tab === k ? "!border-mcz-cyan/70 !text-white" : ""}`}>{label}</button>
            ))}
          </div>
          {tab === "calendar" && <Calendar shelf={shelf} onOpenDay={onOpenDay} onWriteDay={onWriteDay} />}
          {tab === "media" && <JournalMedia shelf={shelf} onOpenDay={onOpenDay} />}
          {tab === "today" && <OnThisDay shelf={shelf} onOpenDay={onOpenDay} />}
          {tab === "stats" && <Stats shelf={shelf} onPickTag={onPickTag} />}
          {tab === "where" && <Where shelf={shelf} onPickPlace={onPickPlace} onPickPerson={onPickPerson} />}
          {tab === "tags" && <Tags onPickTag={onPickTag} onChanged={onChanged} flash={flash} />}
        </>
      )}
    </section>
  );
}

function useFetch(url) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const ticket = useRef(0);
  useEffect(() => {
    const t = ++ticket.current;
    setErr("");
    api(url).then((d) => { if (t === ticket.current) setData(d); })
      .catch((e) => { if (t === ticket.current) { setData(null); setErr(e.message || "Couldn't load that."); } });
  }, [url]);
  return [data, err, setData];
}

function OnThisDay({ shelf, onOpenDay }) {
  const [d, err] = useFetch(`/api/economy/journalz/onthisday/${shelf ? `?journal=${encodeURIComponent(shelf)}` : ""}`);
  if (err) return <p className="text-xs text-mcz-ember">{err}</p>;
  if (!d) return <p className="text-xs text-white/50">Loading…</p>;
  if (!d.entries.length) return <p className="text-xs text-white/60">Nothing from this date in earlier years yet. {d.note}</p>;
  return (
    <div className="space-y-2" data-tour="journalz-onthisday">
      <p className="text-[11px] text-white/50">{d.note}</p>
      {d.entries.map((e) => (
        <div key={e.id} className="re-card p-2 text-xs">
          <div className="text-white/60">{e.years_ago === 1 ? "1 year ago" : `${e.years_ago} years ago`} · <DateLink day={e.day} />{e.starred ? " ⭐" : ""}
            <button type="button" className="ml-2 text-mcz-cyan hover:underline" onClick={() => onOpenDay?.(e.day)}>open entries →</button></div>
          {e.title && <div className="font-semibold">{e.title}</div>}
          {e.snippet && <div className="text-white/70">{e.snippet}</div>}
        </div>
      ))}
    </div>
  );
}

function Calendar({ shelf, onOpenDay, onWriteDay }) {
  const [month, setMonth] = useState("");
  const q = new URLSearchParams();
  if (month) q.set("month", month);
  if (shelf) q.set("journal", shelf);
  const [cal, err] = useFetch(`/api/economy/journalz/calendar/?${q}`);
  if (err) return <p role="alert" className="text-[12px] text-mcz-ember">{err}</p>;
  if (!cal) return <p className="text-[12px] text-white/50">Loading…</p>;
  const rows = monthGrid(cal);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <button className="pill !px-2 text-[11px] disabled:opacity-30" disabled={!cal.prev} onClick={() => setMonth(cal.prev)}
                aria-label="Previous month with entries" title="Previous month with entries"><ChevronLeft size={13} /></button>
        <div className="text-center">
          <p className="text-sm font-bold">{monthTitle(cal.month)}</p>
          <p className="text-[11px] text-white/55">{entriesWord(cal.entries)} on {cal.days_kept} day{cal.days_kept === 1 ? "" : "s"}</p>
        </div>
        <button className="pill !px-2 text-[11px] disabled:opacity-30" disabled={!cal.next} onClick={() => setMonth(cal.next)}
                aria-label="Next month with entries" title="Next month with entries"><ChevronRight size={13} /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-white/40">
        {WEEK.map((w, i) => <span key={i}>{w}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {rows.flat().map((c, i) => {
          if (!c) return <span key={i} />;
          const act = dayAction(c);
          return (
            <button key={c.day} disabled={act === "none"} type="button"
                    onClick={() => (act === "open" ? onOpenDay(c.day) : onWriteDay(c.day))}
                    title={act === "open" ? `${entriesWord(c.count)} on ${c.day} — open` : act === "write" ? `Nothing on ${c.day} — write about it` : c.day}
                    aria-label={`${c.day}: ${c.count ? entriesWord(c.count) : "no entries"}`}
                    className={`relative flex h-9 items-center justify-center rounded-lg border text-[12px] transition disabled:opacity-30 ${
                      c.count ? "border-mcz-cyan/60 bg-mcz-cyan/15 font-bold text-white" : "border-white/[0.06] text-white/55 hover:bg-white/[0.05]"
                    } ${c.today ? "ring-1 ring-mcz-gold/70" : ""}`}>
              {c.n}
              {c.count > 1 && <span className="absolute bottom-0.5 right-1 text-[8px] text-mcz-cyan">{c.count}</span>}
              {c.starred && <Star size={8} className="absolute left-1 top-0.5 fill-mcz-gold text-mcz-gold" />}
            </button>
          );
        })}
      </div>
      <p className="text-[11px] text-white/45">
        A filled day has an entry: press it to read it. A plain past day offers to write about it. The arrows jump to the nearest month that has entries.
      </p>
      <p className="text-[11px] text-white/45">{cal.note}</p>
    </div>
  );
}

function Stats({ shelf, onPickTag }) {
  const [s, err] = useFetch(`/api/economy/journalz/stats/${shelf ? `?journal=${encodeURIComponent(shelf)}` : ""}`);
  if (err) return <p role="alert" className="text-[12px] text-mcz-ember">{err}</p>;
  if (!s) return <p className="text-[12px] text-white/50">Loading…</p>;
  const months = asList(s.months);
  const pct = barPercents(months);
  const wk = asList(s.weekdays);
  const wpct = barPercents(wk);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 text-[11px]">
        <span className="pill">{s.entries} entries</span>
        <span className="pill">{s.days_kept} days kept</span>
        <span className="pill !text-mcz-gold">🔥 {s.streak}-day streak now</span>
        {s.first_day && <span className="pill">since {s.first_day}</span>}
      </div>
      {longestLine(s) && <p className="text-[12px] text-white/70">{longestLine(s)}</p>}

      <div>
        <p className="re-label mb-1">Entries a month, last {months.length}</p>
        <div className="space-y-1">
          {months.map((m, i) => (
            <div key={m.month} className="flex items-center gap-2 text-[11px]">
              <span className="w-16 shrink-0 text-white/55">{monthShort(m.month)} {m.month.slice(2, 4)}</span>
              <span className="h-2 min-w-0 flex-1 rounded-full bg-white/[0.05]" aria-hidden="true">
                <span className="block h-2 rounded-full bg-mcz-cyan" style={{ width: `${pct[i]}%` }} />
              </span>
              <span className="w-24 shrink-0 text-right text-white/70">{m.entries ? `${m.entries} · ${m.days} day${m.days === 1 ? "" : "s"}` : "nothing entered"}</span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="re-label mb-1">Which days of the week you write</p>
        <div className="space-y-1">
          {wk.map((w, i) => (
            <div key={w.weekday} className="flex items-center gap-2 text-[11px]">
              <span className="w-16 shrink-0 text-white/55">{w.weekday.slice(0, 3)}</span>
              <span className="h-2 min-w-0 flex-1 rounded-full bg-white/[0.05]" aria-hidden="true">
                <span className="block h-2 rounded-full bg-mcz-cyan" style={{ width: `${wpct[i]}%` }} />
              </span>
              <span className="w-24 shrink-0 text-right text-white/70">{w.entries}</span>
            </div>
          ))}
        </div>
      </div>

      {asList(s.moods).length > 0 && (
        <div>
          <p className="re-label mb-1">Moods you picked</p>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {asList(s.moods).map((m) => <span key={m.key} className="pill">{m.label} · {m.count}</span>)}
            {s.mood_unset > 0 && <span className="pill !text-white/55">no mood picked · {s.mood_unset}</span>}
          </div>
        </div>
      )}
      {asList(s.top_tags).length > 0 && (
        <div>
          <p className="re-label mb-1">Tags you use most ({s.tags_used} in all)</p>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {asList(s.top_tags).map((t) => <button type="button" key={t.tag} className="pill hover:!border-mcz-cyan/60" onClick={() => onPickTag?.(t.tag)}>#{t.tag} · {t.count}</button>)}
          </div>
        </div>
      )}
      <p className="text-[11px] text-white/45">{s.note}</p>
    </div>
  );
}

function Tags({ onPickTag, onChanged, flash }) {
  const [rev, setRev] = useState(0);
  const [data, err] = useFetch(`/api/economy/journalz/tags/?r=${rev}`);
  const [pick, setPick] = useState(null);   // { action, tag }
  const [to, setTo] = useState("");
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  if (err) return <p role="alert" className="text-[12px] text-mcz-ember">{err}</p>;
  if (!data) return <p className="text-[12px] text-white/50">Loading…</p>;
  const list = asList(data.tags);

  const begin = (action, tag) => { setPick({ action, tag }); setTo(""); setPreview(null); setMsg(""); };
  const ready = pick && canPreview({ ...pick, to });
  async function ask(dry) {
    setBusy(true); setMsg("");
    try {
      const r = await api("/api/economy/journalz/tags/", { method: "POST", body: tagBody({ ...pick, to, dry }) });
      if (dry) { setPreview(r); return; }
      flash?.(r.summary || "Done.");
      setPick(null); setPreview(null); setRev((v) => v + 1); onChanged?.();
    } catch (e) { setMsg(e.message || "Couldn't do that."); } finally { setBusy(false); }
  }

  return (
    <div className="space-y-2">
      <p className="text-[11px] text-white/55">{data.note}</p>
      {list.length === 0 && <p className="text-[12px] text-white/60">No tags yet. Tag an entry and it shows up here.</p>}
      <ul className="space-y-1">
        {list.map((t) => (
          <li key={t.tag} className="flex flex-wrap items-center gap-2 rounded-lg border border-white/[0.06] px-2 py-1 text-[12px]">
            <button type="button" className="min-w-0 flex-1 truncate text-left text-mcz-cyan hover:underline" onClick={() => onPickTag(t.tag)}
                    title="Show the entries with this tag">#{t.tag}</button>
            <span className="text-white/55">{entriesWord(t.count)}</span>
            <button className="pill !py-0 text-[10px]" onClick={() => begin("rename", t.tag)}>Rename / merge</button>
            <button className="pill !py-0 text-[10px] !text-mcz-ember" onClick={() => begin("delete", t.tag)}>Remove</button>
          </li>
        ))}
      </ul>
      {pick && (
        <div className="space-y-2 rounded-xl border border-mcz-cyan/30 bg-mcz-cyan/[0.06] p-2.5 text-[12px]">
          <p className="font-semibold text-white">{pick.action === "rename" ? `Rename or merge #${pick.tag}` : `Remove #${pick.tag}`}
            <span className="ml-1 text-emerald-300">· free</span></p>
          {pick.action === "rename" && (
            <label className="flex flex-wrap items-center gap-2 text-white/70">
              New name (an existing tag merges into it)
              <input className="neon-input !w-40 !py-1 text-[12px]" value={to} placeholder="#new-name"
                     onChange={(e) => { setTo(e.target.value); setPreview(null); }} />
            </label>
          )}
          {!preview && (
            <button className="pill text-[11px] disabled:opacity-40" disabled={!ready || busy} onClick={() => ask(true)}>
              {busy ? "Counting…" : "See what it would change"}
            </button>
          )}
          {preview && (
            <>
              <p className="text-white/80">{preview.summary}</p>
              <p className="text-white/55">Your words aren't touched and it doesn't count as editing an entry.</p>
              <div className="flex flex-wrap gap-2">
                <button className="pill text-[11px] !border-mcz-ember/60 !text-mcz-ember" disabled={busy} onClick={() => ask(false)}>
                  {busy ? "Working…" : pick.action === "rename" ? `Rename on ${entriesWord(preview.entries)}` : `Remove from ${entriesWord(preview.entries)}`}
                </button>
                <button className="pill text-[11px]" disabled={busy} onClick={() => setPreview(null)}>Back</button>
              </div>
            </>
          )}
          {msg && <p role="alert" className="text-mcz-ember">{msg}</p>}
          <button className="text-[11px] text-white/55 underline hover:text-white" onClick={() => { setPick(null); setPreview(null); }}>Cancel</button>
        </div>
      )}
    </div>
  );
}

// JournalZ wave 6: the places you wrote from and the people you wrote about. Counts of what you typed; each row
// filters the entry list to it. The server's note says there is no ranking and that coordinates are never shown.
function Where({ shelf, onPickPlace, onPickPerson }) {
  const [d, err] = useFetch(`/api/economy/journalz/where/${shelf ? `?journal=${encodeURIComponent(shelf)}` : ""}`);
  if (err) return <p role="alert" className="text-xs text-mcz-ember">{err}</p>;
  if (!d) return <p className="text-xs text-white/50">Loading…</p>;
  const Row = ({ r, icon, onPick }) => (
    <button type="button" onClick={() => onPick?.(r.name)} title={`Show the entries — last on ${r.last}`}
            className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-left text-xs hover:bg-white/10">
      <span className="min-w-0 truncate">{icon} {r.name}</span>
      <span className="shrink-0 text-white/55">{r.count} · last {r.last}</span>
    </button>
  );
  return (
    <div className="space-y-3" data-tour="journalz-where">
      <p className="text-[11px] text-white/50">{d.note}</p>
      <div className="space-y-1">
        <p className="re-label">Places ({d.places_total})</p>
        {d.places.length ? d.places.map((r) => <Row key={r.name} r={r} icon="📍" onPick={onPickPlace} />)
          : <p className="text-xs text-white/55">No entry has a place yet. Add one when you write and it shows here.</p>}
      </div>
      <div className="space-y-1">
        <p className="re-label">People ({d.people_total})</p>
        {d.people.length ? d.people.map((r) => <Row key={r.name} r={{ ...r, name: r.name }} icon="@" onPick={onPickPerson} />)
          : <p className="text-xs text-white/55">No entry names anyone yet. Tag people when you write and they show here.</p>}
      </div>
    </div>
  );
}
