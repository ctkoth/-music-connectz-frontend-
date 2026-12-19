import { feedbackLine, lockLine, lyricLines, stillThere, toggle } from "../lyricLock.js";

/** Fix my lyrics: tick the lines the writer must not change. The server enforces it; this only keeps the list. */
export function LockLines({ text, locked, onChange, max, disabled }) {
  const lines = lyricLines(text);
  if (!lines.length) return null;
  const held = stillThere(locked, text);
  return (
    <fieldset className="space-y-1 rounded-xl border border-white/10 bg-black/20 p-3" data-tour="sentencez-lock">
      <legend className="px-1 text-sm font-semibold text-white/80">🔒 Lock lines the writer won't change</legend>
      <p className="text-[11px] text-white/60" role="status">{lockLine(held.length, max)}</p>
      <div className="max-h-48 space-y-1 overflow-y-auto">
        {lines.map((l) => {
          const on = held.includes(l.key);
          const full = !on && max && held.length >= max;
          return (
            <label key={l.key} className={`flex min-w-0 items-start gap-2 rounded px-1 py-0.5 text-sm ${on ? "bg-emerald-400/10 text-white" : "text-white/70"}`}>
              <input type="checkbox" checked={on} disabled={disabled || full}
                     onChange={() => onChange(toggle(held, l.key))} aria-label={`Lock: ${l.line}`} />
              <span className="min-w-0 break-words">{on ? "🔒 " : ""}{l.line}</span>
            </label>
          );
        })}
      </div>
      <p className="text-[11px] text-white/50">Free. A repeated line is one lock and holds every copy.</p>
    </fieldset>
  );
}

/** What the member says back to the writer. Honoured within the rules, never above them. */
export function FeedbackBox({ value, onChange, max, disabled }) {
  if (!max) return null;
  return (
    <label className="block text-sm text-white/70" data-tour="sentencez-feedback">
      Your feedback for the writer <span className="text-white/50">(optional · free)</span>
      <textarea className="neon-input mt-1 min-h-16 w-full" maxLength={max} disabled={disabled}
                placeholder="e.g. darker, a shorter chorus, no slang, keep it in first person"
                value={value} onChange={(e) => onChange(e.target.value.slice(0, max))} />
      <span className="text-[11px] text-white/50">{feedbackLine(value.length, max)} · the writer follows it as far as its own rules allow, and your locked lines always win.</span>
    </label>
  );
}
