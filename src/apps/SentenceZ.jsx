// SentenceZ — notes with word-processor formatting, on the home screen, with a writing coach. A note can be scored on the same five
// lyric dimensions the voice coach uses, each with its reason and the one fix. Any
// dimension under the server's `fix_below` (6) gets a door into the Sentence ConnectZ
// fixer for that dimension, carrying your words.
//
// It decides nothing: the dimensions, the price, the limit, the threshold and every
// number come from /api/economy/writecoach/.
import { useEffect, useState } from "react";
import { Loader2, PenLine } from "lucide-react";
import { api } from "../api.js";
import { readDevice, writeDevice } from "../workSaveCore.js";
import NoteEditor from "../components/NoteEditor.jsx";
import { INDEX_KEY, mergeNotes, noteName } from "../notes.js";
import { handOff } from "../handoff.js";
import { PROMPTZ } from "../resources.js";
import { Price } from "../components/Price.jsx";
import AiEnergy, { useAiEnergy } from "../components/AiEnergy.jsx";
import { RatingNumber, RatingRow } from "../components/Rating.jsx";
import LoadGate from "../components/LoadGate.jsx";
import Doors from "../components/Doors.jsx";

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
  const [local, setLocal] = useState(localNotes);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);       // the wid on screen, or null for the list
  const [opening, setOpening] = useState("");
  const [{ title, text }, setNote] = useState({ title: "", text: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [res, setRes] = useState(null);
  const ae = useAiEnergy();

  const load = () => api("/api/economy/writecoach/").then((d) => { setS(d); setLoadErr(""); })
    .catch((e) => setLoadErr(e.message || "The writing coach didn't load."));
  const loadNotes = () => api("/api/economy/works/?app=sentencez").then((d) => setRemote(d.works || []))
    .catch(() => { /* signed out or offline: this device's notes are still listed */ });
  useEffect(() => { load(); loadNotes(); }, []);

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
  const back = () => { setOpen(null); setMsg(""); setRes(null); loadNotes(); };
  async function remove() {
    const wid = open;
    try { await api(`/api/economy/works/sentencez/${wid}/`, { method: "DELETE" }); }
    catch (e) { setMsg(e.message || "Couldn't delete it from your account. Try again."); return; }
    try { localStorage.removeItem(`mcz_work:sentencez:${wid}`); } catch { /* blocked */ }
    keepLocal(readIndex().filter((n) => n.wid !== wid));
    setRemote((r) => r.filter((n) => n.wid !== wid));
    setOpen(null); setRes(null);
  }

  async function score() {
    setBusy(true); setMsg(""); setRes(null);
    try {
      const r = await api("/api/economy/writecoach/", { method: "POST", body: { text, title } });
      setRes(r); load();
    } catch (e) { setMsg(e.message || "Couldn't score that. Nothing was charged."); }
    finally { setBusy(false); }
  }
  function fix(d) {
    handOff("sentenceconnectz", "", { kind: d.fixer, text });
  }

  const notes = mergeNotes(remote, local, query);
  const over = !!s && text.length > s.max_chars;
  const m = ae?.xp_multiplier || 1;

  if (!open) {
    return (
      <div className="mx-auto max-w-3xl space-y-3 p-4">
        <div className="flex items-center gap-3">
          <h2 className="flex-1 font-display text-xl font-extrabold">SentenceZ</h2>
          <button className="neon-btn-primary !w-auto px-4" onClick={() => openNote(`n${Date.now().toString(36)}`)}>＋ New note</button>
        </div>
        <input className="neon-input !py-2 text-sm" placeholder="Search notes" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search notes" />
        {msg && <p role="alert" className="text-xs text-mcz-ember">{msg}</p>}
        {notes.map((n) => (
          <button key={n.wid} type="button" className="re-card block w-full text-left" disabled={!!opening} onClick={() => openNote(n.wid)}>
            <span className="block truncate font-bold">{n.name || "Untitled"}</span>
            <span className="text-[11px] text-white/55">{opening === n.wid ? "Opening…" : new Date(n.updated).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
          </button>
        ))}
        {!notes.length && <p className="text-sm text-white/55">{query ? "No note has that in its title." : "No notes yet. Press New note."}</p>}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4">
      <button type="button" className="re-link text-sm" onClick={back}>← All notes</button>
      <NoteEditor key={open} wid={open} onChange={setNote} onSaved={saved} onDelete={remove} />
      {msg && <p role="alert" className="text-xs text-mcz-ember">{msg}</p>}

      {!s ? <LoadGate error={loadErr} what="the writing coach" onRetry={load} /> : (
        <div className="re-card space-y-2">
          <p className="text-sm text-white/60">
            Writing coach: your note scored on {Object.values(s.dimensions).join(", ")}. Anything under {s.fix_below} opens
            the Sentence ConnectZ writer for that, with your words.
          </p>
          <p className="text-[11px] text-white/55">{s.caveat}</p>
          <div className="flex flex-wrap items-center gap-2">
            <button className="neon-btn-primary !w-auto px-5" disabled={busy || !text.trim() || over || !s.configured || !s.affordable} onClick={score}>
              {busy ? <Loader2 size={15} className="animate-spin" /> : <PenLine size={15} />} Score my writing
            </button>
            <span className="text-[11px]">
              <Price amount={s.cost_cents} emoji={PROMPTZ} freeToday={s.free_today} /> <AiEnergy />{" "}
              <span className="text-emerald-300">+{Math.round(10 * m)}–{Math.round(60 * m)} ⭐</span>
              <span className="text-white/55"> · an unreadable answer isn't charged</span>
            </span>
          </div>
          {over && <p className="text-xs text-mcz-ember">The coach reads up to {s.max_chars.toLocaleString()} characters.</p>}
          {!s.configured && <p className="text-xs text-mcz-ember">The writing coach isn't switched on yet.</p>}
        </div>
      )}

      {res && s && (
        <div className="re-card space-y-3">
          <div className="flex items-baseline gap-3">
            <RatingNumber value={res.score} exact={res.score_exact} outOf />
            <p className="flex-1 text-[13px] text-white/75">{res.verdict}</p>
          </div>
          {res.xp_awarded > 0 && <p className="text-[12px] text-emerald-300">+{res.xp_awarded} ⭐ XP</p>}
          {res.dimensions.map((d) => (
            <div key={d.key} className="space-y-1 rounded-lg bg-white/5 p-2.5">
              <RatingRow value={d.score} label={d.label} detail={d.why} />
              {d.fix && <p className="text-[12px] text-white/60">Fix: {d.fix}</p>}
              {d.fixer && (
                <button type="button" className="re-link text-[12px]" onClick={() => fix(d)}>
                  Fix {d.label.split(" ")[0].toLowerCase()} in Sentence ConnectZ →
                </button>
              )}
            </div>
          ))}
          <Doors item={{ title: title || "My lyrics", text, kind: "text" }} />
        </div>
      )}

      {s?.history?.length > 0 && (
        <div className="space-y-1">
          <p className="re-label">Your reads</p>
          {s.history.map((h) => (
            <RatingRow key={h.id} value={h.overall} exact={h.overall} label={h.title || new Date(h.created_at).toLocaleDateString()}
                       detail={Object.entries(h.scores).map(([k, v]) => `${s.dimensions[k]?.split(" ")[0] || k} ${v}`).join(" · ")} />
          ))}
        </div>
      )}
    </div>
  );
}
