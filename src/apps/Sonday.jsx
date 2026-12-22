import DateLink from "../components/DateLink.jsx";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Globe, Loader2, Lock, Plus, Trash2, UserPlus, X } from "lucide-react";
import { api } from "../api.js";
import { IconImg } from "../IconImg.jsx";
import CharLimit from "../CharLimit.jsx";
import { useCharLimit } from "../limits.js";
import MemberName from "../MemberName.jsx";
import { goToSpot } from "../goto.js";
import { useDragReorder, DragGrip } from "../useDragReorder.jsx";
import { CalendarView, Filters, SWATCH, TableView, TimelineView, filterCards } from "../components/SondayViews.jsx";
import { VIEW_KEYS, slipWords } from "../sondayViews.js";
import SondayAutomations from "../components/SondayAutomations.jsx";
import { CardNotes, FieldInputs, FieldManager } from "../components/SondayFields.jsx";
import { valuesBody } from "../sondayFields.js";
import { FormFill, FormManager } from "../components/SondayForms.jsx";
import SondayDashboard from "../components/SondayDashboard.jsx";
import { readFormToken } from "../sondayForms.js";

// Sonday — boards for the work in flight. Columns, cards, and who may touch them.
//
// The backend (sonday.py) existed with no screen, and with card endpoints any
// member could edit by id; that was fixed server-side first. This screen
// decides nothing about access — it renders `my_role` and hides the controls
// a viewer can't use, and the server refuses them either way.
//
// What it says up front:
//   * how many boards your tier keeps, BEFORE "New board" (the server's count);
//   * who can see a board — private, shared, or public — on the board itself;
//   * where a card goes: a linked card is a button, never just a label.

const BASE = "/api/economy/sonday/";
// The view a member last used on this device. Storage can throw (private mode),
// and then the Board view is simply where it opens.
const VIEW_KEY = "mcz_sonday_view";
const readView = () => { try { const v = localStorage.getItem(VIEW_KEY); return VIEW_KEYS.includes(v) ? v : "board"; } catch { return "board"; } };
const writeView = (v) => { try { localStorage.setItem(VIEW_KEY, v); } catch { /* the view still changes */ } };
const VIEW_FALLBACK = [
  { key: "board", label: "Board" }, { key: "table", label: "Table" },
  { key: "timeline", label: "Timeline" }, { key: "calendar", label: "Calendar" },
];
// Where a card can open. A tab plus its data-tour anchor, so the jump lands on
// the control, not the top of the app.
const DESTS = [
  ["postz", "composer", "PostZ — write a post"],
  ["collabz", "collabz-deals", "CollabZ — your deals"],
  ["battlez", "", "BattleZ"],
  ["distributez", "distributez-releases", "DistributeZ — releases"],
  ["singz", "", "SingZ coach"],
  ["rapz", "", "RapZ coach"],
  ["directz", "", "DirectZ"],
  ["journalz", "", "JournalZ"],
];

function openCard(o) {
  if (!o) return;
  if (o.url) window.location.assign(o.url);
  else goToSpot(o.tab, o.target || undefined);
}

function QuotaLine({ q }) {
  if (!q) return null;
  if (q.per_tier == null) return <span className="text-emerald-300">Unlimited boards on your plan.</span>;
  const label = { free: "Free", premium: "Premium", statz: "StatZ" };
  const next = q.next_tier && `${label[q.next_tier] || q.next_tier} keeps ${q.next_per_tier == null ? "as many as you like" : q.next_per_tier}`;
  return (
    <span>
      <span className={q.left ? "text-emerald-300" : "text-mcz-ember"}>{q.used} of {q.per_tier}</span> boards used on{" "}
      {label[q.tier] || q.tier}.{q.used > q.per_tier ? " Every board you have stays; a new one waits until you're under." : ""}{" "}
      {next && <button className="re-link" onClick={() => goToSpot("membershipz", "membershipz-plans")}>{next}</button>}
    </span>
  );
}

// The agreed plan for one card: what was agreed, how far the live dates have moved
// from it, and the two presses that change it. Shown only when there is something
// true to say; the server states the slip, this only words it. Pressing "Agree"
// copies the SAVED dates, so it is disabled while the dates are edited but unsaved.
function PlanBlock({ card, canEdit, dirty, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const agreed = card.baseline_set_at != null;
  const planText = agreed
    ? [card.baseline_start && `${card.baseline_start} →`, card.baseline_due || "no due date"].filter(Boolean).join(" ")
    : null;
  const slip = slipWords(card);
  async function press(clear) {
    setBusy(true); setErr("");
    try {
      await api(`${BASE}cards/${card.id}/baseline/`, { method: "POST", body: clear ? { clear: true } : {} });
      onChanged();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  if (!canEdit && !agreed) return null;
  const noDates = !card.start_date && !card.due_date;
  return (
    <div className="rounded-lg border border-white/10 bg-black/30 p-2 text-[12px]">
      <p className="text-white/70">
        {agreed
          ? <>Agreed plan: <span className="text-white">{planText}</span>{slip && <> · <span className={card.due_slip_days > 0 ? "text-mcz-ember" : "text-emerald-300"}>{slip}</span></>}</>
          : "No plan agreed yet. Agreeing one keeps these dates as the plan, so a later change shows as a slip."}
      </p>
      {canEdit && (
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <button className="neon-btn !py-1 text-[11px]" disabled={busy || dirty || noDates}
            onClick={() => press(false)}>
            {agreed ? "Re-agree the plan to these dates · free" : "Agree this plan · free"}
          </button>
          {agreed && <button className="text-[11px] text-white/60 underline" disabled={busy} onClick={() => press(true)}>Clear the plan</button>}
          {dirty && <span className="text-[11px] text-white/50">Save the dates first; the plan copies what is saved.</span>}
          {!dirty && noDates && <span className="text-[11px] text-white/50">Give it a start or a due date first.</span>}
        </div>
      )}
      {err && <p className="mt-1 text-[11px] text-mcz-ember">{err}</p>}
    </div>
  );
}

function CardEditor({ card, columns, canEdit, fields = [], people = [], onClose, onSaved }) {
  const cl = useCharLimit();
  const destOf = () => {
    if (card.linked_target?.startsWith("/")) return "url";
    return card.linked_app_key || "";
  };
  const [f, setF] = useState({
    title: card.title, description: card.description || "", color: card.color || "",
    start_date: card.start_date || "", due_date: card.due_date || "", dest: destOf(), url: card.linked_target?.startsWith("/") ? card.linked_target : "",
  });
  const [vals, setVals] = useState(card.values || {});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function save() {
    setBusy(true); setErr("");
    const d = DESTS.find(([k]) => k === f.dest);
    const link = f.dest === "url" ? { linked_app_key: "", linked_target: f.url.trim() }
      : d ? { linked_app_key: d[0], linked_target: d[1] } : { linked_app_key: "", linked_target: "" };
    try {
      await api(`${BASE}cards/${card.id}/`, { method: "PATCH", body: {
        title: f.title, description: f.description, color: f.color,
        start_date: f.start_date || null, due_date: f.due_date || null, ...link,
        ...(fields.length ? { values: valuesBody(fields, card.values || {}, vals) } : {}) } });
      onSaved();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  async function drop() {
    if (!window.confirm(`Delete the card “${card.title}”? It can't be undone.`)) return;
    setBusy(true); setErr("");
    try { await api(`${BASE}cards/${card.id}/`, { method: "DELETE" }); onSaved(); }
    catch (e) { setErr(e.message); setBusy(false); }
  }
  const col = columns.find((c) => c.id === card.column);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center" onClick={onClose}>
      <div className="neon-frame max-h-[90vh] w-full max-w-lg space-y-3 overflow-y-auto bg-mcz-bg p-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <p className="text-xs text-white/50">{col?.label || "No column"}{card.created_by_display ? ` · added by @${card.created_by_display}` : ""}</p>
          <button onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        <input className="neon-input w-full font-semibold" value={f.title} disabled={!canEdit} maxLength={500}
          onChange={(e) => setF({ ...f, title: e.target.value })} />
        <textarea className="neon-input min-h-24 w-full text-sm" value={f.description} disabled={!canEdit}
          placeholder="Notes, lyrics, what's left to do…"
          maxLength={cl.unlimited ? undefined : cl.limit}
          onChange={(e) => setF({ ...f, description: cl.clamp(e.target.value) })} />
        {canEdit && <CharLimit cl={cl} value={f.description} />}
        <div className="grid grid-cols-2 gap-2">
          <label className="text-[11px] text-white/50">Start
            <input type="date" className="neon-input !py-1.5 text-sm" value={f.start_date} disabled={!canEdit}
              max={f.due_date || undefined} onChange={(e) => setF({ ...f, start_date: e.target.value })} />
          </label>
          <label className="text-[11px] text-white/50">Due
            <input type="date" className="neon-input !py-1.5 text-sm" value={f.due_date} disabled={!canEdit}
              min={f.start_date || undefined} onChange={(e) => setF({ ...f, due_date: e.target.value })} />
          </label>
        </div>
        {f.start_date && f.due_date && f.start_date > f.due_date && (
          <p className="text-[11px] text-mcz-ember">The start is after the due date — the server won't save that.</p>
        )}
        <PlanBlock card={card} canEdit={canEdit} dirty={f.start_date !== (card.start_date || "") || f.due_date !== (card.due_date || "")}
          onChanged={onSaved} />
        <FieldInputs fields={fields} people={people} draft={vals} setDraft={setVals} canEdit={canEdit} />
        <div className="grid gap-2">
          <div className="text-[11px] text-white/50">Colour
            <div className="mt-1 flex flex-wrap gap-1">
              <button disabled={!canEdit} onClick={() => setF({ ...f, color: "" })}
                className={`h-6 w-6 rounded-full border ${!f.color ? "border-white" : "border-white/20"}`} aria-label="No colour" />
              {Object.entries(SWATCH).map(([k, cls]) => (
                <button key={k} disabled={!canEdit} onClick={() => setF({ ...f, color: k })} aria-label={k}
                  className={`h-6 w-6 rounded-full ${cls} ${f.color === k ? "ring-2 ring-white" : ""}`} />
              ))}
            </div>
          </div>
        </div>
        <label className="block text-[11px] text-white/50">Opens
          <select className="neon-input !py-1.5 text-sm" value={f.dest} disabled={!canEdit}
            onChange={(e) => setF({ ...f, dest: e.target.value })}>
            <option value="">Nothing — just a note</option>
            <option value="url">A post or page link (/p/…)</option>
            {DESTS.map(([k, , label]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </label>
        {f.dest === "url" && (
          <input className="neon-input w-full text-sm" placeholder="/p/123" value={f.url} disabled={!canEdit}
            onChange={(e) => setF({ ...f, url: e.target.value })} />
        )}
        {card.open_in && (
          <button className="re-link text-xs" onClick={() => openCard(card.open_in)}>
            Open it <ExternalLink size={10} className="inline" />
          </button>
        )}
        <CardNotes cardId={card.id} />
        {card.activities?.length > 0 && (
          <ul className="space-y-0.5 border-t border-white/10 pt-2 text-[11px] text-white/60">
            {card.activities.map((a) => (
              <li key={a.id}>
                @{a.user_display || "someone"} {a.action}
                {a.action === "moved" ? ` ${a.from_column || "—"} → ${a.to_column}` : ""}
                {" · "}{new Date(a.created_at).toLocaleDateString()}
              </li>
            ))}
          </ul>
        )}
        {err && <p role="alert" className="text-xs text-mcz-ember">{err}</p>}
        {canEdit && (
          <div className="flex justify-between gap-2">
            <button className="re-btn !w-auto px-3 py-1.5 text-xs text-mcz-ember" disabled={busy} onClick={drop}>
              <Trash2 size={12} className="inline" /> Delete card
            </button>
            <button className="neon-btn-primary !w-auto px-4 py-1.5 text-xs" disabled={busy || !f.title.trim()} onClick={save}>
              {busy ? <Loader2 className="animate-spin" size={12} /> : "Save"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Members({ board }) {
  const [perms, setPerms] = useState(null);
  const [who, setWho] = useState("");
  const [role, setRole] = useState("editor");
  const [err, setErr] = useState("");
  const load = () => api(`${BASE}${board.id}/permissions/`).then(setPerms).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [board.id]);

  async function invite(e) {
    e.preventDefault(); setErr("");
    try { await api(`${BASE}${board.id}/invite_user/`, { method: "POST", body: { username: who.trim(), role } }); setWho(""); load(); }
    catch (e2) { setErr(e2.message); }
  }
  async function remove(p) {
    try { await api(`${BASE}${board.id}/members/${p.user}/`, { method: "DELETE" }); load(); }
    catch (e) { setErr(e.message); }
  }

  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-3 text-xs">
      <p className="font-semibold">Who's on this board</p>
      <ul className="space-y-1">
        <li className="flex justify-between"><span>@{board.user_display}</span><span className="text-white/60">owner</span></li>
        {(perms || []).map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-2">
            <MemberName username={p.user_display} bare />
            <span className="flex items-center gap-2 text-white/60">{p.role}
              <button onClick={() => remove(p)} aria-label={`Remove ${p.user_display}`}><X size={12} /></button>
            </span>
          </li>
        ))}
      </ul>
      <form className="flex flex-wrap items-center gap-1" onSubmit={invite}>
        <input className="neon-input !w-36 !py-1 text-xs" placeholder="@member" value={who} onChange={(e) => setWho(e.target.value)} />
        <select aria-label="Role" data-nomemo="true" className="neon-input !w-auto !py-1 text-xs" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="editor">can edit</option>
          <option value="viewer">can view</option>
        </select>
        <button className="re-btn !w-auto px-2 py-1 text-xs" disabled={!who.trim()} type="submit"><UserPlus size={12} className="inline" /> Add</button>
      </form>
      <p className="text-white/55">They get a notification. Editors move and edit cards; viewers only look.</p>
      {err && <p role="alert" className="text-mcz-ember">{err}</p>}
    </div>
  );
}

function Board({ id, onBack, onGone, meta }) {
  const [b, setB] = useState(null);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState({});
  const [newCol, setNewCol] = useState("");
  const [showMembers, setShowMembers] = useState(false);
  const [showAuto, setShowAuto] = useState(false);
  const [showFields, setShowFields] = useState(false);
  const [showForms, setShowForms] = useState(false);
  const [showDash, setShowDash] = useState(false);
  const [drag, setDrag] = useState(null);
  const [view, setViewState] = useState(readView);
  const setView = (v) => { setViewState(v); writeView(v); };
  const [filt, setFilt] = useState({ q: "", column: "", color: "", when: "" });
  // A finger has no HTML5 drag-and-drop, so the card's ⋮⋮ grip carries it across columns
  // with the same pointer drag every other list uses; a mouse can still drag the card.
  const colDnd = useDragReorder("sonday-col", (from, to) => {
    const card = drag; setDrag(null);
    const col = [...(b?.columns || [])].sort((x, y) => x.position - y.position)[to];
    if (card && col && card.column !== col.id) move(card, col);
  });

  const load = () => api(`${BASE}${id}/`).then((d) => { setB(d); setErr(""); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [id]);

  const run = async (fn) => { setErr(""); try { await fn(); await load(); } catch (e) { setErr(e.message); } };
  if (!b) return err ? <p className="text-sm text-mcz-ember">{err}</p> : <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading board…</p>;

  const canEdit = b.my_role === "owner" || b.my_role === "editor";
  const owner = b.my_role === "owner";
  const cols = [...b.columns].sort((x, y) => x.position - y.position);
  const cardsIn = (cid) => b.cards.filter((c) => c.column === cid).sort((x, y) => x.position - y.position);
  const move = (card, col) => run(() => api(`${BASE}cards/${card.id}/move/`, { method: "POST", body: { column_id: col.id } }));
  const addCard = (col) => {
    const title = (adding[col.id] || "").trim();
    if (!title) return;
    setAdding({ ...adding, [col.id]: "" });
    run(() => api(`${BASE}cards/`, { method: "POST", body: { board_id: b.id, column_id: col.id, title } }));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <button className="re-link text-xs" onClick={onBack}>← All boards</button>
          <h3 className="truncate text-xl font-bold">{b.name}</h3>
          <p className="flex items-center gap-1 text-[11px] text-white/50">
            {b.is_public ? <><Globe size={11} /> Public — any member can view it</> : <><Lock size={11} /> Only the people on it</>}
            {" · "}you're {b.my_role === "owner" ? "the owner" : `a ${b.my_role}`} · by @{b.user_display}
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          <button className="re-btn !w-auto px-3 py-1 text-xs" aria-expanded={showDash} onClick={() => setShowDash(!showDash)}>📊 Dashboard</button>
          {canEdit && <button className="re-btn !w-auto px-3 py-1 text-xs" aria-expanded={showForms} onClick={() => setShowForms(!showForms)}>📝 Forms</button>}
          <button className="re-btn !w-auto px-3 py-1 text-xs" aria-expanded={showFields} onClick={() => setShowFields(!showFields)}>🧩 Fields</button>
          <button className="re-btn !w-auto px-3 py-1 text-xs" aria-expanded={showAuto} onClick={() => setShowAuto(!showAuto)}>⚡ Automations</button>
          {owner && (
            <>
              <button className="re-btn !w-auto px-3 py-1 text-xs" onClick={() => setShowMembers(!showMembers)}><UserPlus size={12} className="inline" /> People</button>
              <button className="re-btn !w-auto px-3 py-1 text-xs"
                onClick={() => run(() => api(`${BASE}${b.id}/`, { method: "PATCH", body: { is_public: !b.is_public } }))}>
                {b.is_public ? "Make private" : "Make public"}
              </button>
              <button className="re-btn !w-auto px-3 py-1 text-xs text-mcz-ember"
                onClick={async () => { if (window.confirm(`Delete “${b.name}” and every card on it?`)) { await api(`${BASE}${b.id}/`, { method: "DELETE" }); onGone(); } }}>
                <Trash2 size={12} className="inline" /> Delete
              </button>
            </>
          )}
          {!owner && b.my_role !== "viewer" && (
            <span className="text-[11px] text-white/55">Shared with you</span>
          )}
        </div>
      </div>
      {showMembers && owner && <Members board={b} />}
      {showDash && <SondayDashboard boardId={b.id} />}
      {showForms && canEdit && <FormManager boardId={b.id} onChanged={load} />}
      {showFields && <FieldManager boardId={b.id} fields={b.fields || []} quota={b.field_quota} canEdit={canEdit} onChanged={load} />}
      {showAuto && <SondayAutomations boardId={b.id} cols={cols} colors={meta?.colors || Object.keys(SWATCH)} onChanged={load} />}
      {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}

      <div className="flex flex-wrap gap-1" role="tablist" aria-label="View" data-tour="sonday-views">
        {(meta?.views || VIEW_FALLBACK).map((v) => (
          <button key={v.key} role="tab" aria-selected={view === v.key} title={v.what || v.label}
            className={`re-btn !w-auto px-3 py-1 text-xs ${view === v.key ? "!border-mcz-cyan text-mcz-cyan" : ""}`}
            onClick={() => setView(v.key)}>{v.label}</button>
        ))}
      </div>
      {view !== "board" && (
        <>
          <Filters f={filt} setF={setFilt} cols={cols} colors={meta?.colors || Object.keys(SWATCH)} />
          {(() => {
            const shown = filterCards(b.cards, filt);
            const props = { cards: shown, cols, onOpen: setOpen, openCard, fields: b.fields || [], summary: b.field_summary || {} };
            const hidden = b.cards.length - shown.length;
            return (
              <>
                {hidden > 0 && <p className="text-[11px] text-white/50">{shown.length} of {b.cards.length} cards shown · {hidden} filtered out</p>}
                {view === "table" && <TableView {...props} />}
                {view === "timeline" && <TimelineView {...props} />}
                {view === "calendar" && <CalendarView {...props} />}
              </>
            );
          })()}
          {meta?.views_note && <p className="text-[10px] text-white/45">{meta.views_note}</p>}
        </>
      )}

      {view === "board" && <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2" data-tour="sonday-board">
        {cols.map((col, ci) => (
          <div key={col.id} data-drag={`sonday-col:${ci}`}
            className={`neon-frame w-64 shrink-0 snap-start space-y-2 p-2${colDnd.drag && colDnd.drag.over === ci && colDnd.drag.from !== ci ? " ring-1 ring-mcz-cyan/70" : ""}`}
            onDragOver={(e) => canEdit && drag && e.preventDefault()}
            onDrop={() => { if (drag && drag.column !== col.id) move(drag, col); setDrag(null); }}>
            <div className="flex items-center justify-between gap-1">
              <p className="truncate text-sm font-semibold">{col.label} <span className="text-white/50">{cardsIn(col.id).length}</span></p>
              {canEdit && cols.length > 1 && (
                <button className="text-white/30 hover:text-mcz-ember" aria-label={`Delete column ${col.label}`}
                  onClick={() => { if (window.confirm(`Delete the column “${col.label}”? Its cards move to “${cols.find((c) => c.id !== col.id).label}”.`)) run(() => api(`${BASE}${b.id}/columns/${col.id}/`, { method: "DELETE" })); }}>
                  <X size={12} />
                </button>
              )}
            </div>
            {cardsIn(col.id).map((card) => (
              <div key={card.id} draggable={canEdit} onDragStart={() => setDrag(card)}
                className="cursor-pointer rounded-xl border border-white/10 bg-black/40 p-2 text-sm hover:border-mcz-cyan/50"
                onClick={() => setOpen(card)}>
                <div className="flex items-start gap-1.5">
                  {canEdit && cols.length > 1 && (
                    <span onClick={(e) => e.stopPropagation()}>
                      <DragGrip label="Drag to another column" size={13} {...colDnd.grip(ci)}
                        onPointerDown={(e) => { setDrag(card); colDnd.grip(ci).onPointerDown(e); }} />
                    </span>
                  )}
                  {card.color && <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${SWATCH[card.color]}`} />}
                  <p className="min-w-0 flex-1 break-words">{card.title}</p>
                </div>
                <div className="mt-1 flex items-center justify-between gap-1 text-[10px] text-white/60">
                  <span>
                    {card.comments_n > 0 && <span className="mr-1" title="Notes on this card">💬 {card.comments_n}</span>}
                    {card.start_date && <span><DateLink day={card.start_date} /> → </span>}
                    {card.due_date && <span className={new Date(card.due_date) < new Date(new Date().toDateString()) ? "text-mcz-ember" : ""}>due <DateLink day={card.due_date} /></span>}
                    {card.open_in && (
                      <button className="re-link ml-1" onClick={(e) => { e.stopPropagation(); openCard(card.open_in); }}>
                        open <ExternalLink size={9} className="inline" />
                      </button>
                    )}
                  </span>
                  {canEdit && (
                    // Arrow buttons, not only drag: a phone has no drag-and-drop.
                    <span className="flex gap-0.5">
                      <button disabled={ci === 0} className="disabled:opacity-20" aria-label="Move left"
                        onClick={(e) => { e.stopPropagation(); move(card, cols[ci - 1]); }}><ChevronLeft size={14} /></button>
                      <button disabled={ci === cols.length - 1} className="disabled:opacity-20" aria-label="Move right"
                        onClick={(e) => { e.stopPropagation(); move(card, cols[ci + 1]); }}><ChevronRight size={14} /></button>
                    </span>
                  )}
                </div>
              </div>
            ))}
            {canEdit && (
              <form className="flex gap-1" onSubmit={(e) => { e.preventDefault(); addCard(col); }}>
                <input className="neon-input !py-1 text-xs" placeholder="+ Add a card" value={adding[col.id] || ""}
                  onChange={(e) => setAdding({ ...adding, [col.id]: e.target.value })} />
              </form>
            )}
          </div>
        ))}
        {canEdit && (
          <form className="w-48 shrink-0 space-y-1 p-2" onSubmit={(e) => {
            e.preventDefault(); const label = newCol.trim(); if (!label) return; setNewCol("");
            run(() => api(`${BASE}${b.id}/add_column/`, { method: "POST", body: { label, position: cols.length } }));
          }}>
            <input className="neon-input !py-1 text-xs" placeholder="+ New column" value={newCol} onChange={(e) => setNewCol(e.target.value)} />
          </form>
        )}
      </div>}

      {open && (
        <CardEditor card={b.cards.find((c) => c.id === open.id) || open} columns={cols} canEdit={canEdit}
          fields={b.fields || []} people={b.people || []}
          onClose={() => setOpen(null)} onSaved={() => { setOpen(null); load(); }} />
      )}
    </div>
  );
}

export default function Sonday() {
  const [boards, setBoards] = useState(null);
  const [meta, setMeta] = useState(null);
  const [err, setErr] = useState("");
  const [current, setCurrent] = useState(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  // A form link (/sonday?form=…) opens the form first, then drops its address so a reload
  // does not put the same form back in front of somebody who is done with it.
  const [formToken, setFormToken] = useState(() => readFormToken(typeof window === "undefined" ? "" : window.location.search));
  const closeForm = () => {
    setFormToken("");
    try { window.history.replaceState(null, "", window.location.pathname); } catch { /* the address stays; harmless */ }
  };

  const load = () => {
    api(BASE).then(setBoards).catch((e) => setErr(e.message));
    api(`${BASE}meta/`).then(setMeta).catch(() => setMeta(null));
  };
  useEffect(() => { load(); }, []);

  const q = meta?.quota;
  const full = q && q.left != null && q.left <= 0;

  async function create(e) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const b = await api(BASE, { method: "POST", body: { name: name.trim() || "Untitled Board" } });
      setName(""); load(); setCurrent(b.id);
    } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  }

  const mine = (boards || []).filter((b) => b.my_role === "owner");
  const shared = (boards || []).filter((b) => b.my_role !== "owner");

  if (formToken) {
    return (
      <div className="space-y-5">
        <header className="flex items-center gap-4">
          <IconImg icon="sonday.png" alt="Sonday" className="h-16 w-16 rounded-2xl object-cover shadow-neon" />
          <h2 className="font-display text-3xl font-extrabold text-mcz-cyan">Sonday</h2>
        </header>
        <FormFill token={formToken} onClose={closeForm} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-4">
        <IconImg icon="sonday.png" alt="Sonday" className="h-16 w-16 rounded-2xl object-cover shadow-neon" />
        <div>
          <h2 className="font-display text-3xl font-extrabold text-mcz-cyan">Sonday</h2>
          <p className="text-sm text-white/60">Your projects on a board — drafts to released, and who's on each one.</p>
        </div>
      </header>

      {current ? (
        <Board id={current} meta={meta} onBack={() => { setCurrent(null); load(); }} onGone={() => { setCurrent(null); load(); }} />
      ) : (
        <>
          <div className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-3 text-xs text-white/65">
            <p>Every new board starts with {meta?.default_columns?.join(" → ") || "four columns"}. Rename, add or remove columns to fit how you work.</p>
            <p><QuotaLine q={q} /></p>
            <form className="flex flex-wrap gap-2" onSubmit={create}>
              <input className="neon-input !w-56 !py-1.5 text-sm" placeholder="Board name — e.g. the EP" maxLength={255}
                value={name} onChange={(e) => setName(e.target.value)} disabled={full} />
              <button className="neon-btn-primary !w-auto px-4 py-1.5 text-xs" disabled={busy || full} type="submit">
                <Plus size={12} className="inline" /> New board
              </button>
            </form>
          </div>
          {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
          {!boards && !err && <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p>}

          {boards && (
            <section className="space-y-2">
              <h3 className="font-semibold">Your boards</h3>
              {mine.length === 0 && <p className="text-sm text-white/55">None yet — name one above.</p>}
              <div className="grid gap-2 sm:grid-cols-2">
                {mine.map((b) => <BoardTile key={b.id} b={b} onOpen={() => setCurrent(b.id)} />)}
              </div>
            </section>
          )}
          {shared.length > 0 && (
            <section className="space-y-2">
              <h3 className="font-semibold">Shared with you & public</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {shared.map((b) => <BoardTile key={b.id} b={b} onOpen={() => setCurrent(b.id)} />)}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function BoardTile({ b, onOpen }) {
  return (
    <button className="neon-frame block w-full p-3 text-left hover:border-mcz-cyan/50" onClick={onOpen}>
      <p className="truncate font-semibold">{b.name}</p>
      <p className="flex items-center gap-1 text-[11px] text-white/50">
        {b.is_public ? <Globe size={10} /> : <Lock size={10} />}
        {b.my_role === "owner" ? "yours" : `${b.my_role} · @${b.user_display}`}
        {" · "}updated {new Date(b.updated_at).toLocaleDateString()}
      </p>
    </button>
  );
}
