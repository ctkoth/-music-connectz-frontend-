import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { summaryLine, valueLabel } from "../sondayFields.js";
import { SORTS, calendarMonth, filterCards, monthTicks, sortCards, timeline, todayIso } from "../sondayViews.js";

// Table, Timeline and Calendar for one Sonday board. Each is the same cards the
// Board view moves; nothing here writes. Every row opens the card editor, and a
// linked card keeps its "open" door. The rule they share is sondayViews.js's:
// a date is only ever one the member typed, so an undated card is listed under
// "No date" rather than put on a day.

export const SWATCH = {
  red: "bg-red-500", orange: "bg-orange-500", yellow: "bg-yellow-400", green: "bg-emerald-400",
  cyan: "bg-cyan-400", blue: "bg-blue-500", purple: "bg-purple-500", pink: "bg-pink-500",
};

const Dot = ({ color }) => color ? <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${SWATCH[color]}`} /> : null;

function OpenLink({ card, openCard }) {
  if (!card.open_in) return null;
  return (
    <button className="re-link ml-1 text-[10px]" onClick={(e) => { e.stopPropagation(); openCard(card.open_in); }}>
      open <ExternalLink size={9} className="inline" />
    </button>
  );
}

function Undated({ cards, onOpen, openCard }) {
  if (!cards.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-black/30 p-2 text-xs">
      <p className="mb-1 font-semibold text-white/70">No date ({cards.length}) — give a card a start or due date to place it</p>
      <ul className="flex flex-wrap gap-1">
        {cards.map((c) => (
          <li key={c.id}>
            <button className="flex items-center gap-1 rounded-lg border border-white/10 bg-black/40 px-2 py-1 hover:border-mcz-cyan/50"
              onClick={() => onOpen(c)}><Dot color={c.color} />{c.title}</button>
            <OpenLink card={c} openCard={openCard} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Filters({ f, setF, cols, colors }) {
  return (
    <div className="flex flex-wrap items-center gap-1 text-xs">
      <input className="neon-input flex-1 !py-1 text-xs" placeholder="Search cards" value={f.q}
        onChange={(e) => setF({ ...f, q: e.target.value })} aria-label="Search cards" />
      <select aria-label="Column" className="neon-input !w-auto !py-1 text-xs" value={f.column}
        onChange={(e) => setF({ ...f, column: e.target.value })}>
        <option value="">Every column</option>
        {cols.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
      </select>
      <select aria-label="Colour" className="neon-input !w-auto !py-1 text-xs" value={f.color}
        onChange={(e) => setF({ ...f, color: e.target.value })}>
        <option value="">Any colour</option>
        {colors.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <select aria-label="When" className="neon-input !w-auto !py-1 text-xs" value={f.when}
        onChange={(e) => setF({ ...f, when: e.target.value })}>
        <option value="">Any date</option>
        <option value="overdue">Overdue</option>
        <option value="week">This week</option>
        <option value="none">No date</option>
      </select>
    </div>
  );
}

export function TableView({ cards, cols, onOpen, openCard, fields = [], summary = {} }) {
  const [sort, setSort] = useState({ key: "position", dir: "asc" });
  const colName = new Map(cols.map((c) => [c.id, c.label]));
  const rows = sortCards(cards, sort.key, sort.dir, cols);
  const today = todayIso();
  const head = (key) => {
    const on = sort.key === key;
    return (
      <th className="px-2 py-1 text-left font-semibold">
        <button className={on ? "text-mcz-cyan" : ""}
          onClick={() => setSort({ key, dir: on && sort.dir === "asc" ? "desc" : "asc" })}>
          {SORTS[key].label}{on && (sort.dir === "asc" ? <ArrowUp size={10} className="inline" /> : <ArrowDown size={10} className="inline" />)}
        </button>
      </th>
    );
  };
  if (!rows.length) return <p className="text-sm text-white/55">No cards match.</p>;
  return (
    <div className="overflow-x-auto rounded-xl border border-white/10" data-tour="sonday-table">
      <table className="w-full min-w-[520px] text-xs">
        <thead className="bg-black/40 text-white/60">
          <tr>{head("title")}{head("due_date")}{head("start_date")}{head("column")}{fields.map((f) => <th key={f.id} className="px-2 py-1 text-left font-semibold">{f.label}</th>)}{head("updated_at")}</tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id} className="cursor-pointer border-t border-white/5 hover:bg-white/5" onClick={() => onOpen(c)}>
              <td className="px-2 py-1.5"><span className="flex items-center gap-1.5"><Dot color={c.color} />
                <span className="break-words">{c.title}</span><OpenLink card={c} openCard={openCard} /></span></td>
              <td className={`whitespace-nowrap px-2 py-1.5 ${c.due_date && c.due_date < today ? "text-mcz-ember" : "text-white/70"}`}>{c.due_date || "—"}</td>
              <td className="whitespace-nowrap px-2 py-1.5 text-white/70">{c.start_date || "—"}</td>
              <td className="px-2 py-1.5 text-white/70">{colName.get(c.column) || "—"}</td>
              {fields.map((f) => <td key={f.id} className="px-2 py-1.5 text-white/70">{valueLabel(f, c.values?.[String(f.id)])}</td>)}
              <td className="px-2 py-1.5 text-white/55">{new Date(c.updated_at).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
        {fields.length > 0 && (
          <tfoot className="border-t border-white/10 bg-black/30 text-[10px] text-white/55">
            <tr>
              <td className="px-2 py-1" colSpan={4}>Across the whole board</td>
              {fields.map((f) => <td key={f.id} className="px-2 py-1 align-top">{summaryLine(f, summary[String(f.id)])}</td>)}
              <td />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

export function TimelineView({ cards, onOpen, openCard }) {
  const t = timeline(cards);
  return (
    <div className="space-y-2" data-tour="sonday-timeline">
      {!t.rows.length ? (
        <p className="text-sm text-white/55">Nothing here has a date yet. Open a card and give it a start and a due date to see it as a bar.</p>
      ) : (
        <div className="rounded-xl border border-white/10 bg-black/30 p-2">
          <div className="relative mb-1 h-4 text-[10px] text-white/50">
            {monthTicks(t.from, t.to).map((m) => (
              <span key={m.label + m.left} className="absolute top-0 whitespace-nowrap border-l border-white/20 pl-1" style={{ left: `${m.left * 100}%` }}>{m.label}</span>
            ))}
          </div>
          <div className="relative space-y-1">
            {t.today != null && (
              <div className="pointer-events-none absolute inset-y-0 w-px bg-mcz-ember/70" style={{ left: `${t.today * 100}%` }} title="Today" />
            )}
            {t.rows.map((r) => {
              const label = `${r.card.title} · ${r.card.start_date ? `${r.card.start_date} → ` : ""}${r.card.due_date || "no due date"}${r.slip ? ` · ${r.slip} of the plan` : ""}`;
              // A short bar cannot hold its title, so the title sits beside it:
              // after the bar, or before it when the bar is near the right edge.
              const outside = r.width < 0.25;
              const after = r.left + r.width < 0.6;
              return (
                <div key={r.card.id} className="relative h-7">
                  {outside && (
                    <span className="pointer-events-none absolute top-1.5 truncate text-[11px] text-white/80"
                      style={after ? { left: `calc(${r.left * 100}% + max(${r.width * 100}%, 1.75rem) + 4px)`, maxWidth: `calc(${(1 - r.left - r.width) * 100}% - 4px)` }
                        : { right: `calc(${(1 - r.left) * 100}% + 4px)`, maxWidth: `calc(${r.left * 100}% - 4px)`, textAlign: "right" }}>
                      {r.card.title}
                    </span>
                  )}
                  <button title={label} aria-label={label} onClick={() => onOpen(r.card)}
                    className={`absolute top-0 flex h-7 min-w-[1.75rem] items-center overflow-hidden rounded-md px-1.5 text-[11px] text-white hover:ring-1 hover:ring-white ${r.card.color ? `${SWATCH[r.card.color]} opacity-80` : "bg-mcz-cyan/40"} ${r.open ? "border-r-2 border-dashed border-white/70" : ""}`}
                    style={{ left: `${r.left * 100}%`, width: `${r.width * 100}%` }}>
                    <span className="truncate">{r.single ? "◆ " : ""}{outside ? "" : r.card.title}</span>
                  </button>
                  {r.plan && (
                    // The agreed plan, as a thin strip under the live bar. Same chart, same
                    // day scale, so a bar that runs past its strip has slipped, visibly.
                    <span aria-hidden="true" title={`Agreed plan ${r.card.baseline_start || ""} → ${r.card.baseline_due || ""}`}
                      className="pointer-events-none absolute bottom-0 h-1 rounded-sm bg-white/45"
                      style={{ left: `${r.plan.left * 100}%`, width: `${r.plan.width * 100}%` }} />
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-[10px] text-white/50">◆ is one day (a due date with no start). A dashed end has a start and no due date yet. The red line is today. The thin strip under a bar is the agreed plan, when one was set. Tap a bar to open the card.</p>
        </div>
      )}
      <Undated cards={t.undated} onOpen={onOpen} openCard={openCard} />
    </div>
  );
}

export function CalendarView({ cards, onOpen, openCard }) {
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const cal = calendarMonth(cards, ym.y, ym.m);
  const today = todayIso();
  const step = (d) => setYm(({ y, m }) => { const n = m + d; return { y: y + Math.floor(n / 12), m: ((n % 12) + 12) % 12 }; });
  return (
    <div className="space-y-2" data-tour="sonday-calendar">
      <div className="flex items-center justify-between">
        <button className="re-btn !w-auto px-2 py-1 text-xs" onClick={() => step(-1)} aria-label="Previous month"><ChevronLeft size={14} /></button>
        <p className="text-sm font-semibold">{cal.label} <span className="text-white/50">· {cal.inMonth} due</span></p>
        <button className="re-btn !w-auto px-2 py-1 text-xs" onClick={() => step(1)} aria-label="Next month"><ChevronRight size={14} /></button>
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 text-[10px]">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <div key={d} className="bg-black/60 py-1 text-center text-white/50">{d}</div>
        ))}
        {cal.weeks.flat().map((d) => (
          <div key={d.iso} className={`min-h-16 min-w-0 space-y-0.5 bg-black/50 p-0.5 ${d.inMonth ? "" : "opacity-40"}`}>
            <p className={`text-right ${d.iso === today ? "font-bold text-mcz-ember" : "text-white/50"}`}>{d.day}</p>
            {d.items.map(({ card, starts }) => (
              <button key={card.id} onClick={() => onOpen(card)} title={`${starts ? "Starts" : "Due"}: ${card.title}`}
                className="flex w-full min-w-0 items-center gap-0.5 rounded bg-white/10 px-0.5 text-left hover:bg-mcz-cyan/30">
                <Dot color={card.color} /><span className="truncate">{starts ? "▸ " : ""}{card.title}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
      <p className="text-[10px] text-white/50">A card sits on its due date; ▸ marks one that only has a start date so far.</p>
      <Undated cards={cal.undated} onOpen={onOpen} openCard={openCard} />
    </div>
  );
}

export { filterCards };
