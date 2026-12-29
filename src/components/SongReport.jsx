// SongZ, part by part: the line-up on a stage. Every voice and instrument the coach could hear stands there as its own coach's
// icon with its own number; tapping one puts the spotlight on it and opens what that coach said. The numbers, the words and
// what is locked are the server's (apps/economy/songparts.py). The one thing worked out here is a What if slider, with the
// server's formula (songReport.js).
import { useEffect, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { saveBlob } from "../download.js";
import { IconImg, iconSources } from "../IconImg.jsx";
import { goToSpot } from "../goto.js";
import { shellHas } from "../standalone.js";
import { ratingText, ratingTone, starPercent } from "../rating.js";
import { radarShape, radarSummary } from "../radar.js";
import { addArtist, firstPart, whatIfPart } from "../songReport.js";
import { fileName, reportPng } from "../songReportImage.js";
import { Radar } from "./Radar.jsx";
import { RatingRing } from "./Rating.jsx";
import { ScoreDetails, TierBadge } from "./ScoreCard.jsx";
import ReportOffer from "./ReportOffer.jsx";

// A coach's icon inside a ring that fills to its number.
function Performer({ part, on, onPick }) {
  const c = 2 * Math.PI * 46;
  return (
    <button type="button" aria-pressed={on} onClick={onPick} data-song-part={part.app_key}
            aria-label={`${part.who}, ${part.label}, ${ratingText(part.exact)} out of 10`}
            className="group relative flex w-[5.25rem] flex-col items-center gap-1 rounded-xl pb-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-mcz-cyan">
      {/* the spotlight, from above, on whoever is picked */}
      <span aria-hidden="true"
            className={`pointer-events-none absolute -top-10 h-36 w-24 bg-gradient-to-b from-amber-200/40 to-transparent transition-opacity duration-300 motion-reduce:transition-none ${on ? "opacity-100" : "opacity-0"}`}
            style={{ clipPath: "polygon(42% 0, 58% 0, 100% 100%, 0 100%)" }} />
      <span className={`relative h-[4.5rem] w-[4.5rem] transition-transform duration-300 motion-reduce:transition-none ${on ? "-translate-y-1 scale-110" : "group-hover:-translate-y-0.5"} ${ratingTone(part.exact)}`}>
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="6" />
          <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round"
                  strokeDasharray={`${(c * (starPercent(part.exact) ?? 0)) / 100} ${c}`} />
        </svg>
        <IconImg icon={part.icon} alt="" className="absolute inset-[7px] h-[calc(100%-14px)] w-[calc(100%-14px)] rounded-full object-cover"
                 fallback={<span className="absolute inset-0 flex items-center justify-center text-2xl">{part.emoji}</span>} />
      </span>
      <span className={`relative font-display text-lg font-extrabold leading-none tabular-nums ${ratingTone(part.exact)}`}>{ratingText(part.exact)}</span>
      <span className="relative line-clamp-2 w-full break-words text-center text-[11px] font-semibold leading-tight text-white/85">{part.who}</span>
    </button>
  );
}

// Every dimension with its reason and tip, and a slider that asks "what if this were higher?"
function FullScores({ part }) {
  const [moved, setMoved] = useState({});
  const w = whatIfPart(part, moved);
  const parts = w.dims.map((d) => ({ key: d.key, label: d.label, value: d.value }));
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-white/10 bg-black/25 p-3">
        <Radar shape={radarShape(parts)} summary={radarSummary(parts)} />
        <p className="text-center text-[13px] text-white/75" aria-live="polite">
          {w.changed.length ? (
            <>What if? <span className="tabular-nums text-white/50">{ratingText(part.exact)} → </span>
              <b className={`font-display text-xl tabular-nums ${ratingTone(w.exact)}`}>{ratingText(w.exact)}</b>
              <button type="button" className="re-link ml-2 text-[12px]" onClick={() => setMoved({})}>Reset</button></>
          ) : "Move a slider to see what a higher score there would do to this part."}
        </p>
        {part.card?.what_if?.rows?.length > 0 && (
          <div className="mt-2 flex flex-wrap justify-center gap-1.5">
            {part.card.what_if.rows.map((r) => (
              <button key={r.key} type="button" onClick={() => setMoved({ [r.key]: r.to })}
                      className="rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 py-1 text-[11px] font-semibold text-amber-100">
                {r.label} to {r.to}
              </button>
            ))}
          </div>
        )}
      </div>
      <ul className="space-y-2">
        {w.dims.map((d) => (
          <li key={d.key} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[13px] font-bold text-white">{d.label}</span>
              <span className={`font-display text-xl font-extrabold tabular-nums ${ratingTone(d.now)}`}>{ratingText(d.now)}<span className="text-[11px] text-white/40">/10</span></span>
            </div>
            {d.means && <p className="text-[11px] leading-relaxed text-white/50">{d.means}</p>}
            {d.why && <p className="mt-1 text-[12px] leading-relaxed text-white/80">{d.why}</p>}
            {d.tip && <p className="mt-1 text-[12px] leading-relaxed text-mcz-cyan/90">→ {d.tip}</p>}
            {d.now < 10 && (
              <label className="mt-2 flex items-center gap-2 text-[11px] text-white/55">
                <span className="shrink-0">What if</span>
                <input type="range" min={d.now} max={10} step={1} value={d.value} className="w-full accent-amber-300"
                       aria-label={`What if ${d.label} were higher`}
                       onChange={(e) => setMoved((m) => ({ ...m, [d.key]: Number(e.target.value) }))} />
                <span className="w-5 shrink-0 text-right font-bold tabular-nums text-amber-200">{d.value}</span>
              </label>
            )}
          </li>
        ))}
      </ul>
      {/* Strengths, the exercise and the fix: the coach's own card. The radar and What if above already drew the rest of it. */}
      <ScoreDetails card={{ ...part.card, parts: [], what_if: null }} appKey={part.app_key} />
    </div>
  );
}

function Locked({ part, note, trial }) {
  const plans = !trial && shellHas("membershipz");
  return (
    <div className="space-y-2 rounded-xl border border-mcz-gold/30 bg-mcz-gold/[0.06] p-3" data-report-locked>
      <ul className="flex flex-wrap gap-1.5" aria-label="Scores in the detailed report">
        {(part.locked || []).map((l) => (
          <li key={l} className="rounded-full border border-white/15 bg-black/30 px-2.5 py-0.5 text-[12px] text-white/70">🔒 {l}</li>
        ))}
      </ul>
      {(plans || trial) && <p className="text-[12px] leading-relaxed text-white/75">{note}</p>}
      {plans && (
        <button type="button" className="neon-btn-primary !w-auto px-4 py-2 text-[13px]" onClick={() => goToSpot("membershipz", "membershipz-plans")}>
          See Premium
        </button>
      )}
      {trial && <Link to="/register" className="neon-btn-primary inline-flex !w-auto px-4 py-2 text-[13px]">Make a free account</Link>}
    </div>
  );
}

// The picture to keep: the preview on Free, everything once the report is open.
function SaveReport({ report, song }) {
  const [msg, setMsg] = useState("");
  const save = async () => {
    setMsg("Drawing it…");
    try { saveBlob(await reportPng(report, iconSources, song), fileName(report)); setMsg("Saved to your downloads."); }
    catch (err) { setMsg(err.message || "That didn't save. Try again."); }
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="neon-btn !w-auto gap-2 px-4 py-2 text-[13px]" onClick={save} disabled={msg === "Drawing it…"} data-report-save>
        <Download size={15} /> {report.open ? "Download the full report" : "Download the preview"} · free
      </button>
      <span className="text-[12px] text-white/60" role="status">{msg}</span>
    </div>
  );
}

const ANSWER = { pending: "asked, waiting", accepted: "confirmed, on their ProfileZ", declined: "said no" };

// Who performed this part. A member is asked first; their yes puts the part's score on their own ProfileZ.
function Credits({ part, takeId, me }) {
  const [list, setList] = useState(part.credits || []);
  const [mine, setMine] = useState(part.who.toLowerCase() === `@${me}`.toLowerCase());
  const [who, setWho] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (fn) => {
    setBusy(true); setMsg("");
    try { await fn(); } catch (err) { setMsg(err.message || "That didn't save. Try again."); }
    setBusy(false);
  };
  const send = (username) => api("/api/economy/partcredit/", { method: "POST", body: { app: "songz", work: String(takeId), part: part.id, username } });
  const tag = () => run(async () => {
    const { credit, me: isMe } = await send(who.trim());
    if (credit) setList((l) => [...l.filter((c) => c.id !== credit.id), { id: credit.id, username: credit.credited, status: credit.status }]);
    else setMine(isMe);
    setWho("");
  });
  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-3 text-[12px] text-white/70" data-part-credits>
      <p className="font-semibold text-white/90">Who performed this part?</p>
      <ul className="flex flex-wrap gap-1.5">
        {mine && <li className="rounded-full border border-emerald-300/40 px-2.5 py-0.5 text-white/90">You · on your ProfileZ</li>}
        {list.map((c) => (
          <li key={c.id} className="flex items-center gap-1 rounded-full border border-white/15 py-0.5 pl-2.5 pr-1 text-white/90">
            @{c.username} <span className="text-white/55">· {ANSWER[c.status]}</span>
            <button type="button" className="px-1.5 text-white/60 hover:text-white" aria-label={`Remove the credit for ${c.username}`} disabled={busy}
                    onClick={() => run(async () => { await api(`/api/economy/partcredit/${c.id}/`, { method: "DELETE" }); setList((l) => l.filter((x) => x.id !== c.id)); })}>✕</button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <input className="neon-input min-w-0 flex-1 basis-36 text-sm" placeholder="@username" aria-label="Tag a member on this part" value={who} disabled={busy}
               onChange={(e) => setWho(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && who.trim()) { e.preventDefault(); tag(); } }} />
        <button type="button" className="neon-btn !w-auto px-4 text-sm" disabled={busy || !who.trim()} onClick={tag}>Tag them</button>
        <button type="button" className="neon-btn !w-auto px-4 text-sm" disabled={busy} onClick={() => run(async () => setMine((await send(me)).me))}>{mine ? "Not me" : "That's me"}</button>
      </div>
      <p className="text-[11px] text-white/55">Free. They're asked first. If they say yes, this part's score shows on their ProfileZ with your name as whose song it was.</p>
      {msg && <p role="alert" className="text-mcz-ember">{msg}</p>}
    </div>
  );
}

export default function SongReport({ report: first, trial = false, song }) {
  const [report, setReport] = useState(first);
  useEffect(() => setReport(first), [first]);
  const parts = report?.parts || [];
  const [picked, setPicked] = useState(null);
  const part = parts.find((p) => p.id === (picked ?? firstPart(parts))) || parts[0];
  if (!part) return null;
  const door = "inline-flex items-center gap-1 rounded-full border border-mcz-cyan/50 bg-mcz-cyan/10 px-3 py-1.5 text-[12px] font-bold text-mcz-cyan hover:bg-mcz-cyan/20";
  return (
    <section className="space-y-3" aria-label="Your song, part by part" data-song-report>
      <div>
        <h4 className="font-display text-lg font-extrabold text-white">Who's on your song</h4>
        <p className="text-[12px] text-white/60">Tap anybody to put the light on them.</p>
      </div>
      {report.tag_notes?.map((n) => <p key={n} className="text-[12px] text-mcz-ember">{n}</p>)}
      <div className="relative overflow-hidden rounded-2xl border border-fuchsia-400/30 bg-gradient-to-b from-[#150a26] via-[#1d0d33] to-[#0b0614] px-2 pb-5 pt-9">
        {/* the rig of lights, and the edge of the stage */}
        <svg viewBox="0 0 400 24" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-6 w-full" aria-hidden="true">
          <path d="M0 5H400M0 12H400" stroke="#a855f7" strokeOpacity="0.5" />
          {[40, 104, 168, 232, 296, 360].map((x, i) => <circle key={x} cx={x} cy="14" r="5" fill={i % 2 ? "#22d3ee" : "#ec4899"} />)}
        </svg>
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2 bg-gradient-to-r from-mcz-cyan via-fuchsia-500 to-mcz-cyan opacity-70" />
        <div className="relative flex flex-wrap items-start justify-center gap-x-2 gap-y-4" role="group" aria-label="Line-up">
          {parts.map((p) => <Performer key={p.id} part={p} on={p.id === part.id} onPick={() => setPicked(p.id)} />)}
        </div>
      </div>

      {/* keyed by part, so a What if on one performer never carries over to the next */}
      <div key={part.id} className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3" data-song-part-open={part.app_key}>
        <div className="flex items-center gap-3">
          <IconImg icon={part.icon} alt={part.label} className="h-16 w-16 shrink-0 rounded-2xl object-cover shadow-neon"
                   fallback={<span className="text-4xl">{part.emoji}</span>} />
          <div className="min-w-0 flex-1">
            <p className="break-words font-display text-lg font-extrabold leading-tight text-white">{part.who}</p>
            <p className="text-[12px] text-white/60">{[part.who !== part.job && part.job, part.where, `scored by the ${part.coach}`].filter(Boolean).join(" · ")}</p>
            <div className="mt-1"><TierBadge tier={part.tier} mark /></div>
          </div>
          <RatingRing exact={part.exact} size={84} />
        </div>
        {part.strength && !part.card && (
          <p className="text-[13px] leading-relaxed text-white/85"><b className="text-emerald-300">What's working: </b>{part.strength}</p>
        )}
        {part.card ? <FullScores part={part} /> : <Locked part={part} note={report.locked_note} trial={trial} />}
        {!part.open_in.tab ? null : trial
          ? <Link to={`/try/${part.app_key}`} className={door}>Score this part on its own in {part.label} →</Link>
          : shellHas(part.open_in.tab) && (
            <button type="button" className={door} onClick={() => goToSpot(part.open_in.tab, part.open_in.target)}>
              Work on this part in {part.label} →
            </button>
          )}
        {!trial && report.take_id && <Credits part={part} takeId={report.take_id} me={report.me} />}
      </div>
      {!trial && report.offer && <ReportOffer offer={report.offer} onEnd={() => setReport((r) => ({ ...r, offer: null }))} />}
      <SaveReport report={report} song={song} />
      {report.kept && <p className="text-[12px] text-white/60">This report is yours to keep. It stays open even if your plan ends.</p>}
      <p className="text-[11px] leading-relaxed text-white/50">{report.note}</p>
    </section>
  );
}

/** Before a song is sent: who is on it. Optional; without it a part is called by its job. */
export function LineupPicker({ offer, value, onChange, disabled }) {
  const [draft, setDraft] = useState({ name: "", app_key: "rapz", where: "" });
  if (!offer) return null;
  const icon = (k) => offer.apps.find((a) => a.key === k);
  const add = () => {
    const next = addArtist(value, draft, offer);
    if (next !== value) { onChange(next); setDraft((d) => ({ ...d, name: "", where: "" })); }
  };
  return (
    <fieldset className="space-y-2 rounded-xl border border-fuchsia-400/25 bg-fuchsia-400/[0.04] p-3 text-[12px] text-white/70" data-tour="songz-lineup">
      <legend className="px-1 font-semibold text-white/90">Who's on it? <span className="font-normal text-white/55">(optional)</span></legend>
      <p>{offer.note} Add names and the report uses them.</p>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {value.map((a, i) => (
            <li key={i} className="flex items-center gap-1.5 rounded-full border border-white/15 bg-black/30 py-0.5 pl-1 pr-2 text-white/90">
              <IconImg icon={icon(a.app_key)?.icon} alt={icon(a.app_key)?.label} className="h-6 w-6 rounded-full object-cover" />
              {a.name}{a.where[0] && <span className="text-white/55">{a.where[0]}</span>}
              <button type="button" aria-label={`Remove ${a.name}`} disabled={disabled} className="px-1 text-white/60 hover:text-white"
                      onClick={() => onChange(value.filter((_, j) => j !== i))}>✕</button>
            </li>
          ))}
        </ul>
      )}
      {value.length < offer.max_artists && (
        <>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="What they do">
            {offer.apps.map((a) => (
              <button key={a.key} type="button" aria-pressed={draft.app_key === a.key} disabled={disabled} title={a.label}
                      onClick={() => setDraft((d) => ({ ...d, app_key: a.key }))}
                      className={`flex items-center gap-1 rounded-full border py-0.5 pl-0.5 pr-2 text-[11px] capitalize ${draft.app_key === a.key ? "border-mcz-cyan bg-mcz-cyan/15 text-white" : "border-white/15 text-white/65"}`}>
                <IconImg icon={a.icon} alt="" className="h-6 w-6 rounded-full object-cover" />{a.performer}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <input className="neon-input min-w-0 flex-1 basis-36 text-sm" placeholder="Artist name or @username" aria-label="Artist name" maxLength={offer.name_max}
                   value={draft.name} disabled={disabled} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                   onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
            <select className="neon-input !w-auto text-sm" aria-label="Where they are" value={draft.where} disabled={disabled}
                    onChange={(e) => setDraft((d) => ({ ...d, where: e.target.value }))}>
              <option value="">Anywhere</option>
              {offer.where.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
            <button type="button" className="neon-btn !w-auto px-4 text-sm" onClick={add} disabled={disabled || !draft.name.trim()}>Add</button>
          </div>
        </>
      )}
      <p className="text-[11px] text-white/55">{offer.names_note}</p>
    </fieldset>
  );
}
