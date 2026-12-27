// A poll: writing one, and voting in one. BoardZ and PostZ both draw these, and every rule is the server's.
import { pollLeft } from "../boardz.js";

export function PollEdit({ poll, onChange, rules }) {
  const set = (i, v) => onChange({ ...poll, options: poll.options.map((o, j) => (j === i ? v : o)) });
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold">Poll</legend>
      {poll.options.map((o, i) => (
        <input key={i} className="neon-input" placeholder={`Answer ${i + 1}`} aria-label={`Answer ${i + 1}`} maxLength={rules.option_max} value={o} onChange={(e) => set(i, e.target.value)} />
      ))}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        {poll.options.length < rules.max && <button type="button" className="re-link py-1" onClick={() => onChange({ ...poll, options: [...poll.options, ""] })}>Add an answer</button>}
        <label className="flex items-center gap-2 text-white/75">Runs for
          <select className="neon-input !w-auto !py-1" data-nomemo="true" value={poll.days} onChange={(e) => onChange({ ...poll, days: Number(e.target.value) })}>
            {rules.days.map((d) => <option key={d} value={d}>{d === 1 ? "1 day" : `${d} days`}</option>)}
          </select>
        </label>
        <button type="button" className="re-link py-1" onClick={() => onChange(null)}>No poll</button>
      </div>
    </fieldset>
  );
}

/** `onVote` absent: read only (a visitor without an account). */
export function PollView({ poll, onVote }) {
  const top = Math.max(1, ...poll.options.map((o) => o.votes || 0));
  return (
    <div className="space-y-2">
      {poll.options.map((o, i) => (
        <button key={i} type="button" disabled={poll.closed || !onVote} aria-pressed={poll.mine === i} onClick={() => onVote(i)}
                className={`relative block w-full overflow-hidden rounded-xl border px-3 py-2.5 text-left text-sm ${poll.mine === i ? "border-mcz-cyan" : "border-white/15 enabled:hover:border-white/35"}`}>
          {poll.shown && <span aria-hidden className="absolute inset-y-0 left-0 bg-mcz-cyan/15" style={{ width: `${(100 * o.votes) / top}%` }} />}
          <span className="relative flex justify-between gap-3"><span className="min-w-0 break-words">{poll.mine === i ? "✓ " : ""}{o.text}</span>{poll.shown && <b className="tabular-nums">{o.votes}</b>}</span>
        </button>
      ))}
      <p className="text-xs text-white/60">{poll.total === 1 ? "1 vote" : `${poll.total} votes`}. {pollLeft(poll.closes_at)}. {onVote ? poll.note : "Join free to vote."}</p>
    </div>
  );
}
