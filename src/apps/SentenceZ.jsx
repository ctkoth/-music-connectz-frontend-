// SentenceZ — notes with word-processor formatting, on the home screen, with a writing coach. A note can be scored on the same five
// lyric dimensions the voice coach uses, each with its reason and the one fix. Any
// dimension under the server's `fix_below` (6) gets a door into the Sentence ConnectZ
// fixer for that dimension, carrying your words.
//
// It decides nothing: the dimensions, the price, the limit, the threshold and every
// number come from /api/economy/writecoach/.
import ReportAI from "../components/ReportAI.jsx";
import { useEffect, useRef, useState } from "react";
import { Loader2, PenLine } from "lucide-react";
import { api } from "../api.js";
import { readDevice, writeDevice } from "../workSaveCore.js";
import TrashList from "../components/TrashList.jsx";
import { Organise, Shelves } from "../components/NoteShelves.jsx";
import { filtering, listUrl, metaUrl, showLocalOnly } from "../noteOrganise.js";
import NoteImport from "../components/NoteImport.jsx";
import NoteEditor from "../components/NoteEditor.jsx";
import { INDEX_KEY, mergeNotes, noteName } from "../notes.js";
import { handOff, onHandoff } from "../handoff.js";
import { textToHtml } from "../noteImport.js";
import { PROMPTZ } from "../resources.js";
import { Price } from "../components/Price.jsx";
import AiEnergy, { useAiEnergy } from "../components/AiEnergy.jsx";
import { RatingNumber, RatingRow } from "../components/Rating.jsx";
import LoadGate from "../components/LoadGate.jsx";
import Doors from "../components/Doors.jsx";
import { DeviceList, DeviceRead, Gain } from "../components/Devices.jsx";
import PastRead from "../components/PastRead.jsx";
import SkillTagger, { forgetMySkills } from "../components/SkillTagger.jsx";
import { labelForSkill } from "../personaSkills.js";
import GhostBoard from "../components/GhostBoard.jsx";
import { improvePayload } from "../improve.js";
import { changeLine, movedLine } from "../noteShare.js";
import { goToSpot } from "../goto.js";

const LENS_KEY = "mcz_ghost_lens";
const readLens = () => { try { return localStorage.getItem(LENS_KEY) || ""; } catch { return ""; } };
const readIndex = () => { try { return JSON.parse(localStorage.getItem(INDEX_KEY) || "[]"); } catch { return []; } };
const writeIndex = (list) => { try { localStorage.setItem(INDEX_KEY, JSON.stringify(list)); } catch { /* the account still lists them */ } };
// The one document SentenceZ kept before it held notes was "lyrics": it is listed as the member's first note.
const localNotes = () => {
  const list = readIndex();
  const old = readDevice("sentencez", "lyrics");
  return old && !list.some((n) => n.wid === "lyrics") ? [...list, { wid: "lyrics", name: noteName(old.data?.title, old.data?.text), updated: old.updated }] : list;
};

export default function SentenceZ() {
  const [s, setS] = useState(null);
  const [loadErr, setLoadErr] = useState("");
  const [remote, setRemote] = useState([]);
  const [info, setInfo] = useState(null);       // the list's folders, tags, folder number and search snippets
  const [view, setView] = useState({ folder: "all", tag: "", pinned: false });
  const [organising, setOrganising] = useState("");
  const [local, setLocal] = useState(localNotes);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);       // the wid on screen, or null for the list
  const [opening, setOpening] = useState("");
  const [{ title, text }, setNote] = useState({ title: "", text: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [res, setRes] = useState(null);
  const ae = useAiEnergy();
  const [picked, setPicked] = useState([]);     // the unused devices the member wants worked in
  const pick = (k) => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  const [lens, setLens] = useState(readLens);   // whose ears: "" (the page), "rapz" or "singz"
  const pickLens = (k) => { setLens(k); setRes(null); try { localStorage.setItem(LENS_KEY, k); } catch { /* private window */ } };

  const [genre, setGenre] = useState("");
  const [ranked, setRanked] = useState(false);
  const [boardV, setBoardV] = useState(0);
  const [writer, setWriter] = useState(null);   // Sentence ConnectZ's price, so it is on this screen before anything is pressed
  const [forSkill, setForSkill] = useState("");  // the writing skill PersonaZ sent them here to have rated
  const [before, setBefore] = useState(null);   // the last read of this note, so a re-read says how it moved
  useEffect(() => { api("/api/economy/sentencez/").then(setWriter).catch(() => {}); }, []);

  const load = () => api("/api/economy/writecoach/").then((d) => { setS(d); setLoadErr(""); })
    .catch((e) => setLoadErr(e.message || "The writing coach didn't load."));
  const loadNotes = (v = view, q = query) => api(listUrl({ ...v, q })).then((d) => { setRemote(d.works || []); setInfo(d); })
    .catch(() => { /* signed out or offline: this device's notes are still listed */ });
  // One request per pause in typing, and a ticket so a slow old answer cannot overwrite a newer one.
  const ticket = useRef(0);
  useEffect(() => {
    const t = ++ticket.current;
    const id = setTimeout(() => { api(listUrl({ ...view, q: query })).then((d) => { if (t === ticket.current) { setRemote(d.works || []); setInfo(d); } }).catch(() => {}); }, query ? 300 : 0);
    return () => clearTimeout(id);
  }, [view, query]);   // eslint-disable-line react-hooks/exhaustive-deps
  const pin = async (n) => {
    try { await api(metaUrl(n.wid), { method: "PATCH", body: { pinned: !n.pinned } }); loadNotes(); }
    catch (e) { setMsg(e.message || "That didn't save."); }
  };
  useEffect(() => { load(); }, []);

  const keepLocal = (list) => { writeIndex(list); setLocal(list); };

  // A note this device has never held is fetched first, so nobody types over an empty page that has an account copy.
  async function openNote(wid) {
    setMsg(""); setRes(null); setNote({ title: "", text: "" });
    if (!readDevice("sentencez", wid) && remote.some((n) => n.wid === wid)) {
      setOpening(wid);
      try {
        const r = await api(`/api/economy/works/sentencez/${wid}/`);
        writeDevice("sentencez", wid, { updated: r.updated, name: r.name, data: r.data });
      } catch (e) { setMsg(e.message || "That note didn't open."); return; }
      finally { setOpening(""); }
    }
    setOpen(wid);
  }
  const saved = (name) => keepLocal([{ wid: open, name, updated: Date.now() }, ...readIndex().filter((n) => n.wid !== open)]);
  // Open another note from inside one. Its account copy is fetched first (it may be new, or newer than this device's), so the page
  // never opens empty over a note that has words.
  async function goNote(w) {
    setMsg("");
    try {
      const r = await api(`/api/economy/works/sentencez/${w}/`);
      writeDevice("sentencez", w, { updated: r.updated, name: r.name, data: r.data });
    } catch (e) { setMsg(e.message || "That note didn't open."); return; }
    setOpen(null); setRes(null); setBefore(null); setNote({ title: "", text: "" });
    setTimeout(() => { loadNotes(); setOpen(w); }, 30);
  }
  // Words sent from another app become their own new note, so nothing already written is touched.
  useEffect(() => onHandoff("sentencez", async (p) => {
    if (p.skill) setForSkill(String(p.skill));
    if (!p.text) return;
    const note = { wid: `n${Date.now().toString(36)}`, name: String(p.title || "").slice(0, 120) || String(p.text).trim().split("\n")[0].slice(0, 120), updated: Date.now() };
    const data = { title: String(p.title || "").slice(0, 120), html: textToHtml(p.text), text: String(p.text) };
    writeDevice("sentencez", note.wid, { updated: note.updated, name: note.name, data });
    writeIndex([note, ...readIndex()]); setLocal(localNotes());
    setOpen(note.wid);
    try { await api(`/api/economy/works/sentencez/${note.wid}/`, { method: "PUT", body: { name: note.name, updated: note.updated, data } }); }
    catch (e) { setMsg(`Kept on this device. ${e.message}`); }
  }), []);   // eslint-disable-line react-hooks/exhaustive-deps
  const back = () => { setOpen(null); setMsg(""); setRes(null); loadNotes(); };
  async function remove() {
    const wid = open;
    try { await api(`/api/economy/works/sentencez/${wid}/`, { method: "DELETE" }); }
    catch (e) { setMsg(e.message || "Couldn't delete it from your account. Try again."); return; }
    try { localStorage.removeItem(`mcz_work:sentencez:${wid}`); } catch { /* blocked */ }
    keepLocal(readIndex().filter((n) => n.wid !== wid));
    setRemote((r) => r.filter((n) => n.wid !== wid));
    setOpen(null); setRes(null); setBefore(null);
  }

  async function score() {
    setBusy(true); setMsg(""); setRes(null); setPicked([]);
    try {
      const r = await api("/api/economy/writecoach/", { method: "POST", body: { text, title, lens, genre, ...(forSkill ? { skills_used: [forSkill] } : {}) } });
      if (res?.score_exact != null && r.score_exact !== res.score_exact) setBefore(res.score_exact);
      setRes(r); setRanked(!!r.ranked); load();
    } catch (e) { setMsg(e.message || "Couldn't score that. Nothing was charged."); }
    finally { setBusy(false); }
  }
  async function rank() {
    try {
      const r = await api(`/api/economy/writecoach/${res.id}/rank/`, { method: "POST", body: { on: !ranked } });
      setRanked(r.ranked); setBoardV((v) => v + 1); setMsg("");
    } catch (e) { setMsg(e.message || "That didn't save."); }
  }
  function fix(d) {
    handOff("sentenceconnectz", "", { kind: d.fixer, text });
  }

  // The account answers the search (title, tags and the words inside a note). A note only on this device has its title matched here.
  const notes = mergeNotes(remote, showLocalOnly(view) ? local.filter((n) => !query.trim() || String(n.name || "").toLowerCase().includes(query.trim().toLowerCase())) : [], "");
  const over = !!s && text.length > s.max_chars;
  const rating = forSkill && (
    <div className="flex items-center gap-3 rounded-2xl border border-mcz-gold/50 bg-mcz-gold/[0.07] p-3" data-tour="rating-skill">
      <p className="min-w-0 flex-1 text-sm font-bold text-white">Rating your {labelForSkill(forSkill)}
        <span className="block text-xs font-normal text-white/70">{open ? "Write or paste your lyrics, then press Rate my lyrics below." : "Open a note, or start a new one."}</span></p>
      <button type="button" className="min-h-[44px] px-2 text-xs text-white/70 underline" onClick={() => setForSkill("")}>Stop</button>
    </div>
  );
  const m = ae?.xp_multiplier || 1;

  if (!open) {
    return (
      <div className="mx-auto max-w-3xl space-y-3 p-4">
        <div className="flex items-center gap-3">
          <h2 className="flex-1 font-display text-xl font-extrabold">SentenceZ</h2>
          <button className="neon-btn-primary !w-auto px-4" onClick={() => openNote(`n${Date.now().toString(36)}`)}>＋ New note</button>
        </div>
        {rating}
        <input className="neon-input !py-2 text-sm" placeholder="Search titles, tags and the words inside notes" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search notes" />
        <NoteImport onDone={(made) => { keepLocal([...made.map(({ wid, name, updated }) => ({ wid, name, updated })), ...readIndex()]); loadNotes(); }} />
        {msg && <p role="alert" className="text-xs text-mcz-ember">{msg}</p>}
        <Shelves info={info ? { ...info, works: remote } : null} view={view} setView={setView} />
        {notes.map((n) => (
          <div key={n.wid} className="re-card space-y-2">
            <div className="flex items-start gap-2">
              <button type="button" className="min-w-0 flex-1 text-left" disabled={!!opening} onClick={() => openNote(n.wid)}>
                <span className="block truncate font-bold">{n.name || "Untitled"}</span>
                <span className="text-[11px] text-white/55">
                  {opening === n.wid ? "Opening…" : new Date(n.updated).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                  {n.folder ? ` · 📁 ${n.folder}` : ""}{(n.tags || []).map((t) => ` #${t}`).join("")}
                </span>
                {info?.matches?.[n.wid] && <span className="mt-0.5 block text-[11px] italic text-white/70">{info.matches[n.wid]}</span>}
              </button>
              {remote.some((r) => r.wid === n.wid) && (
                <>
                  <button type="button" className={`px-1 text-lg ${n.pinned ? "text-amber-300" : "text-white/40"}`} aria-pressed={!!n.pinned} aria-label={n.pinned ? "Unpin" : "Pin to the top"} title={n.pinned ? "Unpin" : "Pin to the top · free"} onClick={() => pin(n)}>★</button>
                  <button type="button" className="px-1 text-xs text-white/60 underline" onClick={() => setOrganising(organising === n.wid ? "" : n.wid)}>Organise</button>
                </>
              )}
            </div>
            {organising === n.wid && <Organise key={n.wid} note={n} info={info} onChanged={() => loadNotes()} />}
          </div>
        ))}
        <TrashList onChanged={loadNotes} />
        <GhostBoard />
        {!notes.length && <p className="text-sm text-white/55">{filtering({ ...view, q: query }) ? "No note matches. Search looks at titles, tags and the words inside each note." : "No notes yet. Press New note."}</p>}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4">
      <button type="button" className="re-link text-sm" onClick={back}>← All notes</button>
      {rating}
      <NoteEditor key={open} wid={open} onChange={setNote} onSaved={saved} onDelete={remove} onOpenNote={goNote} others={notes.filter((n) => n.wid !== open && n.name)} />
      {msg && <p role="alert" className="text-xs text-mcz-ember">{msg}</p>}

      {!s ? <LoadGate error={loadErr} what="the writing coach" onRetry={load} /> : (
        <div className="re-card space-y-2">
          <h3 className="text-sm font-semibold text-white">✍️ Ghostwriter coach</h3>
          <p className="text-sm text-white/60">
            This song's lyrics scored out of 10 on {Object.values(s.dimensions).join(", ")}, each with what, why and how.
            Anything under {s.fix_below} opens the Sentence ConnectZ writer for that, with your words.
          </p>
          {s.lenses && (
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Read it as">
              <span className="text-[11px] text-white/55">Read it as</span>
              {[["", "Lyrics ✍️"], ...Object.entries(s.lenses)].map(([k, label]) => (
                <button key={k} type="button" aria-pressed={lens === k} onClick={() => pickLens(k)}
                        className={`rounded-full px-2.5 py-1 text-[12px] ring-1 ${lens === k ? "bg-mcz-cyan/20 text-mcz-cyan ring-mcz-cyan/40" : "bg-white/5 text-white/60 ring-white/10"}`}>{label}</button>
              ))}
            </div>
          )}
          {s.genres && (
            <select className="neon-input !py-1.5 text-sm" value={genre} onChange={(e) => { setGenre(e.target.value); setRes(null); }} aria-label="Genre">
              <option value="">Genre (optional)</option>
              {s.genres.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          )}
          <p className="text-[11px] text-white/55">{s.caveat}</p>
          {s.devices && <DeviceList devices={s.devices} />}
          <div className="flex flex-wrap items-center gap-2">
            <button className="neon-btn-primary !w-auto px-5" disabled={busy || !text.trim() || over || !s.configured || !s.affordable} onClick={score}>
              {busy ? <Loader2 size={15} className="animate-spin" /> : <PenLine size={15} />} Rate my lyrics
            </button>
            <span className="text-[11px]">
              <Price amount={s.cost_cents} emoji={PROMPTZ} freeToday={s.free_today} /> <AiEnergy />{" "}
              <span className="text-emerald-300">+{Math.round(10 * m)}–{Math.round(60 * m)} ⭐</span>
              <span className="text-white/55"> · unchanged words are re-shown free · an unreadable answer isn't charged</span>
            </span>
          </div>
          {over && <p className="text-xs text-mcz-ember">The coach reads up to {s.max_chars.toLocaleString()} characters.</p>}
          {!s.configured && <p className="text-xs text-mcz-ember">The writing coach isn't switched on yet.</p>}
        </div>
      )}

      <GhostBoard version={boardV} />

      {res && s && (
        <div className="re-card space-y-3">
          <div className="flex items-baseline gap-3">
            <RatingNumber value={res.score} exact={res.score_exact} outOf />
            <p className="flex-1 text-[13px] text-white/75">{res.verdict}</p>
          </div>
          {Array.isArray(res.skills_used) && (
            <SkillTagger key={res.id} value={res.skills_used} persona="ghostwriter" note="This score shows under the skill in PersonaZ and on your profile."
              save={async (skills_used) => { const r = await api(`/api/economy/writecoach/${res.id}/skills/`, { method: "POST", body: { skills_used } }); forgetMySkills(); return r; }} />
          )}
          {movedLine(before, res.score_exact) && <p className="text-[12px] text-emerald-300">{movedLine(before, res.score_exact)}</p>}
          <div>
            <button type="button" className="re-btn !w-auto px-3" aria-pressed={ranked} onClick={rank}>
              {ranked ? "🏆 On the leaderboards · take off" : "🏆 Put on the leaderboards · free"}
            </button>
            {msg && <p role="alert" className="text-xs text-mcz-ember">{msg}</p>}
            <p className="text-[11px] text-white/55">Shows your handle, score and genre, never your words. Only put up your own writing.</p>
          </div>
          {res.cached && <p className="text-[12px] text-emerald-300">Same words as before: your saved read, nothing spent.</p>}
          {res.potential > res.score_exact && <p className="text-[12px] text-emerald-300">Estimated {res.potential}/10 with the fixes made (now {res.score_exact}).</p>}
          {res.xp_awarded > 0 && <p className="text-[12px] text-emerald-300">+{res.xp_awarded} ⭐ XP</p>}
          {res.dimensions.map((d) => (
            <div key={d.key} className="space-y-1 rounded-lg bg-white/5 p-2.5">
              <RatingRow value={d.score} label={d.label} />
              {d.what && <p className="text-[12px] text-white/60"><b className="text-white/80">What:</b> {d.what}</p>}
              {d.why && <p className="text-[12px] text-white/60"><b className="text-white/80">Why:</b> {d.why}</p>}
              {d.fix && <p className="text-[12px] text-white/60"><b className="text-white/80">How:</b> {d.fix}</p>}
              <Gain points={d.gain} on={`on ${d.label.split(" ")[0].toLowerCase()}`} />
              {d.fixer && (
                <button type="button" className="re-link text-[12px]" onClick={() => fix(d)}>
                  Fix {d.label.split(" ")[0].toLowerCase()} in Sentence ConnectZ →
                </button>
              )}
            </div>
          ))}
          {res.corrections?.length > 0 && (
            <div className="space-y-1 rounded-lg bg-white/5 p-2.5">
              <p className="re-label">Spelling &amp; grammar ({res.corrections.length})</p>
              {res.corrections.map((c) => (
                <p key={c.wrong} className="text-[13px] text-white/75"><s className="text-white/45">{c.wrong}</s> → <b>{c.right}</b></p>
              ))}
              <p className="text-[11px] text-white/55">{res.spelling_note}</p>
            </div>
          )}
          {res.devices && <DeviceRead used={res.devices} ideas={res.suggestions} combos={res.combos} picked={picked} onPick={pick} />}
          <div className="space-y-1">
            {changeLine(res) && <p className="text-[12px] text-emerald-300">{changeLine(res)}</p>}
            {writer && (
              <p className="text-[12px]">
                Fixing it in Sentence ConnectZ: <Price amount={writer.cost_cents} emoji={PROMPTZ} freeToday={writer.free_today} /> <AiEnergy /> <span className="text-white/55">· charged there, only when you press Write, not if it fails</span>
              </p>
            )}
            <button type="button" className="neon-btn-primary !w-auto px-5" onClick={() => handOff("sentenceconnectz", "", improvePayload(text, res, picked))}>
              Export &amp; improve in Sentence ConnectZ →
            </button>
            <p className="text-[11px] text-white/55">
              Free to open. Your words, the weak parts{picked.length ? ` and ${picked.length} picked device${picked.length === 1 ? "" : "s"}` : ""} go with you. Writing shows its price before you press.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {[["rapz", "Rap it for RapZ →"], ["singz", "Sing it for SingZ →"]].map(([k, label]) => (
              <button key={k} type="button" className="re-link text-[13px]" onClick={() => goToSpot(k)}>{label}</button>
            ))}
          </div>
          <Doors item={{ title: title || "My lyrics", text, kind: "text" }} />
          <ReportAI app="sentencez" id={res.id} said={[res.verdict, res.dimensions, res.corrections, res.suggestions]} />
        </div>
      )}

      {s?.history?.length > 0 && (
        <div className="space-y-1">
          <p className="re-label">Your reads</p>
          {s.history.map((h) => <PastRead key={h.id} h={h} dims={s.dimensions} />)}
        </div>
      )}
    </div>
  );
}
