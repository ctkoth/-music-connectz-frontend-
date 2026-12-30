// Lilith 💃🏽 — the task manager, and the only screen in this app whose whole
// job is to hand you a reason to be somewhere else.
//
// Two things it must do that an ordinary to-do list does not:
//
// **State what a tick pays, on the row, before it is ticked.** Lilith is the
// one surface where the gain half of the cost/gain rule carries the whole
// weight — nothing here costs a member anything, so a price found out by
// paying it is replaced by a reward found out by accident, and a coincidence
// changes nobody's behaviour. What a task pays depends on WHERE IT CAME FROM
// (`pays` on each row, the server's number), and today's remaining coin sits
// above the board so a member meets the cap by reading rather than by hitting
// it.
//
// **Never be a dead end.** A task that names an app carries `open_in`, and the
// row opens the control that completes it rather than the tab it lives on.
// A task manager that lists "Write 8 bars for RapZ" and gives you nowhere to
// go is a list of accusations.
//
// It decides nothing. Every number, label, bucket, cap and voice line is the
// server's — a client that knew a self-made task pays 1 🍥 would be the second
// place that number lives, which is how "20 free prompts" ended up in nine.
import DateLink from "../components/DateLink.jsx";
import { Fragment, useEffect, useState } from "react";
import {
  ArrowRight, Check, ChevronDown, Flame, Loader2, Plus, Trash2,
} from "lucide-react";
import { api } from "../api.js";
import { onHandoff } from "../handoff.js";
import { useInnerPage, useInnerSpot } from "../useInnerPage.js";
import { asDict, asList } from "../shape.js";
import { goToSpot } from "../goto.js";
import { ENERGY, SPINAZ, XP } from "../resources.js";
import { IconImg } from "../IconImg.jsx";
import TabInfoModal from "../components/TabInfoModal.jsx";
import { LILITH_TAB_INFO } from "../lilithTabs.js";
import { BuildCTA, MoveMenu, RoutineList, Starters, Suggested, TrashedRoutines } from "../components/LilithCTA.jsx";
import LilithAuto from "../components/LilithAuto.jsx";
import LilithEngage from "../components/LilithEngage.jsx";
import { AreaField, ProjectBar, ProjectField } from "../components/LilithProjects.jsx";
import { Checklist, DueField, EveningField, RemindField, WhenField } from "../components/LilithTaskParts.jsx";
import { areaChipText, byDue, byPosition, eveningLast, firstEvening, taskMoveBody, checkText, dueText, inProject, nextText, remindText, repeatLabel, searchAll, whenText } from "../lilithTasks.js";

import { addsTo, dayLabel, doneDay, joinLog, logPath, olderLogLabel } from "../lilithLogbook.js";

// All six buckets `models.BUCKETS` serves. inbox and someday used to be absent
// here, so those two tabs drew nothing while their neighbours had art.
const BUCKET_ICON = {
  inbox: "lilith_inbox.png", today: "lilith_today.png",
  upcoming: "lilith_upcoming.png", anytime: "lilith_anytime.png",
  someday: "lilith_someday.png", logbook: "lilith_logbook.png", trash: "lilith_trash.png",
};

/** "+1 🍥 +10 ⭐" — the gain, in the resource emoji, never a bare number.
 *  Renders nothing at all when there is nothing to gain, rather than "+0". */
function Gain({ spinaz = 0, energy = 0, xp = 0, className = "" }) {
  if (!spinaz && !energy && !xp) return null;
  return (
    <span className={`whitespace-nowrap text-[11px] font-semibold text-emerald-300 ${className}`}>
      {spinaz ? `+${spinaz} ${SPINAZ} ` : ""}
      {energy ? `+${energy} ${ENERGY} ` : ""}
      {xp ? `+${xp} ${XP}` : ""}
    </span>
  );
}

export default function Lilith() {
  const [board, setBoard] = useState(null);
  const [page, setBucket] = useInnerPage("lilith", "today");
  const bucket = page === "rewardz" || page === "automationz" ? "today" : page;   // those two are parts of this screen
  useInnerSpot("lilith");
  const [info, setInfo] = useState(null);   // the tab whose icon was pressed: its description opens in a modal
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [showRewards, setShowRewards] = useState(page === "rewardz");
  useEffect(() => { if (page === "rewardz") setShowRewards(true); }, [page]);
  // What the LAST tick actually paid, as the server reported it — never what
  // the row predicted. The daily cap is the server's, and a client printing
  // its own optimistic figure would be the second place the cap lives.
  const [paid, setPaid] = useState(null);
  const [draft, setDraft] = useState({ title: "", kind: "standard", app_key: "", target: "" });
  const [routineTitle, setRoutineTitle] = useState("");
  const [note, setNote] = useState("");
  // Task/routine tagging
  const [expandedTask, setExpandedTask] = useState(null);
  const [tags, setTags] = useState([]);
  const [q, setQ] = useState("");
  const [proj, setProj] = useState("");
  // Older finished tasks the member asked for, and what a search of the whole Logbook found ({q, tasks, more, next_offset}).
  const [older, setOlder] = useState([]);
  const [logHits, setLogHits] = useState(null);
  const [tagDraft, setTagDraft] = useState({ to_app_key: "", to_target: "", visibility: "private" });

  const load = () => {
    setBusy(true);
    api("/api/economy/lilith/")
      .then((d) => { setBoard(d); setErr(""); })
      .catch((e) => setErr(e.message || "Couldn't load your board."))
      .finally(() => setBusy(false));
  };
  useEffect(load, []);
  // Sent here from another app: its name is the task, waiting for Add.
  useEffect(() => onHandoff("lilith", (p) => { if (p.title) setDraft((x) => ({ ...x, title: x.title || String(p.title).slice(0, 140) })); }), []);

  const buckets = asDict(board?.buckets);
  const labels = asList(board?.bucket_labels);
  const kinds = asList(board?.kinds);
  const routines = asList(board?.routines);
  const rewards = asList(board?.rewards);
  const today = asDict(board?.today);
  const limits = asDict(board?.limits);
  const searching = q.trim().length > 0;
  const logInfo = asDict(board?.logbook);
  const logRows = joinLog(buckets.logbook, older);
  const inLog = bucket === "logbook" && !searching;
  const hits = searching && logHits?.q === q.trim() ? logHits : null;
  const found = searching ? searchAll({ ...buckets, logbook: hits ? joinLog(logRows, hits.tasks) : logRows }, labels.map((b) => b.key), q) : [];
  const rows = inProject(searching
    ? found
    : inLog ? logRows
    : bucket === "upcoming" ? byDue(asList(buckets[bucket])) : asList(buckets[bucket]), proj);
  const ordered = /^\d+$/.test(proj) && !searching;
  const positioned = ordered ? byPosition(rows) : rows;
  const shownRows = bucket === "today" && !searching ? eveningLast(positioned) : positioned;
  const eveningAt = bucket === "today" && !searching ? firstEvening(shownRows) : -1;
  async function moveTask(t, way) {
    const out = await call(`/api/economy/lilith/tasks/${t.id}/`, { method: "PATCH", body: taskMoveBody(way) });
    if (out) load();
  }
  // A task opened from the list keeps what the server just said about its due date and checklist.
  const patchOpen = (out) => { setExpandedTask((cur) => (cur ? { ...cur, ...out } : cur)); load(); };

  async function reopen(task) {
    const out = await call(`/api/economy/lilith/tasks/${task.id}/reopen/`, { method: "POST" });
    if (!out) return;
    setOlder((rows2) => rows2.filter((x) => x.id !== task.id));
    setPaid(null);
    setNote(`"${out.task.title}" is back in ${labels.find((b) => b.key === out.task.bucket)?.label || out.task.bucket}. You keep what it paid; ticking it again pays nothing more.${out.repeat_off ? ` ${out.repeat_off}` : ""}`);
    load();
  }
  async function showOlder() {
    const out = await call(logPath(logRows.length));
    if (out) setOlder(joinLog(logRows, out.tasks));
  }
  async function searchLog() {
    const words = q.trim();
    const out = await call(logPath(hits ? hits.next_offset || 0 : 0, words));
    if (out) setLogHits({ q: words, tasks: joinLog(hits?.tasks, out.tasks), more: out.more, next_offset: out.next_offset });
  }

  async function call(path, opts) {
    try { const out = await api(path, opts); setErr(""); return out; }
    catch (e) { setErr(e.message || "That didn't go through."); return null; }
  }

  async function addTask(e) {
    e.preventDefault();
    if (!draft.title.trim()) return;
    const made = await call("/api/economy/lilith/tasks/", {
      method: "POST",
      body: { ...draft, title: draft.title.trim(), bucket: addsTo(bucket), ...(/^\d+$/.test(proj) ? { project: Number(proj) } : {}),
              ...(String(proj).startsWith("area:") ? { area: Number(String(proj).slice(5)) } : {}) },
    });
    if (made) { setDraft({ title: "", kind: "standard", app_key: "", target: "" }); load(); }
  }

  async function tick(task) {
    const out = await call(`/api/economy/lilith/tasks/${task.id}/complete/`, { method: "POST" });
    if (out) { setPaid(out); load(); }
  }

  async function remove(task) {
    if (task.bucket !== "trash") {            // first press: to the Trash, restorable
      const out = await call("/api/economy/lilith/move/", { method: "POST", body: { kind: "task", id: task.id, to: "trash" } });
      if (out) { setOlder((rows2) => rows2.filter((x) => x.id !== task.id)); load(); }
      return;
    }
    if (!window.confirm(`Delete "${task.title}" for good?`)) return;
    const gone = await call(`/api/economy/lilith/tasks/${task.id}/`, { method: "DELETE" });
    if (gone !== null) load();
  }

  // BudgetZ's go-ahead: the server reads the budget and moves the task to Today only on a yes.
  // A no says why and moves nothing; asking spends and reserves nothing.
  async function askBudget(task) {
    try {
      await api(`/api/economy/lilith/tasks/${task.id}/goahead/`, { method: "POST", body: {} });
      setNote("BudgetZ says go ahead — it's in Today. Nothing was spent.");
      load();
    } catch (e) { setNote(e.message || "BudgetZ said no."); }
  }
  async function saveCost(task, cost, category) {
    const out = await call(`/api/economy/lilith/tasks/${task.id}/`, { method: "PATCH", body: { cost, budget_category: category } });
    if (out) { setExpandedTask(out); load(); }
  }

  async function move(task, to) {
    const out = await call(`/api/economy/lilith/tasks/${task.id}/`,
                           { method: "PATCH", body: { bucket: to } });
    if (out) load();
  }

  async function addRoutine(e) {
    e.preventDefault();
    if (!routineTitle.trim()) return;
    const made = await call("/api/economy/lilith/routines/",
                            { method: "POST", body: { title: routineTitle.trim() } });
    if (made) { setRoutineTitle(""); load(); }
  }

  async function keep(r) {
    const out = await call(`/api/economy/lilith/routines/${r.id}/`, { method: "POST" });
    if (out) { if (out.milestone) setPaid(out.milestone); load(); }
  }

  // Starters and suggestions: the server copies its own content onto the board, so what is sent is
  // only WHICH one (and, for an instrument-aware one, which coach, and for a routine how often: daily, weekly or monthly) — never a title or an action.
  const [addingKey, setAddingKey] = useState("");
  async function addStarter(kind, key, app_key, cadence) {
    setAddingKey(key);
    const made = await call("/api/economy/lilith/starters/", {
      method: "POST", body: { kind, key, ...(app_key ? { app_key } : {}), ...(cadence ? { cadence } : {}) },
    });
    setAddingKey("");
    if (made) load();
  }
  // Move any entry anywhere: a bucket, a routine (a cadence), a task, or the Trash. The server owns
  // the rules (no moving finished tasks, ceilings, a changed cadence restarting the run) and says so.
  async function moveEntry(body) {
    if (body.kind === "routine" && body.to === "task" &&
        !window.confirm("Turn this routine into a task? Its streak is lost.")) return;
    if (body.kind === "routine" && ["daily", "weekly", "monthly"].includes(body.to) &&
        !window.confirm("Change how often this is kept? Its run restarts.")) return;
    const out = await call("/api/economy/lilith/move/", { method: "POST", body });
    if (out) load();
  }
  async function emptyTrash() {
    if (!window.confirm("Empty the Trash for good? This can't be undone.")) return;
    const out = await call("/api/economy/lilith/trash/", { method: "DELETE" });
    if (out) load();
  }
  async function makeCTA(f) {
    const made = await call("/api/economy/lilith/routines/", {
      method: "POST", body: { title: f.title, action: f.action, cadence: f.cadence, goal: f.goal },
    });
    if (made) load();
  }

  async function loadTags(task) {
    const loaded = await call(`/api/economy/lilith/tags/?task_id=${task.id}`);
    if (loaded) setTags(loaded);
  }

  async function addTag(e) {
    e.preventDefault();
    if (!tagDraft.to_app_key || !tagDraft.to_target) return;
    if (!expandedTask) return;
    const created = await call("/api/economy/lilith/tag/", {
      method: "POST",
      body: { task_id: expandedTask.id, ...tagDraft },
    });
    if (created) {
      setTagDraft({ to_app_key: "", to_target: "", visibility: "private" });
      loadTags(expandedTask);
    }
  }

  async function removeTag(tagId) {
    if (!window.confirm("Remove this tag?")) return;
    const gone = await call(`/api/economy/lilith/tag/${tagId}/`, { method: "DELETE" });
    if (gone !== null && expandedTask) loadTags(expandedTask);
  }

  if (!board && !err) {
    return <p className="flex items-center gap-2 text-white/50">
      <Loader2 className="animate-spin" size={16} /> Loading…</p>;
  }

  return (
    <div className="space-y-5" data-tour="lilith">
      <header className="flex items-center gap-4">
        <IconImg icon="lilithz.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon sm:h-24 sm:w-24" />
        <div className="flex-1">
          <h2 className="sr-only">Lilith</h2>
          {/* Her line, from the server. She is warm and never a nag — a task
              manager that scolds is one people close. */}
          <p className="text-sm text-white/60">{board?.said}</p>
        </div>
      </header>

      {err && <p role="alert" className="rounded-lg border border-mcz-ember/30 bg-mcz-ember/10 px-3 py-2 text-[12px] text-mcz-ember">{err}</p>}
      {note && <p className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[12px] text-white/70">{note}</p>}

      {/* Today's remaining coin, ABOVE the board. A cap met by hitting it is a
          bug; a cap met by reading it is a rule. */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[12px]" data-tour="lilith-rewards">
        <span className="text-white/60">
          Coin today: <b className="text-emerald-300">{today.self_paid ?? 0}</b>
          <span className="text-white/55"> / {today.self_cap ?? 0} {SPINAZ}</span>
        </span>
        <span className="text-white/60">
          Done today: <b>{today.done ?? 0}</b>
          {today.combo_at && (today.done ?? 0) < today.combo_at && (
            <span className="text-white/55">
              {" "}· {today.combo_at - (today.done ?? 0)} more for the combo
            </span>
          )}
        </span>
        <button onClick={() => setShowRewards((s) => !s)}
                className="ml-auto flex items-center gap-1 text-mcz-cyan hover:underline">
          What everything pays
          <ChevronDown size={13} className={showRewards ? "rotate-180" : ""} />
        </button>
      </div>

      {/* The whole table, every cap stated, before anything is pressed. It is
          collapsed because a board buried under a price list is a board nobody
          reads — but it is one tap away and it is the SERVER'S list. */}
      {showRewards && (
        <ul className="space-y-1.5 rounded-xl border border-white/10 bg-black/20 p-3">
          {rewards.map((r) => (
            <li key={r.key} className="flex flex-wrap items-baseline gap-x-2 text-[12px]">
              <Gain spinaz={r.spinaz} energy={r.energy} xp={r.xp} />
              <span className="text-white/75">{r.what}</span>
              {r.cap && <span className="text-white/55">({r.cap})</span>}
              {r.why && <p className="w-full pl-1 text-[11px] text-white/50">{r.why}</p>}
            </li>
          ))}
        </ul>
      )}

      {/* What the last tick ACTUALLY paid. The server's numbers and the
          server's sentence — including the one that says the coin is capped
          but the XP still counted. */}
      {paid && (
        <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/5 px-3 py-2 text-[12px]">
          <div className="flex items-center gap-2">
            <Gain spinaz={paid.spinaz} energy={paid.energy} xp={paid.xp} />
            <span className="text-white/70">{paid.said}</span>
            <button onClick={() => setPaid(null)} className="ml-auto text-white/30 hover:text-white/60">×</button>
          </div>
          {paid.note && <p className="mt-1 text-white/50">{paid.note}</p>}
          {paid.task?.can_reopen && (
            <p className="mt-1 text-white/60">Not done after all?{" "}
              <button onClick={() => reopen(paid.task)} className="font-semibold underline">Reopen it · free</button></p>
          )}
          {paid.next && <p className="mt-1 text-white/60">🔁 {nextText(paid.next)}</p>}
          {paid.repeat_ended && <p className="mt-1 text-white/60">🔁 {paid.repeat_ended}</p>}
          {paid.combo && <p className="mt-1 text-emerald-300">{paid.combo.said} <Gain xp={paid.combo.xp} /></p>}
          {paid.sweep && <p className="mt-1 text-emerald-300">{paid.sweep.said} <Gain xp={paid.sweep.xp} /></p>}
          {paid.routine?.milestone && (
            <p className="mt-1 text-emerald-300">
              {paid.routine.milestone.said}{" "}
              <Gain spinaz={paid.routine.milestone.spinaz} energy={paid.routine.milestone.energy} />
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {labels.map((b) => (
          <span key={b.key}
            className={`flex items-center overflow-hidden rounded-lg text-[12px] transition-all ${
              bucket === b.key ? "bg-fuchsia-500/20 text-fuchsia-200 ring-1 ring-fuchsia-400/40"
                               : "bg-white/5 text-white/60 hover:bg-white/10"}`}>
            {/* The icon opens what this tab is; the name selects it. Two controls, so neither is a nested button. */}
            <button type="button" aria-label={`What is ${b.label}?`} onClick={() => setInfo(b)} className="py-1.5 pl-2.5 pr-1">
              {BUCKET_ICON[b.key] ? <IconImg icon={BUCKET_ICON[b.key]} alt="" className="h-5 w-5 rounded" /> : <span aria-hidden="true">ℹ️</span>}
            </button>
            <button type="button" onClick={() => setBucket(b.key)} className="flex items-center gap-1.5 py-1.5 pl-1 pr-2.5">
              {b.label}
              <span className="text-white/50">{b.key === "logbook" ? logInfo.total ?? logRows.length : asList(buckets[b.key]).length}</span>
            </button>
          </span>
        ))}
        {[["rewardz", "RewardZ", true, "lilith_rewardz.png"], ["automationz", "AutomationZ", !!board?.auto, "lilith_automationz.png"]].map(([k, label, there, art]) => there && (
          <button key={k} type="button" onClick={() => setBucket(k)} className="flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5 text-[12px] text-white/60 hover:bg-white/10">
            {art && <IconImg icon={art} link={false} alt="" className="h-5 w-5 rounded" />}{label}
          </button>
        ))}
      </div>
      <TabInfoModal open={!!info} onClose={() => setInfo(null)} icon={info && BUCKET_ICON[info.key]}
                    title={info?.label || ""} about={info ? (LILITH_TAB_INFO[info.key] || "") : ""} />

      <form onSubmit={addTask} className="flex flex-wrap gap-2" data-tour="lilith-add">
        <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })}
               placeholder="Something to do" maxLength={140}
               className="min-w-[12rem] flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm" />
        <select aria-label="Kind" value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })}
                className="rounded-lg border border-white/10 bg-black/30 px-2 py-2 text-sm">
          {kinds.filter((k) => k.key !== "auto").map((k) => (
            <option key={k.key} value={k.key}>{k.label} · +{k.xp} {XP}</option>
          ))}
        </select>
        <button type="submit" disabled={busy || board?.at_task_limit}
                className="re-btn !w-auto flex items-center gap-1 px-4 disabled:opacity-40">
          <Plus size={14} /> Add
        </button>
      </form>

      {/* A ladder that says HOW MANY, and what the next rung buys. Never
          whether — the board still works, it is just full. */}
      {board?.at_task_limit && (
        <p className="text-[12px] text-mcz-ember">
          {limits.active_tasks} open tasks is this tier's ceiling. Finish or delete one,
          or <button type="button" onClick={() => goToSpot("membershipz")}
                      className="font-semibold underline">a tier up raises it</button>.
        </p>
      )}

      {/* Suggested site activities — ways to stay engaged beyond app-specific tasks */}
      {asList(board?.suggestions).length > 0 && (
        <div className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-3">
          <h3 className="text-[12px] font-semibold text-white/70">Something to do</h3>
          <p className="text-[11px] text-white/55">
            Lilith suggests these to keep your activity varied. XP for engaging, nothing more.
          </p>
          <div className="space-y-1.5">
            {asList(board?.suggestions).map((s) => (
              <div key={s.key}
                   className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{s.title}</p>
                  <p className="text-[11px] text-white/55">{s.note}</p>
                </div>
                <span className="whitespace-nowrap text-[11px] text-emerald-300">
                  +{s.xp} {XP}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {addsTo(bucket) !== bucket && !searching && <p className="text-[11px] text-white/55">A task you add here goes to your Inbox.</p>}
      {inLog && logInfo.note && <p className="text-[11px] text-white/60">{logInfo.note}</p>}
      {bucket === "trash" && rows.length > 0 && (
        <p className="flex items-center gap-2 text-[11px] text-white/60">
          🗑️ Emptied for good after {board?.trash_days || 30} days.
          <button onClick={emptyTrash} className="ml-auto text-mcz-ember hover:underline">Empty the Trash now</button>
        </p>
      )}
      <div className="flex items-center gap-2">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} data-nomemo="true"
               placeholder="Search every list" aria-label="Search your tasks" className="neon-input flex-1" />
        {searching && <span className="text-[11px] text-white/55">{rows.length} found · the Trash isn't searched</span>}
      </div>
      <ProjectBar projects={board?.projects} value={proj} onPick={setProj} onChanged={load} />
      <ul className="space-y-1.5">
        {rows.length === 0 && (
          <li className="rounded-xl border border-dashed border-white/10 px-3 py-6 text-center text-[12px] text-white/55">
            {searching ? "Nothing matches." : "Nothing in here."}
          </li>
        )}
        {shownRows.map((t, i) => (
          <Fragment key={t.id}>
          {i === eveningAt && <li className={`px-1 text-[11px] uppercase tracking-wide text-white/50 ${i > 0 ? "pt-2" : ""}`}>🌙 This evening</li>}
          {inLog && doneDay(t) !== doneDay(shownRows[i - 1]) && (
            <li className={`px-1 text-[11px] uppercase tracking-wide text-white/60 ${i > 0 ? "pt-2" : ""}`}><DateLink day={doneDay(t)}>{dayLabel(doneDay(t))}</DateLink></li>
          )}
          <li
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 cursor-pointer hover:bg-white/10 transition-colors"
              onClick={() => { setExpandedTask(t); loadTags(t); }}>
            {!t.done_at && t.verified && (
              <span className={`shrink-0 text-[11px] ${t.progress?.met ? "text-emerald-300" : "text-white/50"}`}
                    title="Lilith ticks this one herself when your real activity shows it">
                ✨ {t.progress ? `${t.progress.done}/${t.progress.goal}` : ""}
              </span>
            )}
            {!t.done_at && !t.verified && (
              <button onClick={(e) => { e.stopPropagation(); tick(t); }} title="Done"
                      className="shrink-0 rounded-md border border-emerald-400/40 p-1 text-emerald-300 hover:bg-emerald-400/10">
                <Check size={14} />
              </button>
            )}
            <div className="min-w-0 flex-1">
              <p className={`truncate text-sm ${t.done_at ? "text-white/50 line-through" : ""}`}>
                {t.title}
              </p>
              <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-white/55">
                <span>{kinds.find((k) => k.key === t.kind)?.label || t.kind}</span>
                {/* What ticking THIS one pays — on the row, before it is
                    ticked, because six sources pay six different things and
                    one average price would be a price nobody can check. */}
                {!t.done_at && (t.reopened ? <span className="text-white/60">already paid</span> : <Gain {...asDict(t.pays)} />)}
                {t.source === "platform" && <span className="text-white/30">pays where you do it</span>}
                {searching && t._in && <span className="text-white/40">in {labels.find((b) => b.key === t._in)?.label || t._in}</span>}
                {!t.done_at && dueText(t) && (
                  <span className={dueText(t).late ? "text-mcz-ember" : "text-white/60"}><DateLink day={t.due_day}>{dueText(t).text}</DateLink></span>
                )}
                {!t.done_at && whenText(t) && (
                  <span className="text-white/60" title="Its When date">⏳ {whenText(t).text}</span>
                )}
                {!t.done_at && t.repeat && (
                  <span className="text-white/60" title="Ticking it makes the next one">🔁 {repeatLabel(t, board?.when?.repeats)}</span>
                )}
                {!t.done_at && remindText(t) && (
                  <span className={remindText(t).resting ? "text-amber-300/80" : "text-white/60"} title={remindText(t).text}>🔔 {remindText(t).resting ? "needs a date" : t.remind_day}</span>
                )}
                {t.project_name && <span className="text-white/60" title="Its project">📁 {t.heading_name ? `${t.project_name} › ${t.heading_name}` : t.project_name}</span>}
                {areaChipText(t) && <span className="text-white/60" title="Its area">{areaChipText(t)}</span>}
                {checkText(t) && <span className="text-white/60" title="Checklist steps done">☑ {checkText(t)}</span>}
                {t.source === "auto" && <span className="text-emerald-300/70" title={t.note}>🤖 Lilith added this</span>}
                {!t.done_at && t.cost_cents > 0 && <span className="text-mcz-ember">−${(t.cost_cents / 100).toFixed(2)}</span>}
              </div>
            </div>
            {ordered && !t.done_at && (
              <span className="flex shrink-0 flex-col" onClick={(e) => e.stopPropagation()}>
                <button disabled={i === 0} onClick={() => moveTask(t, "up")} aria-label={`Move ${t.title} up`}
                        className="px-1 text-[10px] leading-none text-white/60 hover:text-white disabled:opacity-30">▲</button>
                <button disabled={i === shownRows.length - 1} onClick={() => moveTask(t, "down")} aria-label={`Move ${t.title} down`}
                        className="px-1 text-[10px] leading-none text-white/60 hover:text-white disabled:opacity-30">▼</button>
              </span>
            )}
            {!t.done_at && t.cost_cents > 0 && t.bucket !== "today" && t.bucket !== "trash" && (
              <button onClick={(e) => { e.stopPropagation(); askBudget(t); }}
                      title="BudgetZ checks this month's money and your category limit. Free; nothing is spent."
                      className="shrink-0 rounded-md bg-emerald-400/10 px-2 py-1 text-[11px] text-emerald-300 hover:bg-emerald-400/20">
                💰 Can I?
              </button>
            )}
            {/* Nothing is a dead end: a task that names an app opens the
                control that completes it, not the tab it lives on. */}
            {t.open_in?.tab && (
              <button onClick={(e) => { e.stopPropagation(); goToSpot(t.open_in.tab, t.open_in.target); }}
                      className="flex shrink-0 items-center gap-1 rounded-md bg-mcz-cyan/10 px-2 py-1 text-[11px] text-mcz-cyan hover:bg-mcz-cyan/20">
                Do it <ArrowRight size={12} />
              </button>
            )}
            {t.can_reopen && (
              <button onClick={(e) => { e.stopPropagation(); reopen(t); }} aria-label={`Reopen ${t.title}`}
                      title="Put it back to do. Free: you keep what it paid, and ticking it again pays nothing more."
                      className="shrink-0 rounded-md border border-white/15 px-2 py-1 text-[11px] text-white/75 hover:bg-white/10">↩ Reopen</button>
            )}
            {!t.done_at && <MoveMenu entry={t} kind="task" buckets={labels} move={moveEntry} />}
            <button onClick={(e) => { e.stopPropagation(); remove(t); }} title="Delete"
                    className="shrink-0 text-white/25 hover:text-mcz-ember"><Trash2 size={14} /></button>
          </li>
          </Fragment>
        ))}
      </ul>
      {inLog && olderLogLabel(logRows.length, logInfo.total) && (
        <button onClick={showOlder} className="re-btn !w-auto px-4 text-[12px]">{olderLogLabel(logRows.length, logInfo.total)}</button>
      )}
      {searching && logInfo.total > logRows.length && (!hits || hits.more) && (
        <button onClick={searchLog} className="re-btn !w-auto px-4 text-[12px]">
          {hits ? "Search further back · free" : `Search all ${logInfo.total} finished tasks too · free`}
        </button>
      )}

      {/* Task detail panel with tagging — opens when a task is clicked */}
      {expandedTask && (
        <>
          <div className="fixed inset-0 bg-black/50 z-40" onClick={() => setExpandedTask(null)} />
          <div className="fixed bottom-0 left-0 right-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-2xl border-t border-white/10 bg-black/95 p-4 backdrop-blur">
            <div className="mx-auto max-w-2xl space-y-4">
              {/* Header with close button */}
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">{expandedTask.title}</h3>
                <button onClick={() => setExpandedTask(null)} className="text-white/55 hover:text-white/70">
                  <span className="text-2xl">×</span>
                </button>
              </div>

              {/* Task details */}
              <div className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-3 text-[12px]">
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  <span className="text-white/60">
                    Kind: <span className="text-white">{kinds.find((k) => k.key === expandedTask.kind)?.label || expandedTask.kind}</span>
                  </span>
                  {expandedTask.done_at && (
                    <span className="text-emerald-300">✓ Completed</span>
                  )}
                </div>
                {!expandedTask.done_at && !expandedTask.reopened && <Gain {...asDict(expandedTask.pays)} />}
                {!expandedTask.done_at && (
                  <form className="flex flex-wrap items-center gap-2 pt-1"
                        onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.target); saveCost(expandedTask, f.get("cost"), f.get("cat")); }}>
                    <span className="text-white/60">Costs $</span>
                    <input name="cost" inputMode="decimal" defaultValue={expandedTask.cost_cents ? (expandedTask.cost_cents / 100).toFixed(2) : ""}
                           placeholder="0" className="neon-input !w-24" />
                    <input name="cat" defaultValue={expandedTask.budget_category || "Gear"} maxLength={40} className="neon-input !w-28" />
                    <button className="pill !text-[11px]">Save</button>
                    <span className="text-[11px] text-white/55">BudgetZ can say yes and bring it to Today when it fits.</span>
                  </form>
                )}
              </div>

              {/* Due date and checklist — progress, never pay */}
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/5 p-3 text-[12px]">
                <WhenField key={`${expandedTask.id}-${expandedTask.start}`} task={expandedTask} when={board?.when} onSaved={patchOpen} />
                <EveningField key={`${expandedTask.id}-${expandedTask.bucket}-${expandedTask.evening}`} task={expandedTask} onSaved={patchOpen} />
                <DueField key={`${expandedTask.id}-due`} task={expandedTask} onSaved={patchOpen} />
                <ProjectField task={expandedTask} projects={board?.projects} onSaved={patchOpen} />
                <AreaField task={expandedTask} projects={board?.projects} onSaved={patchOpen} />
                <RemindField task={expandedTask} when={board?.when} onSaved={patchOpen} />
                <Checklist task={expandedTask} limit={limits.checklist_lines} onChange={patchOpen} />
              </div>

              {/* Tagged with section */}
              <div className="space-y-2">
                <h4 className="text-[13px] font-semibold text-white">Tagged with</h4>
                {tags.length === 0 ? (
                  <p className="text-[11px] text-white/55">No tags yet. Add one below.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {tags.map((tag) => (
                      <li key={tag.id} className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[11px]">
                        <button onClick={() => goToSpot(tag.to_app_key, tag.to_target)}
                                className="flex-1 text-left text-mcz-cyan hover:underline truncate">
                          {tag.to_app_key}: {tag.to_target}
                        </button>
                        <span className="ml-2 text-white/55 text-[10px]">{tag.visibility}</span>
                        <button onClick={() => removeTag(tag.id)} className="ml-2 text-white/30 hover:text-mcz-ember">
                          <Trash2 size={12} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Add tag form */}
              <form onSubmit={addTag} className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-3">
                <h4 className="text-[13px] font-semibold text-white">Add a tag</h4>
                <input
                  type="text" placeholder="App key (e.g., 'postz', 'battlez')" value={tagDraft.to_app_key}
                  onChange={(e) => setTagDraft({ ...tagDraft, to_app_key: e.target.value })}
                  className="w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-[12px] text-white placeholder:text-white/30" />
                <input
                  type="text" placeholder="Target (e.g., 'post:123' or 'user:abc')" value={tagDraft.to_target}
                  onChange={(e) => setTagDraft({ ...tagDraft, to_target: e.target.value })}
                  className="w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-[12px] text-white placeholder:text-white/30" />
                <select aria-label="Who can see this tag" value={tagDraft.visibility}
                        onChange={(e) => setTagDraft({ ...tagDraft, visibility: e.target.value })}
                        className="w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-[12px]">
                  <option value="private">Private (just me)</option>
                  <option value="shared">Shared (collaborators)</option>
                  <option value="public">Public (everyone)</option>
                </select>
                <button type="submit" className="w-full rounded-md bg-mcz-cyan/20 py-1.5 text-[12px] font-semibold text-mcz-cyan hover:bg-mcz-cyan/30">
                  Add tag
                </button>
              </form>
            </div>
          </div>
        </>
      )}

      {/* What Lilith closed for you since you last looked — from the platform's records, not a tick. */}
      {asList(board?.swept).length > 0 && (
        <div className="space-y-1 rounded-xl border border-emerald-400/25 bg-emerald-400/5 px-3 py-2 text-[12px]">
          {asList(board.swept).map((w, i) => (
            <p key={i} className="text-white/75">
              ✨ <b>{w.title}</b> — {w.said}
              {w.milestone && <span className="text-emerald-300"> {w.milestone.said} <Gain spinaz={w.milestone.spinaz} energy={w.milestone.energy} /></span>}
              {w.xp ? <> <Gain xp={w.xp} /></> : null}
            </p>
          ))}
        </div>
      )}

      <LilithEngage engage={board?.engage} />
      <LilithAuto auto={board?.auto} onChanged={load} />
      <Suggested items={asList(board?.suggested)} add={addStarter} busyKey={addingKey} />

      <section className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-3">
        <h3 className="flex items-center gap-2 font-display text-sm font-bold">
          <Flame size={15} className="text-mcz-ember" /> Routines
        </h3>
        <p className="text-[11px] text-white/55">
          Keeping one is the only thing here nobody can fake by typing, which is why
          it pays the most — at milestones, once for life.
        </p>
        <RoutineList routines={routines} keep={keep} buckets={labels} move={moveEntry} />
        <TrashedRoutines items={asList(board?.trash_routines)} days={board?.trash_days || 30}
                         restore={(r) => moveEntry({ kind: "routine", id: r.id, to: r.cadence || "daily" })} />
        {!board?.at_routine_limit ? (
          <form onSubmit={addRoutine} className="flex gap-2">
            <input value={routineTitle} onChange={(e) => setRoutineTitle(e.target.value)}
                   placeholder="A habit to keep" maxLength={140}
                   className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm" />
            <button type="submit" className="re-btn !w-auto px-4">Add</button>
          </form>
        ) : (
          <p className="text-[12px] text-mcz-ember">
            {limits.routines} routines is this tier's ceiling.{" "}
            <button type="button" onClick={() => goToSpot("membershipz")}
                    className="font-semibold underline">A tier up raises it.</button>
          </p>
        )}
      </section>

      <Starters starters={board?.starters} add={addStarter} busyKey={addingKey} />
      <BuildCTA actions={asList(board?.actions)} onMake={makeCTA} />

      {/* What the tiers buy here is HOW MANY, never access — said plainly,
          because a free member has a working task manager and should be told
          that is not the thing being sold. */}
      <p className="text-[11px] text-white/50">
        Your tier: {board?.tier}. {limits.routines != null ? `${limits.routines} routines, ` : ""}{limits.active_tasks} open tasks —{" "}
        <button type="button" onClick={() => goToSpot("membershipz")} className="underline">
          a tier up raises each
        </button>. Everything here works at every tier.
      </p>
    </div>
  );
}
