// JournalZ 📔 — the diary, and the only tab here that says nothing by default.
//
// Everything else in this app publishes the moment you press the button. This
// one does not, and the screen has to make that obvious rather than merely
// true: the visibility control sits in the composer with "Just me" already
// chosen, the people you tag carry a line saying they haven't been told, and
// the one control that changes any of that — Publish — quotes what it costs
// AND names who it is about to notify before it does either.
//
// Everything numeric on this screen comes from the server: the tier's room
// (`/journalz/cost/`), the character limit (`limits.js`), the QuestZ reward,
// and every price on a destination row. Nothing here is retyped, which is the
// rule that stopped "20 free prompts" drifting into nine places.
import DateLink from "../components/DateLink.jsx";
import { useEffect, useRef, useState } from "react";
import {
  Calendar, Clock, Download, Loader2, Lock, MapPin, Pencil, Plus, RefreshCw, Search,
  Send, Star, Tag, Trash2, Users, X as XIcon,
} from "lucide-react";
import { api } from "../api.js";
import { asList, asDict } from "../shape.js";
import { journalDraftFromEntry } from "../editing.js";
import EntryAttachments, { newKey } from "../components/EntryAttachments.jsx";
import MediaGallery from "../components/MediaGallery.jsx";
import { albumLine, sendItems } from "../journalMedia.js";
import { useCharLimit } from "../limits.js";
import CharLimit from "../CharLimit.jsx";
import MediaFields from "../MediaFields.jsx";
import { hasBlobs, mediaItems, storageNote, uploadBlob, uploadWork } from "../uploadWork.js";
import { ENERGY } from "../resources.js";
import { goToSpot, openMember } from "../goto.js";
import { handOff, onHandoff } from "../handoff.js";
import { IconImg } from "../IconImg.jsx";
import MentionText from "../MentionParser.jsx";
import JournalShelves from "../components/JournalShelves.jsx";
import JournalReminder from "../components/JournalReminder.jsx";
import JournalInsight from "../components/JournalInsight.jsx";
import JournalTrash from "../components/JournalTrash.jsx";
import { deleteConfirm } from "../journalTrash.js";
import JournalStart from "../components/JournalStart.jsx";
import { composerShelf, journalValue, listParams, starBody, toneFor } from "../journalShelves.js";
import { emptyLine, hasOptions, mergePage, narrowed, olderLabel, showingLine } from "../journalPaging.js";

const today = () => new Date().toISOString().slice(0, 10);

/** A cost the way the paradigm wants it: what leaves, in red, with its mark.
 *  `null` means the destination quotes its own price on its own button — a
 *  second copy of a number that moves during a session is a stale quote, and a
 *  stale quote is the same lie as no quote. */
function Price({ cost }) {
  if (cost === null || cost === undefined) return <span className="text-white/55">priced there</span>;
  if (!cost.amount) return <span className="text-emerald-300">Free</span>;
  return (
    <span className={cost.affordable ? "text-mcz-ember" : "text-mcz-ember/60"}>
      −{cost.amount} {ENERGY}
      {!cost.affordable && <span className="text-white/50"> · we'll take what's there</span>}
    </span>
  );
}

/** A tier gate, rendered as an offer instead of a wall.
 *
 * The 403 body carries what is behind the door for THIS member — how many
 * entries are waiting, what the feature is — so the lock can say what
 * upgrading opens rather than just naming a price. A gate that only says no is
 * a dead end, and this app doesn't do those. */
function Gate({ gate, children = null }) {
  if (!gate) return children;
  const d = asDict(gate);
  return (
    <div className="rounded-xl border border-mcz-gold/25 bg-mcz-gold/[0.06] p-3">
      <p className="flex items-center gap-2 text-[13px] font-bold text-mcz-gold">
        <Lock size={13} /> {d.detail}
      </p>
      {d.blurb && <p className="mt-1 text-[11px] text-white/55">{d.blurb}</p>}
      {(d.preview?.what || d.what) && (
        <p className="mt-1 text-[11px] text-white/60">{d.preview?.what || d.what}</p>
      )}
      {d.always_free && <p className="mt-1 text-[11px] text-emerald-300/80">{d.always_free}</p>}
      <button className="neon-btn-primary mt-2 !w-auto px-4 text-[12px]"
              onClick={() => goToSpot("membershipz", "")}>
        See MembershipZ
      </button>
    </div>
  );
}

/** Where an entry can go next. Same contract as the PostZ door list: the
 *  server decides which apps can do something with it and what each still
 *  needs, and a door that can't go is greyed WITH the reason rather than
 *  dropped — "the coach wants a recording" is an answer, a missing button is
 *  a member concluding SingZ is broken. */
function OpenIn({ entry, busy, onGo }) {
  const dests = asList(entry.destinations);
  if (!dests.length) return null;
  return (
    <div className="mt-2 space-y-1.5 rounded-xl border border-white/[0.06] bg-black/20 p-2.5"
         data-tour="journalz-open-in">
      <p className="text-[10px] uppercase tracking-widest text-white/55">Take this entry to</p>
      {dests.map((d) => (
        <div key={d.app + d.label} className="rounded-lg border border-white/[0.06] p-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <button onClick={() => onGo(d)} disabled={!d.available}
                    className={`text-[12px] font-semibold ${d.available
                      ? "text-white hover:text-mcz-gold" : "cursor-not-allowed text-white/50"}`}>
              {d.label}
            </button>
            <span className="text-[11px]"><Price cost={d.cost} /></span>
            {d.gain?.what && <span className="text-[11px] text-emerald-300/70">→ {d.gain.what}</span>}
          </div>
          <p className="mt-0.5 text-[11px] leading-relaxed text-white/60">{d.what}</p>
          {d.warn && <p className="mt-0.5 text-[11px] text-mcz-ember/80">{d.warn}</p>}
          {!d.available && (
            <p className="mt-1 text-[11px] text-mcz-ember/80">Needs {asList(d.needs).join("; ")}.</p>
          )}
        </div>
      ))}
      {busy && <p className="flex items-center gap-2 text-[11px] text-white/60">
        <Loader2 className="animate-spin" size={12} /> Handing it over…</p>}
    </div>
  );
}

/** Chips you type into. Used for tags and for the people on an entry.
 *
 * Deliberately not an autocomplete against the member list: the people on a
 * diary entry are often not on this platform at all, and a picker that only
 * accepts members would quietly refuse half of somebody's life. The server
 * answers with which names resolved and which didn't, and the composer shows
 * that answer — see `dropped` below. */
function Chips({ value, onChange, placeholder, prefix = "", max, icon: Icon }) {
  const [draft, setDraft] = useState("");
  const list = asList(value);
  const add = () => {
    const v = draft.trim().replace(/^[#@]/, "");
    if (!v || list.includes(v)) return setDraft("");
    onChange([...list, v]);
    setDraft("");
  };
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-1.5">
        {Icon && <Icon size={13} className="text-white/50" />}
        {list.map((v) => (
          <span key={v} className="pill !py-0.5 text-[11px]">
            {prefix}{v}
            <button className="ml-1 text-white/55 hover:text-mcz-ember"
                    onClick={() => onChange(list.filter((x) => x !== v))}>
              <XIcon size={10} className="inline" />
            </button>
          </span>
        ))}
        <input className="neon-input !w-40 !py-1 text-[11px]" value={draft}
               placeholder={placeholder}
               onChange={(e) => setDraft(e.target.value)}
               onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } }}
               onBlur={add} />
      </div>
      {max != null && (
        <p className="text-[10px] text-white/30">
          {list.length}/{max} — your tier's room.{" "}
          <button type="button" onClick={() => goToSpot("membershipz", "")} className="underline">
            More on Premium.
          </button>
        </p>
      )}
    </div>
  );
}

export default function JournalZ() {
  const [data, setData] = useState(null);
  const [cost, setCost] = useState(null);
  const [view, setView] = useState("mine");
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("");
  const [place, setPlace] = useState("");
  const [person, setPerson] = useState("");
  const [dayFilter, setDayFilter] = useState("");
  const [mood, setMood] = useState("");
  const [shelf, setShelf] = useState("");            // "" all · "main" · a journal id
  const [starredOnly, setStarredOnly] = useState(false);
  const [has, setHas] = useState("");          // only entries that carry this kind of attachment
  const [olderBusy, setOlderBusy] = useState(false);
  const [entryShelf, setEntryShelf] = useState("");  // the journal the composer files into ("" = main)
  const [err, setErr] = useState("");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState("");

  // The composer.
  const [day, setDay] = useState(today);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [entryMood, setEntryMood] = useState("");
  const [weather, setWeather] = useState("");
  const [tags, setTags] = useState([]);
  const [people, setPeople] = useState([]);
  const [placeName, setPlaceName] = useState("");
  const [coords, setCoords] = useState(null);       // {lat, lng} once located
  const [placeExact, setPlaceExact] = useState(false);
  const [visibility, setVisibility] = useState("private");
  const [work, setWork] = useState({});
  // Pictures picked here and, on an edit, everything the entry already holds, in order.
  const [attached, setAttached] = useState([]);
  const [storage, setStorage] = useState(null);
  const [dropped, setDropped] = useState(null);
  const [saving, setSaving] = useState(false);
  // The entry being edited, or null for a new one. The composer is the same
  // form either way; `editing` only changes what Save sends and what it says.
  const [editing, setEditing] = useState(null);
  const composerRef = useRef(null);
  const entriesRef = useRef(null);

  // Share, On This Day, export.
  const [quote, setQuote] = useState(null);         // {entry, ...server quote}
  const [look, setLook] = useState(null);
  const [lookGate, setLookGate] = useState(null);
  const [exportGate, setExportGate] = useState(null);

  const cl = useCharLimit();
  const limits = asDict(cost?.limits);
  const flash = (m) => { setToast(m); setTimeout(() => setToast(""), 3600); };

  const load = () => {
    setBusy(true);
    const p = listParams({ view, q, tag, mood, shelf, starred: starredOnly, day: dayFilter, place, person, has });
    api(`/api/economy/journalz/?${p}`)
      .then((d) => { setData(d); setErr(""); })
      .catch((e) => setErr(e.message || "Couldn't load your journal."))
      .finally(() => setBusy(false));
  };
  // The next page of older entries goes BELOW what is on screen; everything else about the answer (counts,
  // streak, shelves) is taken from the newest reply. The same filters are sent, so it is the same list, further down.
  const loadOlder = () => {
    if (olderBusy || !data || data.next_offset == null) return;
    setOlderBusy(true);
    const p = listParams({ view, q, tag, mood, shelf, starred: starredOnly, day: dayFilter, place, person, has, offset: data.next_offset });
    api(`/api/economy/journalz/?${p}`)
      .then((d) => { setData((cur) => ({ ...d, entries: mergePage(cur?.entries, d.entries), count: (cur?.entries?.length || 0) + (d.entries?.length || 0) })); setErr(""); })
      .catch((e) => setErr(e.message || "Couldn't load older entries."))
      .finally(() => setOlderBusy(false));
  };
  useEffect(() => { load(); }, [view, tag, mood, shelf, starredOnly, dayFilter, place, person, has]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { api(`/api/economy/journalz/cost/?day=${day}`).then(setCost).catch(() => {}); }, [day]);
  // A new entry opens on the journal being looked at; an entry being edited keeps the one it is in.
  useEffect(() => { if (!editing) setEntryShelf(composerShelf(shelf)); }, [shelf]); // eslint-disable-line react-hooks/exhaustive-deps

  // A post handed over from PostZ arrives here as the start of today's entry.
  // Cross-pollination runs both ways or it isn't a loop.
  useEffect(() => onHandoff("journalz", (p) => {
    setTitle(String(p.title || "").slice(0, 160));
    setBody([p.description, p.lyrics].filter(Boolean).join("\n\n"));
    if (p.author) setPeople((cur) => (cur.includes(p.author) ? cur : [...cur, p.author]));
    if (p.place) setPlaceName(p.place);
    // A file handed over by the Doors bar arrives already hosted: its address goes into
    // the slot, so nothing is uploaded twice.
    const files = {};
    for (const slot of ["audio", "video"]) if (p[`${slot}_url`]) files[`${slot}_url`] = String(p[`${slot}_url`]);
    if (p.image_url) setAttached((cur) => [...cur, { key: newKey(), type: "image", url: String(p.image_url), title: String(p.title || "").slice(0, 160) }]);
    if (Object.keys(files).length) setWork((w) => ({ ...w, ...files }));
    flash(`"${p.title}" is in today's entry — it stays private until you share it.`);
  }), []);

  function clearComposer() {
    setTitle(""); setBody(""); setWork({}); setAttached([]); setEntryMood(""); setWeather("");
    setTags([]); setPeople([]); setPlaceName(""); setCoords(null); setPlaceExact(false);
    setVisibility("private");
    setEntryShelf(composerShelf(shelf));
  }

  // Load an existing entry into the composer. Every field comes from what
  // entry_dict served for the author; nothing is derived here.
  function startEdit(e) {
    const d = journalDraftFromEntry(e);
    setEditing(e);
    setDay(d.day); setTitle(d.title); setBody(d.body); setEntryMood(d.mood);
    setWeather(d.weather); setTags(d.tags); setPeople(d.people); setPlaceName(d.placeName);
    setCoords(d.coords); setPlaceExact(d.placeExact); setVisibility(d.visibility);
    setEntryShelf(e.journal?.id ? String(e.journal.id) : "");
    setWork({}); setDropped(null);
    setAttached(asList(e.items).map((it) => ({ ...it, key: newKey() })));
    composerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function cancelEdit() {
    setEditing(null);
    clearComposer();
    setDay(today());
  }

  async function save() {
    if (saving) return;
    if (!title.trim() && !body.trim() && !mediaItems(work).length && !attached.length) {
      return flash("An entry needs something in it — a title, some words, or an attachment.");
    }
    setSaving(true);
    try {
      if (hasBlobs(work) || attached.some((a) => a.blob)) flash("Uploading…");
      // One at a time, and each keeps its address as it lands, so a save that fails halfway never sends a picture twice.
      let ready = attached;
      for (const a of attached) {
        if (!a.blob) continue;
        const up = await uploadBlob(a.blob, "image");
        ready = ready.map((x) => (x.key === a.key ? { key: x.key, type: x.type, title: x.title, url: up.url } : x));
        setAttached(ready);
        setStorage(up.storage);
      }
      const { work: hosted, storage: st } = await uploadWork(work);
      if (st) { setStorage(st); setWork(hosted); }
      const fresh = mediaItems(hosted, title.trim() || day);
      const d = await api("/api/economy/journalz/", {
        method: "POST",
        // `entry_id` routes to the server's edit (JournalZ._edit), which
        // replaces the fields sent — so `items` is the whole list: what the entry
        // held and the member kept, in their order, then anything new.
        body: {
          ...(editing ? { entry_id: editing.id } : {}),
          day, title: title.trim(), body, mood: entryMood, weather, tags, people,
          place_name: placeName, place_exact: placeExact,
          place_lat: coords?.lat ?? null, place_lng: coords?.lng ?? null,
          visibility,
          // Always sent, so an edit can move an entry back to the main journal ("").
          journal: journalValue(entryShelf),
          items: [...sendItems(ready), ...fresh],
        },
      });
      setDropped(asDict(d.dropped));
      if (editing) {
        setEditing(null);
        flash(asList(d.notified).length
          ? `Saved. ${asList(d.notified).map((n) => `@${n}`).join(", ")} told they're in it.`
          : "Saved. Nobody new was told.");
      } else {
        flash(asList(d.notified).length
          ? `Kept. ${asList(d.notified).map((n) => `@${n}`).join(", ")} told they're in it.`
          : "Kept. Nobody was told — that's what private means.");
      }
      clearComposer();
      load();
      api(`/api/economy/journalz/cost/?day=${day}`).then(setCost).catch(() => {});
    } catch (e) {
      // The real error, never a cheerful "saved". This has shipped twice.
      flash(e.message || "Couldn't save that entry.");
    } finally { setSaving(false); }
  }

  function locate() {
    if (!navigator.geolocation) return flash("This browser won't share a location.");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: +pos.coords.latitude.toFixed(5), lng: +pos.coords.longitude.toFixed(5) });
        flash("Pin saved to this entry. It stays in your diary unless you tick exact.");
      },
      () => flash("Couldn't get a location — type the place instead."),
    );
  }

  async function remove(e) {
    if (!window.confirm(deleteConfirm(e.day, 30, !!e.shared_post_id))) return;
    try {
      const r = await api(`/api/economy/journalz/${e.id}/`, { method: "DELETE" });
      if (editing?.id === e.id) cancelEdit();
      flash(r.note || "Moved to the Trash.");
      load();
    } catch (x) { flash(x.message); }
  }

  async function askToShare(e) {
    try {
      const qz = await api(`/api/economy/journalz/${e.id}/share/`);
      setQuote({ ...qz, entry: e });
    } catch (x) { flash(x.message); }
  }

  async function doShare(vis) {
    if (!quote) return;
    try {
      const r = await api(`/api/economy/journalz/${quote.entry.id}/share/`,
                          { method: "POST", body: { visibility: vis } });
      setQuote(null);
      flash(asList(r.notified).length
        ? `Published. ${asList(r.notified).map((n) => `@${n}`).join(", ")} told.`
        : "Published to PostZ.");
      load();
    } catch (x) { flash(x.message); }
  }

  async function openIn(e, d) {
    if (!d.available || opening) return;
    setOpening(d.app);
    try {
      if (d.action === "share") return await askToShare(e);
      if (d.action === "open") { goToSpot(d.app, d.target); return; }
      await handOff(d.app, d.target, {
        kind: "journal", action: d.action, coach_kind: d.coach_kind || "",
        ...(d.carry || {}),
      });
      flash(`Waiting for you in ${d.app.toUpperCase()}.`);
    } catch (x) { flash(x.message); } finally { setOpening(""); }
  }

  async function lookback() {
    setLook(null); setLookGate(null);
    try { setLook(await api("/api/economy/journalz/lookback/")); }
    catch (e) { setLookGate(e.data || { detail: e.message }); }
  }

  async function toggleStar(e) {
    try {
      await api("/api/economy/journalz/", { method: "POST", body: starBody(e) });
      load();
    } catch (er) { flash(er.message || "Couldn't change the star."); }
  }

  async function exportJournal() {
    setExportGate(null);
    try {
      const d = await api("/api/economy/journalz/export/?file=md");
      const url = URL.createObjectURL(new Blob([d.markdown], { type: "text/markdown" }));
      const a = document.createElement("a");
      a.href = url; a.download = d.filename || "journalz.md";
      a.click();
      URL.revokeObjectURL(url);
      flash(`${d.count} entries saved to your device.`);
    } catch (e) { setExportGate(e.data || { detail: e.message }); }
  }

  const entries = asList(data?.entries);
  const moods = asList(cost?.moods || data?.moods);

  if (!data && !err) {
    return <p className="flex items-center gap-2 text-white/50">
      <Loader2 className="animate-spin" size={16} /> Loading JournalZ…</p>;
  }

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-3">
        <IconImg icon="journalz.png" alt="JournalZ" className="h-11 w-11 rounded-xl" />
        <div className="flex-1">
          <h2 className="font-display text-xl font-extrabold">JournalZ</h2>
          <p className="text-xs text-white/60">
            Your diary. Private until you say otherwise — tagging somebody here tells them nothing.
          </p>
        </div>
        <button className="rounded-lg p-2 text-white/50 hover:bg-white/[0.06] hover:text-white"
                onClick={load} title="Refresh">
          <RefreshCw size={16} className={busy ? "animate-spin" : ""} />
        </button>
      </header>

      {err && <p role="alert" className="rounded-lg border border-mcz-ember/30 bg-mcz-ember/10 px-3 py-2 text-[12px] text-mcz-ember">{err}</p>}
      {toast && <p className="rounded-lg border border-mcz-cyan/30 bg-mcz-cyan/10 px-3 py-2 text-[12px] text-mcz-cyan">{toast}</p>}

      {/* Days kept, entries kept, tags used. Counts of things that happened —
          nothing on this screen scores the writing, and the note says so. */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <span className="pill !text-mcz-gold">🔥 {data?.streak || 0}-day streak</span>
        <span className="pill">{data?.days_kept || 0} days kept</span>
        <span className="pill">{data?.entries_kept || 0} entries</span>
        <span className="text-white/30">{data?.streak_note}</span>
      </div>

      {/* ---- the composer -------------------------------------------------- */}
      <div ref={composerRef} className="re-card space-y-3" data-tour="journalz-composer">
        {/* Said before Save, because Save is what changes a kept entry. Editing
            has no time window on the server, costs nothing, and is never
            refused for age; what it can touch elsewhere is said here. */}
        {editing && (
          <div className="space-y-1 rounded-xl border border-mcz-cyan/30 bg-mcz-cyan/[0.06] p-2.5 text-[11px] leading-relaxed text-white/70">
            <p className="font-semibold text-mcz-cyan">Editing the entry for {editing.day}</p>
            <p>Saving changes it in place, for free. Anyone newly tagged on a shared entry is told once; nobody already tagged is told again.</p>
            {asList(editing.items).length > 0 && (
              <p>What is attached is listed below. It stays unless you take it off.</p>
            )}
            {editing.shared_post_id && (
              <p className="text-mcz-ember/90">
                This entry was published to PostZ. Saving here does NOT change that post — its copy stays as it was. Edit the post in PostZ to change it there.
              </p>
            )}
            <button type="button" onClick={cancelEdit} className="underline hover:text-white">Cancel edit</button>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="re-label">{editing ? "Edit the day" : "Keep the day"}</div>
          {/* Free to write, and what it EARNS said before a word is typed —
              a free action that pays has to state the gain, same as a paid one
              states the price. */}
          <p className="text-[11px]">
            <span className="text-emerald-300">Free</span>
            {cost?.gain?.amount > 0 && (
              <>
                {" · "}
                <button className="text-emerald-300 underline hover:brightness-125"
                        onClick={() => goToSpot(cost.gain.app, cost.gain.target)}>
                  +{cost.gain.amount} {ENERGY} on your first entry today
                </button>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-[11px] text-white/60">
            <Calendar size={13} />
            <input type="date" max={today()} value={day} onChange={(e) => setDay(e.target.value)}
                   className="rounded-lg border border-white/[0.08] bg-black/40 px-2 py-1.5 text-[12px] text-white outline-none focus:border-mcz-ember/60" />
          </label>
          {cost && (
            <span className="text-[10px] text-white/30">
              {cost.used_today}/{limits.per_day} entries kept for this day
            </span>
          )}
          {asList(data?.shelves?.journals).length > 0 && (
            <label className="flex items-center gap-1.5 text-[11px] text-white/60">
              Journal
              {/* A filing choice, not a privacy one: it never changes who can read the entry. */}
              <select aria-label="Which journal this entry is in" data-nomemo="true"
                      className="rounded-lg border border-white/[0.08] bg-black/40 px-2 py-1.5 text-[12px] text-white outline-none focus:border-mcz-ember/60"
                      value={entryShelf} onChange={(e) => setEntryShelf(e.target.value)}>
                <option value="">Main journal</option>
                {asList(data.shelves.journals).map((j) => <option key={j.id} value={String(j.id)}>{j.name}</option>)}
              </select>
            </label>
          )}
        </div>

        {!editing && (
          <JournalStart title={title} body={body} tags={tags} tagCap={limits.tags} clamp={cl.clamp}
                        setTitle={setTitle} setBody={setBody} setTags={setTags} flash={flash} />
        )}
        <input className="w-full rounded-xl border border-white/[0.08] bg-black/40 p-3 text-sm text-white placeholder-white/30 outline-none focus:border-mcz-ember/60"
               placeholder="What the day was — a line, or nothing at all"
               maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea rows={5}
                  className="w-full resize-none rounded-xl border border-white/[0.08] bg-black/40 p-3 text-sm text-white placeholder-white/30 outline-none focus:border-mcz-ember/60"
                  placeholder="Write it down…"
                  maxLength={cl.unlimited ? undefined : cl.limit}
                  value={body} onChange={(e) => setBody(cl.clamp(e.target.value))} />
        <CharLimit cl={cl} value={body} />

        {/* Mood and weather are FACTS about the day the member recorded, not
            scores. Nothing here rates an entry and nothing should. */}
        <div className="flex flex-wrap items-center gap-1.5">
          {moods.map((m) => (
            <button key={m.key} onClick={() => setEntryMood(entryMood === m.key ? "" : m.key)}
                    className={`pill text-[11px] ${entryMood === m.key ? "!border-mcz-cyan/70 !text-white" : ""}`}>
              {m.label}
            </button>
          ))}
          <input className="neon-input !w-36 !py-1 text-[11px]" placeholder="Weather"
                 maxLength={40} value={weather} onChange={(e) => setWeather(e.target.value)} />
        </div>

        <Chips value={tags} onChange={setTags} placeholder="tag + Enter" prefix="#"
               max={limits.tags} icon={Tag} />

        <div data-tour="journalz-people" className="space-y-1">
          <Chips value={people} onChange={setPeople} placeholder="@member + Enter" prefix="@"
                 max={limits.people} icon={Users} />
          {/* The whole reason tagging is safe to offer on a diary, said where
              somebody is actually doing it. */}
          <p className="text-[10px] leading-relaxed text-white/50">
            {visibility === "private"
              ? "Nobody is told. On a private entry a tag is a note to yourself — they can't see it and they get no notification."
              : "These members will be told, once, when you save this."}
          </p>
        </div>

        <div data-tour="journalz-place" className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <MapPin size={13} className="text-white/50" />
            <input className="neon-input !w-56 !py-1 text-[11px]" placeholder="Where were you?"
                   maxLength={120} value={placeName} onChange={(e) => setPlaceName(e.target.value)} />
            <button className="pill text-[11px]" onClick={locate}>Use my location</button>
            {coords && (
              <label className="flex items-center gap-1.5 text-[11px] text-white/50">
                <input type="checkbox" checked={placeExact}
                       onChange={(e) => setPlaceExact(e.target.checked)} />
                Share the exact pin if I publish this
              </label>
            )}
          </div>
          {coords && (
            <p className="text-[10px] leading-relaxed text-white/50">
              {coords.lat}, {coords.lng} —{" "}
              {placeExact
                ? "the coordinates will travel with a shared entry."
                : "only the place name travels. The pin stays in your diary."}
            </p>
          )}
        </div>

        <EntryAttachments key={editing?.id || "new"} value={attached} onChange={setAttached} cap={limits.attachments}
                          original={editing ? asList(editing.items).length : 0} others={mediaItems(work).length} />
        <MediaFields value={work} onChange={setWork} pictures={false} label="Add a voice note, a take or a video" />
        {storage && <p className="text-[10px] text-white/50">{storageNote(storage)}</p>}

        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Who can read this entry" className="rounded-lg border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-mcz-ember/60"
                  value={visibility} onChange={(e) => setVisibility(e.target.value)}>
            <option value="private">🔒 Just me</option>
            <option value="restricted">👥 Members only</option>
            <option value="public">🌍 Public</option>
          </select>
          <span className="basis-full text-[10px] leading-relaxed text-white/50 sm:basis-auto">
            {visibility === "private"
              ? "Just me: only you can read this entry."
              : visibility === "restricted"
                ? "Members only: the members you tagged are told and can open it. It is not posted to the feed unless you Share it."
                : "Public: the members you tagged are told and can open it. It is not posted to the feed unless you Share it."}
          </span>
          <button className="re-btn !w-auto px-6" onClick={save} disabled={saving}>
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
            {saving ? " Saving…" : editing ? " Save changes" : " Keep it"}
            <span className="ml-1 text-emerald-300">Free</span>
          </button>
        </div>

        {/* Never a silent loss. What didn't make it, and why. */}
        {dropped && (asList(dropped.tags).length || asList(dropped.people).length || dropped.attachments > 0) ? (
          <p className="text-[11px] leading-relaxed text-mcz-ember/80">
            {asList(dropped.tags).length > 0 && <>Tags not kept: {dropped.tags.join(", ")} — over your tier's {limits.tags}. </>}
            {asList(dropped.people).map((p) => <span key={p.name}>@{p.name} wasn't tagged — {p.why}. </span>)}
            {dropped.attachments > 0 && <>{dropped.attachments} attachment(s) over your tier's {limits.attachments}.</>}
          </p>
        ) : null}
      </div>

      {/* ---- the two Premium doors, as offers rather than walls ----------- */}
      <div className="flex flex-wrap gap-2">
        <button className="pill text-[11px]" onClick={lookback} data-tour="journalz-lookback">
          <Clock size={11} className="mr-1 inline" /> On This Day
        </button>
        <button className="pill text-[11px]" onClick={exportJournal} data-tour="journalz-export">
          <Download size={11} className="mr-1 inline" /> Export the journal
        </button>
      </div>
      {lookGate && <Gate gate={lookGate} />}
      {exportGate && <Gate gate={exportGate} />}
      {look && (
        <div className="neon-frame space-y-2 p-3">
          <p className="text-[11px] uppercase tracking-widest text-white/60">
            On this day · {look.count} {look.count === 1 ? "year" : "years"}
          </p>
          {look.count === 0 && <p className="text-[12px] text-white/60">
            Nothing on this date in another year yet — this one grows as you keep it.</p>}
          {asList(look.years).map((e) => (
            <div key={e.id} className="rounded-lg border border-white/[0.06] p-2">
              <p className="text-[11px] text-mcz-gold"><DateLink day={e.day} />
                <button type="button" className="ml-2 text-mcz-cyan hover:underline"
                        onClick={() => { setView("mine"); setDayFilter(e.day); entriesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>open entries →</button></p>
              <p className="text-[12px] text-white/70">{e.title || e.body?.slice(0, 120)}</p>
            </div>
          ))}
        </div>
      )}

      {view === "mine" && (
        <JournalShelves shelves={data?.shelves} shelf={shelf} starred={starredOnly}
                        onShelf={setShelf} onStarred={setStarredOnly} onChanged={load} flash={flash} />
      )}

      {view === "mine" && (
        <>
        <JournalReminder />
        <JournalInsight shelf={shelf} flash={flash}
                        onPickTag={(t) => { setTag(t); setDayFilter(""); entriesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                        onPickPlace={(n) => { setPlace(n); setPerson(""); entriesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                        onPickPerson={(n) => { setPerson(n); setPlace(""); entriesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                        onOpenDay={(d) => { setTag(""); setMood(""); setQ(""); setPlace(""); setPerson(""); setHas(""); setStarredOnly(false); setDayFilter(d); entriesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                        onWriteDay={(d) => { setDay(d); composerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }); }}
                        onChanged={load} />
        {data?.trash_n > 0 && <JournalTrash count={data.trash_n} onChanged={load} flash={flash} />}
        </>
      )}

      {/* ---- filters ------------------------------------------------------ */}
      <div className="flex flex-wrap items-center gap-2">
        {[["mine", "My diary"], ["tagged", "I'm tagged in"]].map(([k, label]) => (
          <button key={k} onClick={() => setView(k)}
                  className={`pill text-[11px] ${view === k ? "!border-mcz-cyan/70 !text-white" : ""}`}>
            {label}
          </button>
        ))}
        <span className="flex items-center gap-1">
          <Search size={12} className="text-white/50" />
          <input className="neon-input !w-44 !py-1 text-[11px]" placeholder="Search your words"
                 value={q} onChange={(e) => setQ(e.target.value)}
                 onKeyDown={(e) => e.key === "Enter" && load()} />
        </span>
        <select aria-label="Mood" className="rounded-lg border border-white/[0.08] bg-black/40 px-2 py-1 text-[11px] text-white"
                value={mood} onChange={(e) => setMood(e.target.value)}>
          <option value="">Any mood</option>
          {moods.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
        </select>
        {hasOptions(data?.has_kinds).length > 0 && view === "mine" && (
          <select aria-label="Attachment" data-nomemo="true"
                  className="rounded-lg border border-white/[0.08] bg-black/40 px-2 py-1 text-[11px] text-white"
                  value={has} onChange={(e) => setHas(e.target.value)}>
            <option value="">Any attachment</option>
            {hasOptions(data?.has_kinds).map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
          </select>
        )}
        {tag && <button className="pill !text-mcz-ember text-[11px]" onClick={() => setTag("")}>#{tag} ✕</button>}
        {dayFilter && <button className="pill !text-mcz-ember text-[11px]" onClick={() => setDayFilter("")}>Only {dayFilter} ✕</button>}
        {place && <button className="pill !text-mcz-ember text-[11px]" onClick={() => setPlace("")}>📍 {place} ✕</button>}
        {person && <button className="pill !text-mcz-ember text-[11px]" onClick={() => setPerson("")}>@{person} ✕</button>}
      </div>

      {asList(data?.tags).length > 0 && view === "mine" && (
        <div className="flex flex-wrap gap-1.5">
          {asList(data.tags).slice(0, 14).map((t) => (
            <button key={t.tag} onClick={() => setTag(t.tag)} className="pill !py-0.5 text-[10px]">
              #{t.tag} · {t.count}
            </button>
          ))}
        </div>
      )}

      {/* ---- the entries -------------------------------------------------- */}
      <div ref={entriesRef} className="space-y-3" data-tour="journalz-entries">
        {entries.length === 0 && (
          <p className="text-sm text-white/60">
            {emptyLine({ view, filtered: narrowed({ q, tag, mood, shelf, starred: starredOnly, day: dayFilter, place, person, has }) })}
          </p>
        )}
        {entries.map((e) => (
          <article key={e.id} className="neon-frame space-y-2 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] font-bold text-mcz-gold"><DateLink day={e.day} /></span>
              {!e.mine && (
                <button className="pill !py-0 text-[10px]" onClick={() => openMember(e.author)}>@{e.author}</button>
              )}
              <span className={`pill !py-0 text-[10px] ${e.private ? "!text-white/60" : "!text-mcz-cyan"}`}>
                {e.private ? "🔒 Just me" : e.visibility === "public" ? "🌍 Public" : "👥 Members only"}
              </span>
              {e.journal && <span className={`pill !py-0 text-[10px] ${toneFor(e.journal.color)}`}>📔 {e.journal.name}</span>}
              {e.mood_label && <span className="text-[11px] text-white/50">{e.mood_label}</span>}
              {e.weather && <span className="text-[11px] text-white/55">{e.weather}</span>}
              {e.mine && (
                <button className={`ml-auto ${e.starred ? "text-mcz-gold" : "text-white/35 hover:text-mcz-gold"}`}
                        title={e.starred ? "Starred — press to unstar" : "Star it to find it again · free"}
                        aria-pressed={!!e.starred} aria-label={e.starred ? "Unstar this entry" : "Star this entry"}
                        onClick={() => toggleStar(e)}>
                  <Star size={14} fill={e.starred ? "currentColor" : "none"} />
                </button>
              )}
              {e.mine && (
                <button className="flex items-center gap-1 text-[11px] text-white/55 hover:text-mcz-cyan"
                        title="Edit this entry — free, and not on a timer" onClick={() => startEdit(e)}>
                  <Pencil size={12} /> Edit
                </button>
              )}
              {e.mine && (
                <button className="text-white/30 hover:text-mcz-ember" title="Move to the Trash"
                        onClick={() => remove(e)}><Trash2 size={13} /></button>
              )}
            </div>
            {e.title && <h3 className="text-sm font-bold text-white">{e.title}</h3>}
            {e.body && <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-white/75"><MentionText text={e.body} /></p>}

            <div className="flex flex-wrap items-center gap-1.5">
              {asList(e.tags).map((t) => (
                <button key={t} onClick={() => setTag(t)} className="pill !py-0 text-[10px]">#{t}</button>
              ))}
              {asList(e.people).map((p) => (
                <button key={p} className="pill !py-0 text-[10px] !text-mcz-cyan" onClick={() => openMember(p)}>@{p}</button>
              ))}
              {e.place?.name && (
                <span className="pill !py-0 text-[10px]"><MapPin size={9} className="inline" /> {e.place.name}</span>
              )}
            </div>
            {e.place?.note && <p className="text-[10px] text-white/30">{e.place.note}</p>}
            {e.mine && asList(e.people).length > 0 && (
              <p className="text-[10px] text-white/30">
                {e.mentions_sent > 0
                  ? `${e.mentions_sent} of ${e.people.length} told they're in this.`
                  : "Nobody has been told they're in this."}
              </p>
            )}

            <MediaGallery items={e.items} />

            {e.mine && (
              <div className="flex flex-wrap items-center gap-2">
                <button data-tour="journalz-share" className="re-btn !w-auto px-4 text-[12px]"
                        onClick={() => askToShare(e)} disabled={!!e.shared_post_id}>
                  <Send size={13} /> {e.shared_post_id ? " Published" : " Publish as a post"}
                </button>
                {e.shared_post_id && (
                  <button className="text-[11px] text-mcz-cyan underline"
                          onClick={() => goToSpot("postz", "feed")}>See it in PostZ</button>
                )}
              </div>
            )}
            <OpenIn entry={e} busy={!!opening} onGo={(d) => openIn(e, d)} />
          </article>
        ))}
        {/* The list used to stop at the newest page with no sign of the rest. Said, and one press away. */}
        {data?.more && (
          <div className="space-y-1.5 text-center" data-tour="journalz-older">
            <p className="text-[11px] text-white/60">
              {showingLine({ shown: entries.length, more: true, kept: data.entries_kept,
                             filtered: narrowed({ q, tag, mood, shelf, starred: starredOnly, day: dayFilter, place, person, has }) })}
              {data.older_note ? ` ${data.older_note}` : ""}
            </p>
            <button className="pill" onClick={loadOlder} disabled={olderBusy}>{olderLabel({ busy: olderBusy })}</button>
          </div>
        )}
      </div>

      {/* ---- the share quote: the price and the people, before either ----- */}
      {quote && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center"
             onClick={() => setQuote(null)}>
          <div className="neon-frame w-full max-w-md space-y-3 p-4" onClick={(ev) => ev.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold">Publish this entry</h3>
              <button onClick={() => setQuote(null)} className="text-white/55 hover:text-white"><XIcon size={16} /></button>
            </div>
            {quote.warn && <p className="text-[12px] text-mcz-ember">{quote.warn}</p>}
            <p className="text-[12px] text-white/60">
              Costs <Price cost={quote.cost} /> · gets you {quote.gain?.what}.
            </p>
            {asList(quote.will_notify).length > 0 ? (
              <p className="text-[12px] text-white/60">
                These members will be told, once:{" "}
                <span className="text-mcz-cyan">{quote.will_notify.map((n) => `@${n}`).join(", ")}</span>
              </p>
            ) : (
              <p className="text-[12px] text-white/60">Nobody new will be notified.</p>
            )}
            {albumLine(quote) && <p className="text-[12px] text-white/60">🖼️ {albumLine(quote)}</p>}
            {quote.place_shared && (
              <p className="text-[12px] text-white/50">
                📍 {quote.place_shared} travels with it
                {quote.coordinates_shared
                  ? <span className="text-mcz-ember"> — including the exact coordinates.</span>
                  : " — the name only, not the pin."}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button className="re-btn !w-auto px-4 text-[12px]" onClick={() => doShare("public")}>
                🌍 Publish public
              </button>
              <button className="pill text-[12px]" onClick={() => doShare("restricted")}>
                👥 Members only
              </button>
              <button className="pill text-[12px]" onClick={() => setQuote(null)}>Keep it private</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
