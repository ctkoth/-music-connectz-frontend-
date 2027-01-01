// OpportunitieZ: say what you need, or answer somebody who does.
//
// The lists, the limits, who sees whose and every refusal are the server's (apps/economy/opportunitiez.py). No money moves here:
// choosing somebody leads to CollabZ, where it is held.
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import { IconImg } from "../IconImg.jsx";
import MemberName from "../MemberName.jsx";
import { goToSpot, onSpot } from "../goto.js";
import { handOff, onHandoff } from "../handoff.js";
import { findPath, narrowed, roomText } from "../opportunities.js";
import { Failed, Skills, chip, useList } from "../components/lessonz/bits.jsx";
import Card from "../components/opportunitiez/Card.jsx";
import Job from "../components/opportunitiez/Job.jsx";
import PostForm from "../components/opportunitiez/PostForm.jsx";

const VIEWS = [["find", "Find"], ["mine", "My postings"], ["answered", "I answered"], ["notes", "On profiles"]];
const OPEN = "/api/economy/opportunitiez/open/";
const Spin = () => <p className="text-sm text-white/60"><Loader2 size={14} className="mr-1 inline animate-spin" />Loading…</p>;

function Find({ meta, onOpen, onPost }) {
  const [f, setF] = useState({ q: "", skill: "", pay: "", way: "", sort: "new", fit: false, saved: false }), [more, setMore] = useState(null), [moreErr, setMoreErr] = useState(""), [busy, setBusy] = useState(false);
  const { rows: d, err, load } = useList(findPath(f));
  useEffect(() => { setMore(null); setMoreErr(""); }, [d]);
  const set = (k, v) => setF((c) => ({ ...c, [k]: v }));
  const rows = [...(d?.results || []), ...(more?.rows || []).filter((o) => !d.results.some((x) => x.id === o.id))], next = more ? more.next : d?.next;
  const older = () => { setBusy(true); setMoreErr(""); api(findPath(f, next)).then((r) => setMore((m) => ({ rows: [...(m?.rows || []), ...r.results], next: r.next }))).catch((e) => setMoreErr(e.message)).finally(() => setBusy(false)); };
  const save = (o) => api(`${OPEN}${o.id}/save/`, { method: "POST", body: { on: !o.saved } }).then(load).catch((e) => setMoreErr(e.message));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input type="search" className="neon-input flex-1" maxLength={80} placeholder="Song, sound, city or name" aria-label="Search postings" value={f.q} onChange={(e) => set("q", e.target.value)} />
        <select className="neon-input !w-auto" aria-label="Order" data-nomemo="true" value={f.sort} onChange={(e) => set("sort", e.target.value)}><option value="new">Newest</option><option value="pay">Highest pay</option><option value="soon">Closing soon</option></select>
      </div>
      <Skills skills={meta.skills} value={f.skill} onPick={(v) => set("skill", v)} />
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Narrow it">
        {meta.mine.length > 0 && <button type="button" className={chip(f.fit)} aria-pressed={f.fit} onClick={() => set("fit", !f.fit)}>My skills</button>}
        <button type="button" className={chip(f.pay === "paid")} aria-pressed={f.pay === "paid"} onClick={() => set("pay", f.pay === "paid" ? "" : "paid")}>Pays money</button>
        {meta.ways.filter((w) => w.key !== "either").map((w) => <button key={w.key} type="button" className={chip(f.way === w.key)} aria-pressed={f.way === w.key} onClick={() => set("way", f.way === w.key ? "" : w.key)}>{w.label}</button>)}
        <button type="button" className={chip(f.saved)} aria-pressed={f.saved} onClick={() => set("saved", !f.saved)}>Saved</button>
      </div>
      {err && <Failed err={err} onAgain={load} />}
      {!d && !err && <Spin />}
      {d && !rows.length && <div className="space-y-3 py-6"><p className="text-white/75">{narrowed(f) ? "Nothing matches that right now." : "Nothing is up right now. Say what you need and be the first."}</p><button type="button" className="neon-btn-primary !w-auto px-6" onClick={onPost}>Say what you need</button></div>}
      <ul className="divide-y divide-white/15">{rows.map((o) => <Card key={o.id} o={o} onOpen={onOpen} onSave={save} />)}</ul>
      {moreErr && <p role="alert" className="text-sm text-mcz-ember">{moreErr}</p>}
      {next != null && <button type="button" className="re-btn w-full" disabled={busy} onClick={older}>Show more ({rows.length} of {d.total})</button>}
    </div>
  );
}

function List({ view, onOpen, empty, children }) {
  const { rows: d, err, load } = useList(`${OPEN}?view=${view}`);
  return <div className="space-y-3">{children?.(d)}{err && <Failed err={err} onAgain={load} />}{!d && !err && <Spin />}{d && !d.results.length && <p className="py-4 text-white/75">{empty}</p>}<ul className="divide-y divide-white/15">{d?.results.map((o) => <Card key={o.id} o={o} onOpen={onOpen} />)}</ul></div>;
}

/** "What I Need", as members wrote it on their profiles. */
function Notes() {
  const [rows, setRows] = useState(null), [total, setTotal] = useState(0), [err, setErr] = useState(null), [busy, setBusy] = useState(false);
  const load = (offset = 0) => { setBusy(true); return api(`/api/economy/opportunitiez/?offset=${offset}&limit=50`).then((d) => { setRows((c) => (offset ? [...c, ...d.results] : d.results)); setTotal(d.total); setErr(null); }).catch(setErr).finally(() => setBusy(false)); };
  useEffect(() => { load(); }, []);
  return (
    <div className="space-y-3">
      <p className="text-sm text-white/70">What members say they need on their ProfileZ. <button type="button" className="re-link" onClick={() => goToSpot("profilez", "what-i-need")}>Write yours</button></p>
      {err && <Failed err={err} onAgain={() => load()} />}
      {!rows && !err && <Spin />}
      {rows && !rows.length && <p className="py-4 text-white/75">Nobody has written one yet.</p>}
      <ul className="divide-y divide-white/15">{rows?.map((o) => (
        <li key={o.id} className="space-y-1 py-4">
          <p className="flex flex-wrap items-baseline justify-between gap-x-4"><span className="min-w-0 break-words font-display text-lg font-bold">{o.help_needed}</span><button type="button" className="re-link py-2 text-sm" onClick={() => handOff("messagez", "messagez-compose", { people: [o.username] })}>Message</button></p>
          <p className="text-sm text-white/65"><MemberName username={o.username} /></p>
          {[o.status, o.current_reach, o.rate && `Rate: ${o.rate}`].filter(Boolean).map((t) => <p key={t} className="break-words text-sm text-white/75">{t}</p>)}
        </li>
      ))}</ul>
      {rows && rows.length < total && <button type="button" className="re-btn w-full" disabled={busy} onClick={() => load(rows.length)}>Show more</button>}
    </div>
  );
}

export default function OpportunitieZ() {
  const { search } = useLocation();
  const [meta, setMeta] = useState(null), [err, setErr] = useState(null), [view, setView] = useState("find"), [job, setJob] = useState(null), [posting, setPosting] = useState(false);
  const load = useCallback(() => api("/api/economy/opportunitiez/meta/").then((d) => { setMeta(d); setErr(null); }).catch(setErr), []);
  useEffect(() => { load(); }, [load]);
  const tabs = useRef(null), up = () => setTimeout(() => tabs.current?.scrollIntoView({ block: "start" }), 0);
  const go = (v) => { setJob(null); setPosting(false); setView(v); };
  const open = (id) => { setPosting(false); setJob(id); up(); };
  const post = () => { setJob(null); setPosting(true); up(); };
  useEffect(() => onSpot("opportunitiez", (t) => (t === "opportunitiez-mine" ? go("mine") : t === "opportunitiez-post" && post())), []);
  useEffect(() => onHandoff("opportunitiez", (p) => p.job && open(Number(p.job))), []);
  useEffect(() => { const o = new URLSearchParams(search).get("o"); if (/^\d+$/.test(o || "")) open(Number(o)); }, [search]);
  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4">
      <header className="flex items-center gap-3">
        <IconImg icon="opportunitiez.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon sm:h-24 sm:w-24" />
        <div className="min-w-0 space-y-2"><h2 className="sr-only">OpportunitieZ</h2><p className="text-sm text-white/75">Find work that pays what it says, or the person your song is missing.</p>
          {meta && !posting && <button type="button" className="neon-btn-primary !w-auto px-5" onClick={post}>Say what you need</button>}</div>
      </header>
      <div ref={tabs} className="flex scroll-mt-28 gap-1 overflow-x-auto border-b border-white/15" role="tablist" aria-label="OpportunitieZ">
        {VIEWS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={view === k} data-tour={k === "mine" ? "opportunitiez-mine" : undefined} onClick={() => go(k)} className={`min-h-[44px] shrink-0 border-b-2 px-3 text-sm ${view === k ? "border-mcz-gold font-semibold text-white" : "border-transparent text-white/65 hover:text-white"}`}>{l}</button>)}
      </div>
      {!meta && (err ? <Failed err={err} onAgain={load} /> : <Spin />)}
      {meta && posting && <PostForm meta={meta} onBack={() => setPosting(false)} onDone={(d) => { load(); setView("mine"); open(d.id); }} />}
      {meta && job && !posting && <Job key={job} id={job} meta={meta} onChange={load} onBack={() => { setJob(null); up(); }} />}
      {meta && !job && !posting && <>
        {view === "find" && <Find meta={meta} onOpen={open} onPost={post} />}
        {view === "mine" && <List view="mine" onOpen={open} empty="You haven't posted anything yet.">{(d) => d && roomText(d.room) && <p className="text-xs text-white/60">{roomText(d.room)}</p>}</List>}
        {view === "answered" && <List view="answered" onOpen={open} empty="Nothing yet. Open one you could do and say so; it's free." />}
        {view === "notes" && <Notes />}
      </>}
    </div>
  );
}
