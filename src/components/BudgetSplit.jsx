// BudgetZ wave 5: divide one line across categories. The parts must add to the line exactly, so In, Out and Left for the month do
// not change; the server checks it (budgetz_split.py) and its refusal is shown as it came. Free; nothing is spent or earned.
import { useState } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { api } from "../api.js";
import { usd } from "../budgetImport.js";
import { MAX_PARTS, startParts, leftLine, splitProblem, splitBody } from "../budgetSplit.js";

export default function BudgetSplit({ line, cats, onDone, onClose }) {
  const [parts, setParts] = useState(() => startParts(line));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (i, k, v) => setParts((ps) => ps.map((p, j) => (j === i ? { ...p, [k]: v } : p)));
  const problem = splitProblem(line, parts);
  const left = leftLine(line, parts);

  const go = async () => {
    setBusy(true); setErr("");
    try { await api(`/api/economy/budgetz/line/${line.id}/split/`, { method: "POST", body: splitBody(parts) }); await onDone(); }
    catch (e) { setErr(e.message || "Couldn't split that line."); }
    finally { setBusy(false); }
  };

  return (
    <div className="re-card space-y-2 text-[12px]" data-tour="budgetz-split">
      <p className="font-semibold text-white/85">Split {usd(line.amount_cents)} · {line.category}{line.note ? ` · ${line.note}` : ""}</p>
      <p className="text-white/60">Give each part a category. The parts must add up to the line exactly, so what is left for the month does not change. Free. Afterwards the parts are your own lines and you can edit them.</p>
      {parts.map((p, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2">
          <select value={p.category} onChange={(e) => set(i, "category", e.target.value)} className="neon-input !w-auto" data-nomemo="true" aria-label={`Part ${i + 1} category`}>
            {[...new Set([...cats, p.category])].map((c) => <option key={c}>{c}</option>)}
          </select>
          <input value={p.amount} onChange={(e) => set(i, "amount", e.target.value)} inputMode="decimal" className="neon-input !w-24"
            placeholder={i === parts.length - 1 ? "the rest" : "amount"} aria-label={`Part ${i + 1} amount`} />
          <input value={p.note} onChange={(e) => set(i, "note", e.target.value)} maxLength={120} placeholder="note (optional)" className="neon-input min-w-0 flex-1" aria-label={`Part ${i + 1} note`} />
          {parts.length > 2 && <button type="button" aria-label={`Remove part ${i + 1}`} onClick={() => setParts((ps) => ps.filter((_, j) => j !== i))}><X size={13} className="text-white/55" /></button>}
        </div>
      ))}
      <p role="status" className={left.ok ? "text-emerald-300" : "text-mcz-ember"}>{left.text}</p>
      {err && <p className="text-mcz-ember">{err}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="pill" disabled={busy || !!problem} onClick={go} title={problem || undefined}>
          {busy ? <Loader2 size={12} className="animate-spin" /> : null} Split · free
        </button>
        {parts.length < MAX_PARTS && (
          <button className="pill" onClick={() => setParts((ps) => [...ps.slice(0, -1), { category: "Other", amount: "", note: "" }, ps[ps.length - 1]])}>
            <Plus size={12} /> Add a part
          </button>
        )}
        <button className="pill" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
