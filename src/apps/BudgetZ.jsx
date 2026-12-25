// BudgetZ — money in, money out, a limit per category, what is left.
//
// Free at every tier and typed by hand. StatZ adds the bank (Stripe Financial Connections): you sign
// in inside Stripe's window and transactions arrive on their own. The tier buys the convenience,
// never the budget. It adds up what was entered or imported and decides nothing — no score, no advice.
// Wave 5: split a line across categories (✂️), parts add to the line exactly.
// Wave 1: edit a line, import a bank's CSV (always previewed first), export, this month against last, search.
// Every rule and sentence is the server's (budgetz.py); budgetImport.js only words it. All of it is free.
// The server's `link_note` says who may link before anything is pressed; the screen never works out a tier.
import { useCallback, useEffect, useRef, useState } from "react";
import DateLink from "../components/DateLink.jsx";
import { Loader2, Pencil, Scissors, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { saveText } from "../download.js";
import BudgetRules from "../components/BudgetRules.jsx";
import BudgetGoals from "../components/BudgetGoals.jsx";
import BudgetCatRules from "../components/BudgetCatRules.jsx";
import BudgetSplit from "../components/BudgetSplit.jsx";
import BudgetTrends from "../components/BudgetTrends.jsx";
import { ROLLOVER_HELP, carriedLine } from "../budgetTrends.js";
import { usd, compareLine, changeText, previewLine, canImport, importBody, editBody, isArrived, listQuery } from "../budgetImport.js";
const thisMonth = () => new Date().toISOString().slice(0, 7);

function loadStripeJs() {
  if (window.Stripe) return Promise.resolve(window.Stripe);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://js.stripe.com/v3/";
    s.onload = () => resolve(window.Stripe);
    s.onerror = () => reject(new Error("Couldn't load Stripe."));
    document.head.appendChild(s);
  });
}

export default function BudgetZ() {
  const [month, setMonth] = useState(thisMonth());
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ kind: "expense", amount: "", category: "Food", note: "" });
  const [filt, setFilt] = useState({ q: "", category: "" });
  const linesRef = useRef(null);
  const toLines = () => linesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const [qNow, setQNow] = useState("");           // the debounced search actually asked for
  const [cmp, setCmp] = useState(null);
  const [edit, setEdit] = useState(null);         // { id, arrived, line, form }
  const [split, setSplit] = useState(null);       // the line being divided (wave 5)
  const [imp, setImp] = useState({ text: "", neg: true, preview: null });
  const [note, setNote] = useState("");
  // The bank card's own message. `err` renders at the top of the screen, which is off-screen by the time somebody
  // is pressing Link a bank, so a failure there looked like a button that did nothing.
  const [bankMsg, setBankMsg] = useState("");

  useEffect(() => { const h = setTimeout(() => setQNow(filt.q), 300); return () => clearTimeout(h); }, [filt.q]);
  const load = useCallback(() => api(`/api/economy/budgetz/${listQuery(month, { q: qNow, category: filt.category })}`)
    .then((r) => { setD(r); setErr(""); }).catch((e) => setErr(e.message || "Couldn't load.")), [month, qNow, filt.category]);
  useEffect(() => { load(); }, [load]);
  const loadCmp = useCallback(() => api(`/api/economy/budgetz/compare/?month=${month}`).then(setCmp).catch(() => setCmp(null)), [month]);
  useEffect(() => { loadCmp(); }, [loadCmp]);

  const add = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api("/api/economy/budgetz/", { method: "POST", body: { ...form, on: `${month}-${month === thisMonth() ? new Date().toISOString().slice(8, 10) : "01"}` } });
      setD(r); loadCmp(); setForm((f) => ({ ...f, amount: "", note: "" })); setErr("");
    } catch (e2) { setErr(e2.message || "Couldn't add that."); } finally { setBusy(false); }
  };
  const del = async (id) => { try { await api(`/api/economy/budgetz/line/${id}/`, { method: "DELETE" }); load(); loadCmp(); } catch (e) { setErr(e.message); } };
  const startEdit = (l) => setEdit({ id: l.id, line: l, form: { kind: l.kind, category: l.category, amount: (l.amount_cents / 100).toFixed(2), on: l.on, note: l.note || "", arrived: isArrived(l) } });
  const saveEdit = async () => {
    const body = editBody(edit.line, edit.form);
    if (!Object.keys(body).length) { setEdit(null); return; }
    setBusy(true);
    try { await api(`/api/economy/budgetz/line/${edit.id}/`, { method: "PATCH", body }); setEdit(null); setErr(""); await load(); loadCmp(); }
    catch (e) { setErr(e.message || "Couldn't save that."); } finally { setBusy(false); }
  };
  const exportFile = async (file) => {
    try { saveText(await api(`/api/economy/budgetz/export/?month=${month}&file=${file}`)); setNote(""); }
    catch (e) { setErr(e.message || "Couldn't make the file."); }
  };
  const pickFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => setImp({ text: String(r.result || ""), neg: true, preview: null });
    r.readAsText(f);
    e.target.value = "";
  };
  const previewImport = async (neg = imp.neg) => {
    setBusy(true);
    try { const p = await api("/api/economy/budgetz/import/", { method: "POST", body: importBody(imp.text, { dry: true, negativeIsExpense: neg }) }); setImp((s) => ({ ...s, neg, preview: p })); setErr(""); }
    catch (e) { setImp((s) => ({ ...s, preview: null })); setErr(e.message || "Couldn't read that file."); } finally { setBusy(false); }
  };
  const runImport = async () => {
    setBusy(true);
    try {
      const r = await api("/api/economy/budgetz/import/", { method: "POST", body: importBody(imp.text, { dry: false, negativeIsExpense: imp.neg }) });
      setImp({ text: "", neg: true, preview: null });
      setNote(`Imported ${r.added} line${r.added === 1 ? "" : "s"}.${r.refused_full_month ? ` ${r.refused_full_month} didn't fit — that month is full.` : ""}`);
      setErr(""); await load(); loadCmp();
    } catch (e) { setErr(e.message || "Couldn't import."); } finally { setBusy(false); }
  };
  // Rollover is its own press, beside the limit and not inside the prompt: a checkbox that says what it does before it is ticked.
  const setRollover = async (category, on) => {
    try { setD(await api(`/api/economy/budgetz/limit/?month=${month}`, { method: "PUT", body: { category, rollover: on } })); setErr(""); }
    catch (e) { setErr(e.message || "Couldn't change that."); }
  };
  const setLimit = async (category) => {
    const v = window.prompt(`Monthly limit for ${category} in dollars (blank clears it)`);
    if (v === null) return;
    try { setD(await api(`/api/economy/budgetz/limit/?month=${month}`, { method: "PUT", body: { category, amount: v } })); }
    catch (e) { setErr(e.message); }
  };

  const link = async () => {
    setBusy(true);
    setBankMsg("Opening Stripe…");
    try {
      const s = await api("/api/economy/budgetz/bank/session/", { method: "POST", body: {} });
      const Stripe = await loadStripeJs();
      const res = await Stripe(s.publishable_key).collectFinancialConnectionsAccounts({ clientSecret: s.client_secret });
      if (res.error) throw new Error(res.error.message);
      const accounts = (res.financialConnectionsSession?.accounts || []).map((a) => ({ id: a.id, label: a.display_name || a.institution_name }));
      await api("/api/economy/budgetz/bank/link/", { method: "POST", body: { accounts } });
      const r = await api("/api/economy/budgetz/bank/sync/", { method: "POST", body: {} });
      setD(r); setErr("");
      setBankMsg(r.added ? `Linked. Imported ${r.added}.` : "Linked. Nothing new to import yet.");
    } catch (e) { setBankMsg(e.message || "Couldn't link the bank."); } finally { setBusy(false); }
  };
  const earnings = async () => {
    setBusy(true);
    try { const r = await api("/api/economy/budgetz/earnings/", { method: "POST", body: {} }); setD(r); setErr(r.added ? `Imported ${r.added} from your Music ConnectZ money.` : "Nothing new to import."); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const sync = async () => {
    setBusy(true);
    try { const r = await api("/api/economy/budgetz/bank/sync/", { method: "POST", body: {} }); setD(r); setErr(`Imported ${r.added} new.`); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  if (!d) return err ? <p className="text-[12px] text-mcz-ember">{err}</p> : <Loader2 className="animate-spin text-white/50" size={18} />;
  const cats = d.categories.map((c) => c.category);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-white">BudgetZ <span className="text-white/50">(planner for finances)</span></h2>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="neon-input !w-auto" />
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="re-card"><p className="text-[11px] text-white/50">In</p><p className="font-bold text-emerald-300">{usd(d.income_cents)}</p></div>
        <div className="re-card"><p className="text-[11px] text-white/50">Out</p><p className="font-bold text-mcz-ember">{usd(d.spent_cents)}</p></div>
        <div className="re-card"><p className="text-[11px] text-white/50">Left</p><p className={`font-bold ${d.left_cents < 0 ? "text-mcz-ember" : "text-white"}`}>{usd(d.left_cents)}</p></div>
      </div>

      <BudgetGoals />
      <BudgetCatRules cats={cats} onChange={() => { load(); loadCmp(); }} />
      <BudgetTrends month={month} onMonth={(m) => { setMonth(m); toLines(); }} onCategory={(c) => { setFilt({ q: "", category: c }); toLines(); }} />

      <BudgetRules month={month} onChange={() => { load(); loadCmp(); }} />

      {cmp && (
        <div className="re-card space-y-1" data-tour="budgetz-compare">
          <p className="text-sm font-semibold text-white">This month against last</p>
          {cmp.prev ? (
            <>
              <p className="text-[12px] text-white/70">{compareLine(cmp)}</p>
              {cmp.categories.slice(0, 4).map((c) => (
                <p key={c.category} className="text-[12px] text-white/60">{c.category}: {usd(c.spent_cents)} (last month {usd(c.prev_spent_cents)}, {changeText(c.change_cents)})</p>
              ))}
              <p className="text-[11px] text-white/45">{cmp.note}</p>
            </>
          ) : <p className="text-[12px] text-white/60">{compareLine(cmp)}</p>}
        </div>
      )}

      <form onSubmit={add} className="re-card flex flex-wrap items-end gap-2">
        <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })} className="neon-input !w-auto" data-nomemo="true">
          <option value="expense">Money out</option><option value="income">Money in</option>
        </select>
        <input value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} inputMode="decimal" placeholder="$ amount" className="neon-input !w-28" />
        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="neon-input !w-auto" data-nomemo="true">
          {cats.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="note (optional)" maxLength={120} className="neon-input flex-1" />
        <button disabled={busy || !form.amount} className="pill">Add</button>
      </form>
      {err && <p className="text-[12px] text-mcz-ember">{err}</p>}

      <div className="space-y-1.5">
        {d.categories.filter((c) => c.limit_cents != null || c.spent_cents > 0).map((c) => (
          <div key={c.category} className="space-y-0.5">
            <button type="button" onClick={() => setLimit(c.category)} className="re-card flex w-full items-center justify-between text-left">
              <span className="text-sm text-white">{c.category}</span>
              <span className={`text-[12px] ${c.over ? "text-mcz-ember" : "text-white/60"}`}>
                {usd(c.spent_cents)}{c.limit_cents != null ? ` of ${usd(c.available_cents ?? c.limit_cents)}` : " · set a limit"}
              </span>
            </button>
            {c.limit_cents != null && (
              <label className="flex flex-wrap items-center gap-x-2 gap-y-0.5 px-2 text-[11px] text-white/60" title={ROLLOVER_HELP}>
                <input type="checkbox" checked={!!c.rollover} onChange={(e) => setRollover(c.category, e.target.checked)} />
                Carry unspent to next month <span className="font-semibold text-emerald-300">· free</span>
                {c.rollover && <span className="text-white/50">{carriedLine(c)}</span>}
              </label>
            )}
          </div>
        ))}
      </div>
      {d.categories.some((c) => c.limit_cents != null) && d.rollover_note && <p className="text-[11px] leading-relaxed text-white/45">{d.rollover_note}</p>}

      <div className="re-card space-y-2">
        <p className="text-sm font-semibold text-white">Your Music ConnectZ money · free</p>
        <p className="text-[12px] text-white/60">Royalties and rewards you earned, and what you paid members, from your own wallet history — added once each. Cash moved into the wallet or out to a bank isn't counted as income or spending.</p>
        <button className="pill" disabled={busy} onClick={earnings}>Import my earnings</button>
      </div>

      <div className="re-card space-y-2" data-tour="budgetz-import">
        <p className="text-sm font-semibold text-white">Import a bank's CSV · free</p>
        <p className="text-[12px] text-white/60">Download your bank's CSV, pick it here or paste it. You see how it was read first; nothing is added until you press Import. Doing it twice adds nothing twice.</p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="pill cursor-pointer">Pick a file<input type="file" accept=".csv,text/csv,text/plain" className="hidden" onChange={pickFile} /></label>
          <button className="pill" disabled={busy || !imp.text.trim()} onClick={() => previewImport()}>Preview · free</button>
        </div>
        <textarea value={imp.text} onChange={(e) => setImp({ text: e.target.value, neg: imp.neg, preview: null })} rows={3} placeholder="Date,Description,Amount" className="neon-input w-full font-mono text-[11px]" />
        {imp.preview && (
          <div className="space-y-1 text-[12px]">
            <p className="text-white">{previewLine(imp.preview)}</p>
            <p className="text-white/70"><span className="text-emerald-300">+{usd(imp.preview.income_cents)}</span> in · <span className="text-mcz-ember">−{usd(imp.preview.spent_cents)}</span> out</p>
            <p className="text-white/60">{imp.preview.sign_note}{" "}
              <button type="button" className="underline" onClick={() => previewImport(!imp.neg)}>{imp.neg ? "My bank shows spending as positive" : "Switch back"}</button></p>
            {imp.preview.sample.map((s, i) => (
              <p key={i} className="text-white/55">{s.on} · {s.category}{s.note ? ` · ${s.note}` : ""} · {s.kind === "income" ? "+" : "−"}{usd(s.amount_cents)}</p>
            ))}
            {imp.preview.rejected.map((r) => <p key={r.row} className="text-mcz-ember">Row {r.row}: {r.why}</p>)}
            <button className="pill" disabled={busy || !canImport(imp.preview)} onClick={runImport}>Import {imp.preview.new} line{imp.preview.new === 1 ? "" : "s"} · free</button>
            <p className="text-[11px] text-white/45">{imp.preview.note}</p>
          </div>
        )}
        {note && <p className="text-[12px] text-emerald-300">{note}</p>}
        <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-2">
          <span className="text-[12px] text-white/60">Take {month} out · free:</span>
          <button className="pill" onClick={() => exportFile("csv")}>CSV</button>
          <button className="pill" onClick={() => exportFile("json")}>JSON</button>
        </div>
      </div>

      <div className="re-card space-y-2">
        <p className="text-sm font-semibold text-white">Bank</p>
        <p className="text-[12px] text-white/60">{d.link_note}</p>
        {d.banks.map((b) => <p key={b.id} className="text-[12px] text-white/70">🏦 {b.label || "Linked account"}</p>)}
        {bankMsg && <p role="status" className="text-[12px] text-mcz-ember">{bankMsg}</p>}
        {d.can_link && (
          <div className="flex gap-2">
            <button className="pill" disabled={busy} onClick={link}>Link a bank</button>
            {!!d.banks.length && <button className="pill" disabled={busy} onClick={sync}>Import new</button>}
          </div>
        )}
        {!!d.banks.length && <p className="text-[11px] text-white/55">A bank line you delete comes back on the next import.</p>}
      </div>

      <div ref={linesRef} className="flex scroll-mt-24 flex-wrap items-center gap-2" data-tour="budgetz-search">
        <input value={filt.q} onChange={(e) => setFilt({ ...filt, q: e.target.value })} placeholder="Search notes and categories" className="neon-input flex-1" maxLength={60} />
        <select value={filt.category} onChange={(e) => setFilt({ ...filt, category: e.target.value })} className="neon-input !w-auto" data-nomemo="true">
          <option value="">All categories</option>
          {cats.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {d.filter && <p className="text-[11px] text-white/55">Showing {d.matched} of {d.lines_in_month} lines. In, Out and Left above are the whole month.</p>}

      <div className="space-y-1">
        {d.lines.map((l) => (split?.id === l.id ? (
          <BudgetSplit key={l.id} line={l} cats={cats} onClose={() => setSplit(null)} onDone={async () => { setSplit(null); await load(); loadCmp(); }} />
        ) : edit?.id === l.id ? (
          <div key={l.id} className="re-card space-y-2 text-[12px]">
            {edit.form.arrived
              ? <p className="text-white/60">This line came from {l.source === "bank" ? "your bank" : l.source === "csv" ? "a CSV" : "Music ConnectZ"}, so its amount, date and direction stay as they arrived. You can change its category and note.</p>
              : (
                <div className="flex flex-wrap gap-2">
                  <select value={edit.form.kind} onChange={(e) => setEdit({ ...edit, form: { ...edit.form, kind: e.target.value } })} className="neon-input !w-auto" data-nomemo="true">
                    <option value="expense">Money out</option><option value="income">Money in</option>
                  </select>
                  <input value={edit.form.amount} onChange={(e) => setEdit({ ...edit, form: { ...edit.form, amount: e.target.value } })} inputMode="decimal" className="neon-input !w-24" aria-label="Amount" />
                  <input type="date" value={edit.form.on} onChange={(e) => setEdit({ ...edit, form: { ...edit.form, on: e.target.value } })} className="neon-input !w-auto" aria-label="Date" />
                </div>
              )}
            <div className="flex flex-wrap gap-2">
              <select value={edit.form.category} onChange={(e) => setEdit({ ...edit, form: { ...edit.form, category: e.target.value } })} className="neon-input !w-auto" data-nomemo="true">
                {[...new Set([...cats, edit.form.category])].map((c) => <option key={c}>{c}</option>)}
              </select>
              <input value={edit.form.note} onChange={(e) => setEdit({ ...edit, form: { ...edit.form, note: e.target.value } })} maxLength={120} placeholder="note" className="neon-input flex-1" />
            </div>
            <div className="flex gap-2">
              <button className="pill" disabled={busy} onClick={saveEdit}>Save · free</button>
              <button className="pill" onClick={() => setEdit(null)}>Cancel</button>
            </div>
          </div>
        ) : (
          <div key={l.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/5 px-2 py-1.5 text-[12px]">
            <span className="min-w-0 break-words text-white/70"><DateLink day={l.on}>{l.on.slice(5)}</DateLink> · {l.category}{l.note ? ` · ${l.note}` : ""}{l.source === "bank" ? " 🏦" : l.source === "mcz" ? " 🎵" : l.source === "csv" ? " 📄" : l.source === "rule" ? " 🔁" : l.source === "split" ? " ✂️" : ""}</span>
            <span className="flex shrink-0 items-center gap-2">
              <span className={l.kind === "income" ? "text-emerald-300" : "text-mcz-ember"}>{l.kind === "income" ? "+" : "−"}{usd(l.amount_cents)}</span>
              <button type="button" aria-label="Split across categories" title="Split across categories" onClick={() => { setEdit(null); setSplit(l); }}><Scissors size={13} className="text-white/55" /></button>
              <button type="button" aria-label="Edit" onClick={() => { setSplit(null); startEdit(l); }}><Pencil size={13} className="text-white/55" /></button>
              <button type="button" aria-label="Delete" onClick={() => del(l.id)}><Trash2 size={13} className="text-white/55" /></button>
            </span>
          </div>
        )))}
        {!d.lines.length && <p className="text-[12px] text-white/55">{d.filter ? "No line matches." : "Nothing this month yet."}</p>}
      </div>
    </div>
  );
}
