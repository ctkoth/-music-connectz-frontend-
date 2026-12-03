import { useEffect, useState } from "react";
import { Loader2, Pause, Play, Trash2, Zap } from "lucide-react";
import { api } from "../api.js";
import { StatzSample } from "./StatzSample.jsx";
import { EMPTY_RULE, ruleBody, ruleMissing } from "../sondayAutomations.js";

// Sonday automations: WHEN something happens to a card, DO one thing. Everything here is the
// server's — the triggers, the actions, who can be told, each rule's sentence, whether it is
// resting and why, the StatZ gate and the note. This only draws them and sends a choice.
// Free: nothing is spent or earned, and the panel says so before anything is pressed.

export default function SondayAutomations({ boardId, cols, colors, onChanged }) {
  const url = `/api/economy/sonday/${boardId}/automations/`;
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [f, setF] = useState(EMPTY_RULE);
  const [busy, setBusy] = useState(false);

  useEffect(() => { api(url).then(setD).catch((e) => setErr(e.message)); }, [url]);

  const send = async (path, opts) => {
    setBusy(true); setErr("");
    try { const r = await api(path, opts); setD(r); onChanged?.(); return true; }
    catch (e) { setErr(e.message); return false; }
    finally { setBusy(false); }
  };

  if (!d) return err ? <p className="text-xs text-mcz-ember">{err}</p> : <p className="flex items-center gap-2 text-xs text-white/50"><Loader2 size={12} className="animate-spin" /> Loading automations…</p>;

  const tNeed = d.triggers.find((t) => t.key === f.trigger)?.needs || "";
  const aNeed = d.actions.find((a) => a.key === f.action)?.needs || "";
  const missing = ruleMissing(f, d.triggers, d.actions);
  const full = d.count >= d.max;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const sel = "neon-input !w-auto !py-1 text-xs";

  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-3 text-xs" data-tour="sonday-automations">
      <p className="flex flex-wrap items-center gap-1 font-semibold">
        <Zap size={13} className="text-mcz-cyan" /> Automations
        <span className="font-normal text-white/50">· {d.count} of {d.max} on this board · Free — nothing spent or earned</span>
      </p>

      {d.rules.length === 0 && <p className="text-white/55">No rules yet. A rule moves cards, colours them, sets due dates or tells someone — so you don't have to.</p>}
      <ul className="space-y-1">
        {d.rules.map((r) => (
          <li key={r.id} className={`flex flex-wrap items-start gap-2 rounded-lg border border-white/10 bg-black/40 p-2 ${r.enabled ? "" : "opacity-60"}`}>
            <div className="min-w-0 flex-1">
              <p className="break-words">{r.sentence}</p>
              <p className="text-[10px] text-white/50">
                {r.enabled ? (r.resting ? <span className="text-amber-300">Resting — {r.resting_why}</span> : "Running") : "Paused"}
                {" · "}ran {r.runs} {r.runs === 1 ? "time" : "times"}
                {r.author && <> · acts for @{r.author}</>}
              </p>
            </div>
            {d.can_edit && (
              <div className="flex shrink-0 gap-1">
                <button className="re-btn !w-auto px-2 py-1" disabled={busy || (!r.enabled && !d.allowed)}
                  title={r.enabled ? "Pause (free)" : d.allowed ? "Run it again — it will act for you" : "Restarting a rule needs StatZ"}
                  aria-label={r.enabled ? "Pause rule" : "Restart rule"}
                  onClick={() => send(`${url}${r.id}/`, { method: "PATCH", body: { enabled: !r.enabled } })}>
                  {r.enabled ? <Pause size={12} /> : <Play size={12} />}
                </button>
                <button className="re-btn !w-auto px-2 py-1 text-mcz-ember" disabled={busy} title="Delete (free)" aria-label="Delete rule"
                  onClick={() => window.confirm(`Delete this rule?\n\n${r.sentence}`) && send(`${url}${r.id}/`, { method: "DELETE" })}>
                  <Trash2 size={12} />
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>

      {d.can_edit && !d.allowed && (
        <div className="space-y-1">
          <p className="text-white/70">{d.locked}</p>
          <StatzSample what="Sonday automations" />
        </div>
      )}

      {d.can_edit && d.allowed && !full && (
        <div className="space-y-1 rounded-lg border border-white/10 p-2">
          <p className="font-semibold text-white/80">Add a rule</p>
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-white/60">When</span>
            <select aria-label="When" className={sel} value={f.trigger} onChange={(e) => setF({ ...f, trigger: e.target.value, trigger_column: "" })}>
              <option value="">pick…</option>
              {d.triggers.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
            </select>
            {(tNeed === "column" || tNeed === "column_optional") && (
              <select aria-label="Which column" className={sel} value={f.trigger_column} onChange={set("trigger_column")}>
                <option value="">{tNeed === "column" ? "which column…" : "in any column"}</option>
                {cols.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-white/60">then</span>
            <select aria-label="Then" className={sel} value={f.action}
              onChange={(e) => setF({ ...f, action: e.target.value, action_column: "", action_user: "", action_value: "" })}>
              <option value="">pick…</option>
              {d.actions.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}
            </select>
            {aNeed === "column" && (
              <select aria-label="Move to" className={sel} value={f.action_column} onChange={set("action_column")}>
                <option value="">to which column…</option>
                {cols.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            )}
            {aNeed === "person_optional" && (
              <select aria-label="Who" className={sel} value={f.action_user} onChange={set("action_user")}>
                <option value="">everyone on the board</option>
                {d.people.map((p) => <option key={p} value={p}>@{p}</option>)}
              </select>
            )}
            {aNeed === "color" && (
              <select aria-label="Colour" className={sel} value={f.action_value} onChange={set("action_value")}>
                <option value="">which colour…</option>
                {colors.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            )}
            {aNeed === "days" && (
              <label className="flex items-center gap-1">
                <input aria-label="Days" type="number" min="0" max="365" className="neon-input !w-20 !py-1 text-xs"
                  value={f.action_value} onChange={set("action_value")} /> days
              </label>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button className="re-btn re-btn-primary !w-auto px-3 py-1 text-xs" disabled={busy || !!missing}
              onClick={async () => { if (await send(url, { method: "POST", body: ruleBody(f, d.triggers, d.actions) })) setF(EMPTY_RULE); }}>
              {busy ? <Loader2 size={12} className="inline animate-spin" /> : null} Add rule · free
            </button>
            {missing && f.trigger && <span className="text-white/50">{missing}</span>}
          </div>
        </div>
      )}
      {d.can_edit && d.allowed && full && <p className="text-white/55">This board holds {d.max} rules. Delete one to add another.</p>}
      {!d.can_edit && <p className="text-white/50">Only the owner and editors can change rules.</p>}

      {err && <p role="alert" className="text-mcz-ember">{err}</p>}
      <p className="text-[10px] text-white/45">{d.note}</p>
    </div>
  );
}
