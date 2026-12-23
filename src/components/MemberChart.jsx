// The owner's bars, coloured by who did it (tierColor.js). Tapping a bar opens what it is made of.
// MemberChart is one bar per member; UseChart is one bar per thing (an app, a file), cut by who used it.
import { useState } from "react";
import { TIERS, chartRows, parts, tierOf } from "../tierColor.js";

const FIRST = 12;

// Only the colours on the chart, in one fixed order. "Members" is the shared page's word for a split that was not sent.
function Legend({ rows, cut }) {
  const on = new Map(rows.flatMap(cut).map((s) => [s.key, s]));
  const keys = [...TIERS.map((t) => t.key), "members"].filter((k) => on.has(k));
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/80" aria-label="Colours">
      {keys.map((k) => on.get(k)).map((t) => (
        <li key={t.key} className="flex items-center gap-1.5">
          <span aria-hidden="true" className="h-3 w-3 rounded-sm" style={{ background: t.hex }} />{t.label}
        </li>
      ))}
    </ul>
  );
}

export function Bars({ rows, unit, cut, tag, detail, empty }) {
  const [open, setOpen] = useState("");
  const [all, setAll] = useState(false);
  if (!rows.length) return <p className="text-sm text-white/60">{empty}</p>;
  return (
    <div className="space-y-2" data-member-chart>
      <Legend rows={rows} cut={cut} />
      <ul>
        {(all ? rows : rows.slice(0, FIRST)).map((m) => {
          const on = open === m.name, segs = cut(m), more = detail?.(m);
          const Row = more ? "button" : "div";
          return (
            <li key={m.name}>
              <Row {...(more ? { type: "button", "aria-expanded": on, onClick: () => setOpen(on ? "" : m.name) } : {})}
                   title={segs.map((s) => `${s.label}: ${s.n.toLocaleString()}`).join(" · ")}
                   className="block min-h-[2.75rem] w-full rounded-lg px-1 py-1.5 text-left hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-mcz-cyan">
                <span className="flex items-baseline gap-2 text-sm">
                  <span className="min-w-0 truncate font-semibold text-white">{m.name}</span>
                  <span className="shrink-0 text-xs text-white/60">{tag(m)}</span>
                  <span className="ml-auto shrink-0 tabular-nums text-white/90">{m.n.toLocaleString()} {unit(m.n)}</span>
                </span>
                <span aria-hidden="true" className="mt-1 flex h-2.5 gap-0.5 overflow-hidden rounded-r" style={{ width: `${m.width}%` }}>
                  {segs.map((s) => <span key={s.key} data-bar={s.key} style={{ background: s.hex, flex: `${s.n} 1 0`, minWidth: 2 }} />)}
                </span>
              </Row>
              {on && <div className="mb-2 ml-1 border-l-2 border-white/20 pl-3 text-xs text-white/75">{more}</div>}
            </li>
          );
        })}
      </ul>
      {rows.length > FIRST && (
        <button type="button" className="min-h-[2.75rem] text-sm text-mcz-cyan underline" onClick={() => setAll(!all)}>
          {all ? `Show the top ${FIRST}` : `Show all ${rows.length}`}
        </button>
      )}
    </div>
  );
}

export default function MemberChart({ members, count, unit, detail, empty }) {
  return <Bars rows={chartRows(members, count, (m) => `@${m.username}`)} unit={unit} empty={empty} detail={detail}
               tag={(m) => tierOf(m.tier).label} cut={(m) => [{ ...tierOf(m.tier), n: m.n }]} />;
}

export function UseChart({ rows, unit, empty, name = (r) => r.key }) {
  return (
    <Bars rows={chartRows(rows, (r) => r.total, name)} unit={unit} empty={empty} cut={(r) => parts(r.people)}
          tag={(r) => `${r.people.length} ${r.people.length === 1 ? "person" : "people"}`}
          detail={(r) => (
            <ul className="space-y-1 py-1">
              {r.people.map((p) => (
                <li key={p.username} className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: tierOf(p.tier).hex }} />
                  <span className="min-w-0 truncate text-white">@{p.username}</span> {tierOf(p.tier).label} · {p.n.toLocaleString()} {unit(p.n)}
                </li>
              ))}
            </ul>
          )} />
  );
}
