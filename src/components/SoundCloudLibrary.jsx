import { Price } from "./Price.jsx";
import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import SoundCloudImport, { LAST } from "../SoundCloudImport.jsx";
import { ENERGY } from "../resources.js";
import { OpenIn, usePostDoors } from "./PostDoors.jsx";
import { SelectAllLocked, useSelectAllAllowed } from "./SelectAllBar.jsx";
import {
  LABEL, VISIBILITIES, alreadyAt, canApply, chunk, countsLine, deleteConfirm, deleteLine,
  mergeDeleted, mergeResults, orderedIds, pageFullySelected, previewText, resultLine,
  selectAllLabel, selectPage, toggleId, unselectPage,
} from "../soundcloudLibrary.js";

// "Your SoundCloud tracks": the manager for imported drafts. The import keeps
// no SoundCloud token, so choosing happens HERE, after the import. Every price,
// consent rule and sentence below is the server's; this screen decides nothing.
// Nothing here has run against SoundCloud itself.

const Cost = ({ cost }) => <Price amount={cost?.amount || 0} emoji={ENERGY} />;

// A row's options: the same panel a PostZ card opens, from the server's own list
// for THIS post (`/postz/<id>/open/`), so a price is read when the member asks
// rather than when the list loaded. A failed fetch says so; it never invents doors.
function RowOptions({ row, coachOnly = false }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const { opening, openIn } = usePostDoors({ id: row.id, title: row.title }, setNote);
  useEffect(() => {
    let live = true;
    api(`/api/economy/postz/${row.id}/open/`)
      .then((d) => { if (live) setData(d); })
      .catch((e) => { if (live) setErr(e.message || "Couldn't load the options for this track."); });
    return () => { live = false; };
  }, [row.id]);
  if (err) return <p role="alert" className="text-[11px] text-mcz-ember">{err}</p>;
  if (!data) return <p className="flex items-center gap-2 text-[11px] text-white/60"><Loader2 className="animate-spin" size={12} /> Loading options…</p>;
  // coachOnly: just the coach doors (the server marks a SoundCloud-only one `own_copy`, or `coach_soundcloud`),
  // so "Coach it" is one short list instead of every door a post has.
  const destinations = coachOnly ? (data.destinations || []).filter((d) => d.own_copy || d.action === "coach_soundcloud") : data.destinations;
  if (coachOnly && !destinations.length) {
    return <p className="text-[11px] text-white/55">The coach can't take this one from here. Open its options for what it can do.</p>;
  }
  return (
    <div>
      <OpenIn post={{ destinations }} busy={!!opening} onGo={openIn} />
      {note && <p role="status" className="mt-1 text-[11px] text-white/60">{note}</p>}
    </div>
  );
}

export default function SoundCloudLibrary({ refreshKey = 0 }) {
  const bulk = useSelectAllAllowed();   // "Select all N" across pages is StatZ; this page stays free
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(new Set());
  const [order, setOrder] = useState([]);
  const [target, setTarget] = useState("public");
  const [consent, setConsent] = useState(false);
  const [pv, setPv] = useState(null);
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState("");
  const [outcome, setOutcome] = useState(null);
  const [gone, setGone] = useState(null);   // what the last delete actually did
  const [error, setError] = useState("");
  const [optionsFor, setOptionsFor] = useState(null);   // the row whose options are open
  const [coachFor, setCoachFor] = useState(null);         // the row whose coach doors are open
  const root = useRef(null);
  // The action panel, and whether it is on screen: off screen, a slim bar stands in for it.
  const actions = useRef(null);
  const [actionsSeen, setActionsSeen] = useState(true);
  const [last, setLast] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(LAST) || "null"); } catch { return null; }
  });
  const dismissLast = () => { setLast(null); try { sessionStorage.removeItem(LAST); } catch { /* nothing */ } };

  const load = useCallback(async () => {
    const qs = new URLSearchParams({ page: String(page) });
    if (filter) qs.set("visibility", filter);
    if (q) qs.set("q", q);
    try { setData(await api(`/api/economy/soundcloud/library/?${qs}`)); setError(""); }
    catch (e) { setError(e.message || "Could not load your SoundCloud tracks."); }
  }, [page, filter, q]);
  useEffect(() => { load(); }, [load, refreshKey]);

  const ids = orderedIds(sel, order.length ? order : (data?.rows || []).map((r) => r.id));

  // The preview is the server's, and is asked for before the button exists.
  useEffect(() => {
    setPv(null);
    if (!ids.length) return undefined;
    let live = true;
    const t = setTimeout(async () => {
      try {
        const out = await api("/api/economy/soundcloud/library/preview/", {
          method: "POST", body: { ids, visibility: target, confirm_private_secret: consent } });
        if (live) setPv(out);
      } catch (e) { if (live) setError(e.message); }
    }, 250);
    return () => { live = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel, target, consent, data?.counts?.total]);

  const anySelected = sel.size > 0;
  useEffect(() => {
    const el = actions.current;
    if (!anySelected || !el || typeof IntersectionObserver === "undefined") { setActionsSeen(true); return undefined; }
    const io = new IntersectionObserver(([e]) => setActionsSeen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [anySelected]);

  const card = last && (
    <div className="rounded-xl border border-mcz-cyan/30 bg-mcz-cyan/5 p-3 text-sm space-y-1" role="status">
      <p className="text-white/85">
        {last.imported} imported as private drafts · {last.already_here} already here
        {last.private_imported ? ` · ${last.private_imported} private on SoundCloud` : ""}
        {last.unplayable ? ` · ${last.unplayable} left out (no usable player)` : ""}
      </p>
      {last.detail && <p className="text-[11px] text-white/55">{last.detail}</p>}
      {last.more_may_remain && <p className="text-[11px] text-amber-300">There may be more: run the import again to carry on.</p>}
      <button className="underline text-[11px] text-white/50" onClick={() => { dismissLast(); root.current?.scrollIntoView?.({ behavior: "smooth" }); }}>Got it</button>
    </div>
  );

  if (!data) {
    return error ? <p className="text-sm text-mcz-ember">{error}</p> : null;
  }
  const c = data.counts;
  if (!c.total) {
    return (
      // The import itself, right here: this said "Importing (from your profile)" with
      // no button, so the one screen a member looks for it on was a dead end.
      <>{card}<SoundCloudImport /></>
    );
  }

  async function selectEverything() {
    const qs = new URLSearchParams({ ids: "1" });
    if (filter) qs.set("visibility", filter);
    if (q) qs.set("q", q);
    try {
      const r = await api(`/api/economy/soundcloud/library/?${qs}`);
      setOrder(r.ids); setSel(new Set(r.ids));
    } catch (e) { setError(e.message); }
  }

  async function oneRow(row, vis) {
    if (row.private_on_sc && row.visibility === "private" && vis !== "private"
        && !window.confirm("This track is private on SoundCloud. Publishing shares its secret link with everyone who can see the post. Publish anyway?")) return;
    await run([row.id], vis, row.private_on_sc);
  }

  async function run(list, vis, consentFlag) {
    setBusy(true); setOutcome(null); setError("");
    const parts = [];
    try {
      const groups = chunk(list, data.max_per_call || 100);
      for (let i = 0; i < groups.length; i++) {
        setProg(groups.length > 1 ? `Batch ${i + 1} of ${groups.length}…` : "Working…");
        const part = await api("/api/economy/soundcloud/library/apply/", {
          method: "POST", body: { ids: groups[i], visibility: vis, confirm_private_secret: !!consentFlag } });
        parts.push(part);
        if (part.stopped) break;
      }
    } catch (e) {
      setError(e.message || "Something went wrong part way. Nothing after this point was changed.");
    }
    const m = mergeResults(parts);
    setOutcome(m);
    setSel(new Set()); setConsent(false);
    setBusy(false); setProg("");
    await load();   // never trust a stale list after a write
  }

  // Permanent, so it asks first, says what it will remove, and is told which
  // visibility the selection was made under: the server keeps any row that has
  // since changed. Free; nothing on SoundCloud is touched.
  async function runDelete() {
    if (!ids.length || !window.confirm(deleteConfirm(ids.length, filter))) return;
    setBusy(true); setOutcome(null); setGone(null); setError("");
    const parts = [];
    try {
      const groups = chunk(ids, data.max_per_call || 100);
      for (let i = 0; i < groups.length; i++) {
        setProg(groups.length > 1 ? `Deleting batch ${i + 1} of ${groups.length}…` : "Deleting…");
        parts.push(await api("/api/economy/soundcloud/library/delete/", {
          method: "POST", body: { ids: groups[i], ...(filter ? { visibility: filter } : {}) } }));
      }
    } catch (e) {
      setError(e.message || "Something went wrong part way. Nothing after this point was deleted.");
    }
    setGone(mergeDeleted(parts));
    setSel(new Set()); setOrder([]); setConsent(false);
    setBusy(false); setProg("");
    if (page !== 1) setPage(1); else await load();   // never trust a stale list after a write
  }

  const rows = data.rows;
  const needs = pv?.needs_consent?.length || 0;
  const ready = canApply(pv, target, ids.length);

  return (
    <div ref={root} id="sc-library" className="space-y-3">
    {card}
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-3">
      <p className="text-xs font-semibold uppercase tracking-widest text-white/60">Your SoundCloud tracks</p>
      <p className="text-sm text-white/70">{countsLine(c)}{c.private_on_sc ? ` · ${c.private_on_sc} private on SoundCloud` : ""}</p>
      <details className="text-[11px] text-white/55">
        <summary className="cursor-pointer text-mcz-cyan">Import more from SoundCloud</summary>
        <div className="pt-2"><SoundCloudImport compact /></div>
      </details>

      <ul className="space-y-1 text-[11px] leading-relaxed text-white/50">
        {VISIBILITIES.map((v) => <li key={v}><strong className="text-white/70">{LABEL[v]}</strong>: {data.explain[v]}</li>)}
      </ul>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <div role="group" aria-label="Which tracks" className="flex flex-wrap gap-1">
          {[["", "All", c.total], ...VISIBILITIES.map((v) => [v, LABEL[v], c[v] || 0])].map(([v, label, n]) => (
            <button key={v || "all"} type="button" aria-pressed={filter === v}
              onClick={() => { setFilter(v); setPage(1); }}
              className={`pill !px-2 !py-0.5 ${filter === v ? "!border-mcz-cyan !text-mcz-cyan" : ""}`}>
              {label} ({n})
            </button>
          ))}
        </div>
        <input className="neon-input !w-auto" placeholder="Search titles" value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <label className="flex items-center gap-1 text-white/60">
          <input type="checkbox" checked={pageFullySelected(sel, rows)}
            onChange={(e) => setSel(e.target.checked ? selectPage(sel, rows) : unselectPage(sel, rows))} />
          Select this page
        </label>
        {data.matching > rows.length && (bulk
          ? <button className="underline text-mcz-cyan" onClick={selectEverything}>{selectAllLabel(data.matching, filter)}</button>
          : <SelectAllLocked label={selectAllLabel(data.matching, filter)} />)}
        {sel.size > 0 && <button className="underline text-white/50" onClick={() => setSel(new Set())}>Clear ({sel.size})</button>}
      </div>

      {/* The actions sit ABOVE the list: after Select all they are right here, not under a hundred rows. */}
      {ids.length > 0 && (
        <div ref={actions} className="rounded-xl border border-mcz-cyan/30 bg-black/20 p-3 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-white/70">Set {ids.length} selected to:</span>
            {VISIBILITIES.map((v) => (
              <button key={v} onClick={() => { setTarget(v); setConsent(false); }}
                className={`pill !px-2 !py-0.5 ${target === v ? "!border-mcz-cyan !text-mcz-cyan" : ""}`}>{LABEL[v]}</button>
            ))}
          </div>
          <p className="text-[11px] leading-relaxed text-white/60">{data.explain[target]}</p>
          {target !== "private" && <p className="text-[11px] leading-relaxed text-white/60">{data.dating}</p>}
          {pv && <p className="text-sm text-white/85">{previewText(pv)}</p>}
          {needs > 0 && (
            <label className="flex items-start gap-2 text-[11px] text-amber-300">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              Include the {needs} that are private on SoundCloud and share their secret link.
            </label>
          )}
          {pv && alreadyAt(rows, sel, target) > 0 && null}
          <div className="flex items-center gap-3">
            <button className="neon-btn !w-auto" disabled={busy || !ready} onClick={() => run(ids, target, consent)}>
              {busy ? <Loader2 className="animate-spin" size={16} /> : null}
              {busy ? prog : `Set to ${LABEL[target]}`}
            </button>
            {pv && <span className="text-sm"><Cost cost={pv.cost} /></span>}
            <span className="text-[10px] text-white/55">A refused or stopped item is not charged.</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-2">
            <button className="pill !border-mcz-ember/60 !text-mcz-ember" disabled={busy} onClick={runDelete}>
              Delete {ids.length} selected
            </button>
            <span className="text-[10px] text-white/60">
              Free · permanent, can't be undone · SoundCloud isn't touched
            </span>
          </div>
        </div>
      )}

      <ul className="divide-y divide-white/5">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-start gap-2 py-2 sm:items-center">
            <input type="checkbox" checked={sel.has(r.id)} onChange={() => setSel(toggleId(sel, r.id))} />
            {r.artwork
              ? <img src={r.artwork} alt="" className="h-9 w-9 rounded object-cover" loading="lazy" />
              : <div className="h-9 w-9 rounded bg-white/5" />}
            <div className="min-w-0 flex-1 basis-[60%] sm:basis-0">
              <p className="text-sm text-white/85 sm:truncate">
                <button type="button" onClick={() => { setOptionsFor(optionsFor === r.id ? null : r.id); setCoachFor(null); }}
                  aria-expanded={optionsFor === r.id}
                  title={optionsFor === r.id ? "Hide the options" : "Coach it, collab on it, playlist it, battle it…"}
                  className="text-left hover:text-mcz-gold">
                  {r.title}
                  <span className={`ml-1.5 text-[10px] ${optionsFor === r.id ? "text-mcz-gold" : "text-white/50"}`}>
                    {optionsFor === r.id ? "▴ options" : "▾ options"}
                  </span>
                </button>{r.private_on_sc && <span className="ml-1 text-[10px] text-amber-300">🔒 private on SoundCloud</span>}</p>
              <p className="mt-0.5">
                <button type="button" onClick={() => { setCoachFor(coachFor === r.id ? null : r.id); setOptionsFor(null); }}
                  aria-expanded={coachFor === r.id}
                  className={`pill whitespace-nowrap !px-2 !py-0.5 !text-[11px] ${coachFor === r.id ? "!border-mcz-gold !text-mcz-gold" : "!border-mcz-cyan/60 !text-mcz-cyan"}`}>
                  🎤 Coach it
                </button>
              </p>
              <p className="text-[10px] text-white/50">
                {r.released_at ? `Released ${r.released_at.slice(0, 10)}` : `Imported ${r.imported_at.slice(0, 10)}`}
                {r.soundcloud_url && <> · <a className="underline" href={r.soundcloud_url} target="_blank" rel="noreferrer">SoundCloud</a></>}
              </p>
              {!r.can_publish && r.why_not && <p className="text-[10px] text-mcz-ember">{r.why_not}</p>}
            </div>
            <div className="flex basis-full flex-wrap gap-1 pl-[3.75rem] sm:basis-auto sm:pl-0">
              {VISIBILITIES.map((v) => (
                <button key={v} disabled={busy || r.visibility === v}
                  onClick={() => oneRow(r, v)}
                  className={`pill whitespace-nowrap !px-2 !py-0.5 !text-[11px] ${r.visibility === v ? "!border-emerald-300/60 !text-emerald-300" : ""}`}>
                  {LABEL[v]}{r.visibility === "private" && v !== "private" && r.publish_cost.amount > 0 &&
                    <span className="ml-1 text-mcz-ember">−{r.publish_cost.amount} {ENERGY}</span>}
                </button>
              ))}
            </div>
            {coachFor === r.id && <div className="w-full basis-full"><RowOptions row={r} coachOnly /></div>}
            {optionsFor === r.id && <div className="w-full basis-full"><RowOptions row={r} /></div>}
          </li>
        ))}
      </ul>

      {data.pages > 1 && (
        <div className="flex items-center gap-2 text-xs text-white/50">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="underline">Previous</button>
          <span>Page {page} of {data.pages}</span>
          <button disabled={page >= data.pages} onClick={() => setPage(page + 1)} className="underline">Next</button>
        </div>
      )}

      {ids.length > 0 && !actionsSeen && (
        <div className="sticky bottom-24 z-20 flex flex-wrap items-center gap-3 rounded-lg border border-mcz-cyan/40 bg-[#0b0b14] px-3 py-2 text-xs shadow-lg">
          <span className="text-white/80">{ids.length} selected</span>
          <button type="button" className="underline text-mcz-cyan"
                  onClick={() => actions.current?.scrollIntoView?.({ behavior: "smooth", block: "center" })}>
            Change visibility or delete ↑
          </button>
          <button type="button" className="underline text-white/50" onClick={() => setSel(new Set())}>Clear</button>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-mcz-ember">{error}</p>}
      {gone && (
        <div className="rounded-lg border border-white/10 p-3 text-sm space-y-1" role="status">
          <p className="text-white/85">{deleteLine(gone)}.</p>
          {gone.results.filter((r) => r.result === "skipped").slice(0, 5)
            .map((r) => <p key={r.id} className="text-[11px] text-white/50">{r.title || `#${r.id}`}: {r.reason}</p>)}
        </div>
      )}
      {outcome && (
        <div className="rounded-lg border border-white/10 p-3 text-sm space-y-1" role="status">
          <p className="text-white/85">{resultLine(outcome)}.{outcome.charged > 0 && <> Charged <span className="text-mcz-ember">−{outcome.charged} {ENERGY}</span>.</>}</p>
          {outcome.stopped && <p className="text-mcz-ember">{outcome.stopped}</p>}
          {outcome.results.filter((r) => r.result === "skipped" || r.result === "not_attempted").slice(0, 5)
            .map((r) => <p key={r.id} className="text-[11px] text-white/50">{r.title || `#${r.id}`}: {r.reason}</p>)}
        </div>
      )}
    </div>
    </div>
  );
}
