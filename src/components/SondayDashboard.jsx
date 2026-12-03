import { useEffect, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { api } from "../api.js";
import { SWATCH } from "./SondayViews.jsx";
import { barHeights, coverage, dateRows, share } from "../sondayForms.js";
import { summaryLine } from "../sondayFields.js";

// The Sonday dashboard: counts over the board's cards, nothing else. It is never a score of a
// person or a team, every figure says how many cards it covers, and the server's own sentence
// says what "overdue" and "finished" mean. Free; nothing is spent or earned.

const Tile = ({ label, n, tone }) => (
  <div className="rounded-lg border border-white/10 bg-black/40 p-2 text-center">
    <p className={`text-2xl font-bold ${tone === "ember" && n > 0 ? "text-mcz-ember" : tone === "good" ? "text-emerald-300" : ""}`}>{n}</p>
    <p className="text-[10px] text-white/55">{label}</p>
  </div>
);

// A row of thin bars, each labelled with its own value, so no number depends on colour or on hover.
function Bars({ rows, total, aria }) {
  return (
    <ul className="space-y-1" aria-label={aria}>
      {rows.map((r) => {
        const pct = total > 0 ? Math.round((r.n / total) * 100) : 0;
        return (
          <li key={r.key} className="flex items-center gap-2" title={`${r.label}: ${r.n}${share(r.n, total) != null ? ` (${share(r.n, total)}%)` : ""}`}>
            <span className="w-32 shrink-0 truncate text-white/70 sm:w-40">{r.label}</span>
            <span className="h-2 min-w-0 flex-1 rounded-full bg-white/10">
              <span className={`block h-2 rounded-full ${r.tone === "ember" ? "bg-mcz-ember" : r.tone === "good" ? "bg-emerald-300" : "bg-mcz-cyan"}`}
                style={{ width: `${pct}%`, minWidth: r.n > 0 ? "4px" : 0 }} />
            </span>
            <span className="w-14 shrink-0 text-right tabular-nums">{r.n}{share(r.n, total) != null ? <span className="text-white/45"> · {share(r.n, total)}%</span> : null}</span>
          </li>
        );
      })}
    </ul>
  );
}

export default function SondayDashboard({ boardId }) {
  const url = `/api/economy/sonday/${boardId}/dashboard/`;
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => { setBusy(true); api(url).then((r) => { setD(r); setErr(""); }).catch((e) => setErr(e.message)).finally(() => setBusy(false)); };
  useEffect(() => { load(); }, [url]);

  if (!d) return err ? <p className="text-xs text-mcz-ember">{err}</p> : <p className="flex items-center gap-2 text-xs text-white/50"><Loader2 size={12} className="animate-spin" /> Counting the board…</p>;

  const dates = dateRows(d.dates);
  const days = barHeights(d.created.per_day);
  const colRows = d.columns.map((c) => ({ key: String(c.id), label: c.label, n: c.cards }));

  return (
    <div className="space-y-3 rounded-xl border border-white/10 bg-black/30 p-3 text-xs" data-tour="sonday-dashboard">
      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 font-semibold">📊 Dashboard <span className="font-normal text-white/50">· {d.total} card{d.total === 1 ? "" : "s"} · Free</span></p>
        <button className="re-btn !w-auto px-2 py-1" onClick={load} disabled={busy} aria-label="Count again" title="Count again">
          <RefreshCw size={12} className={busy ? "animate-spin" : ""} />
        </button>
      </div>

      {d.total === 0 ? (
        <p className="text-white/55">Nothing on this board yet, so there is nothing to count. Add a card, or share a form.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Tile label="Cards" n={d.total} />
            <Tile label="Overdue" n={d.dates.overdue} tone="ember" />
            <Tile label="Due in 7 days" n={d.dates.due_week} />
            <Tile label={d.last_column ? `In “${d.last_column.label}”` : "Finished"} n={d.dates.finished} tone="good" />
          </div>

          <section aria-label="Cards by column" className="space-y-1">
            <p className="font-semibold text-white/80">By column</p>
            <Bars rows={colRows} total={d.total} aria="Cards in each column" />
          </section>

          <section aria-label="Cards by date" className="space-y-1">
            <p className="font-semibold text-white/80">By date <span className="font-normal text-white/45">· adds up to all {d.partition_total}</span></p>
            <Bars rows={dates} total={d.total} aria="Cards by due date" />
            <p className="text-[10px] text-white/45">{d.dates.rule}</p>
          </section>

          {d.colors.length > 0 && d.colors.some((c) => c.color !== "none") && (
            <section aria-label="Cards by colour" className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-white/80">By colour</span>
              {d.colors.map((c) => (
                <span key={c.color} className="flex items-center gap-1 text-white/70">
                  {SWATCH[c.color] ? <span className={`inline-block h-2 w-2 rounded-full ${SWATCH[c.color]}`} /> : null}{c.color} {c.cards}
                </span>
              ))}
            </section>
          )}
        </>
      )}

      <section aria-label="Activity" className="space-y-1">
        <p className="font-semibold text-white/80">
          Activity <span className="font-normal text-white/45">
            · {d.created.last_7} added in 7 days · {d.created.last_30} in 30 · {d.moved_last_7} moved in 7
            {d.from_forms_last_30 != null ? ` · ${d.from_forms_last_30} from forms in 30` : ""}
          </span>
        </p>
        <div className="flex h-12 items-end gap-0.5" role="img"
          aria-label={`Cards added each of the last ${days.length} days: ${days.map((x) => x.n).join(", ")}`}>
          {days.map((x) => (
            <span key={x.day} title={`${x.day}: ${x.n} added`} className="flex-1 rounded-t bg-mcz-cyan/80"
              style={{ height: `${Math.max(x.n > 0 ? 8 : 2, x.h * 100)}%`, opacity: x.n > 0 ? 1 : 0.3 }} />
          ))}
        </div>
        <p className="text-[10px] text-white/45">Cards added per day, the last {days.length} days. The taller the bar, the more that day.</p>
      </section>

      {d.fields.length > 0 && (
        <section aria-label="Fields" className="space-y-1">
          <p className="font-semibold text-white/80">Your fields</p>
          <ul className="space-y-1">
            {d.fields.map((f) => (
              <li key={f.id} className="rounded-lg border border-white/10 bg-black/40 p-2">
                <b>{f.label}</b> <span className="text-white/60">· {summaryLine(f, f) || coverage(f)}</span>
                {f.by_person && Object.keys(f.by_person).length > 0 && (
                  <span className="ml-1 text-white/60">· {Object.entries(f.by_person).map(([n, c]) => `@${n} ${c}`).join(", ")}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {err && <p role="alert" className="text-mcz-ember">{err}</p>}
      <p className="text-[10px] text-white/45">{d.note}</p>
    </div>
  );
}
