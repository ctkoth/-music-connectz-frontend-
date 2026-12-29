// Parts of a track: rated one by one, paid one by one. The author splits the track into parts (Verse, Chorus...) and says who
// made each; listeners rate each part as well as the whole, and a part's share of the royalty moves by ITS OWN rating and
// goes to the people credited on it. The server decides everything (apps/economy/postparts.py); this renders it and, per the
// cost/gain rule, says what a part pays and what rating it earns BEFORE the press. Free. Loaded when opened.
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import { ratingTone } from "../rating.js";
import { badTime, emptyPart, payLine, rowsFrom, span, toBody, toggleCredit, toggleSkill } from "../postParts.js";
import { labelForSkill } from "../personaSkills.js";
import { PartsCredited } from "./PartScores.jsx";

export default function PostParts({ post }) {
  const [data, setData] = useState(null);
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const load = async () => {
    if (data || busy) return;
    setBusy(true); setErr("");
    try { const d = await api(`/api/economy/postz/${post.id}/parts/`); setData(d); setRows(rowsFrom(d.parts)); }
    catch (e) { setErr(e.message || "Couldn't load the parts."); }
    finally { setBusy(false); }
  };
  const reload = async () => { const d = await api(`/api/economy/postz/${post.id}/parts/`); setData(d); setRows(rowsFrom(d.parts)); };
  const rate = async (part, score) => {
    setErr(""); setNote("");
    try { await api("/api/economy/social/rate/", { method: "POST", body: { item: part.item, score } }); await reload(); setNote(`Rated ${part.name} ${score}/10.`); }
    catch (e) { setErr(e.message || "Couldn't save that rating."); }
  };
  const save = async () => {
    const bad = badTime(rows);
    if (bad) { setErr(`"${bad}" isn't a time. Write it like 1:16.`); return; }
    setBusy(true); setErr(""); setNote("");
    try { setData(await api(`/api/economy/postz/${post.id}/parts/`, { method: "PUT", body: toBody(rows) })); setNote("Saved."); setRows(null); await reload(); }
    catch (e) { setErr(e.message || "Couldn't save the parts. Nothing was changed."); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true); setErr("");
    try { setData(await api(`/api/economy/postz/${post.id}/parts/`, { method: "DELETE" })); setRows([]); setNote("Parts removed."); }
    catch (e) { setErr(e.message || "Couldn't remove them."); }
    finally { setBusy(false); }
  };

  const n = post.parts_n || 0;
  if (!n && !post.mine) return null;
  const reward = data?.rating_reward;
  const choices = data?.credit_choices || [];
  const editing = data?.can_edit && !data?.locked;
  return (
    <>
    <PartsCredited parts={data?.parts || post.parts} author={post.anonymous ? "" : post.author} />
    <details className="mt-2 text-[11px] text-white/60" onToggle={(e) => { if (e.currentTarget.open) load(); }} data-testid="post-parts">
      <summary className="cursor-pointer text-mcz-cyan/80">
        {n ? `Rate by part · ${n} part${n === 1 ? "" : "s"}` : "Split into parts: credit, rate and pay each person for theirs"} <span className="text-white/45">· free</span>
      </summary>
      <div className="mt-1 space-y-2">
        {busy && <p className="inline-flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" /> One moment…</p>}
        {err && <p className="text-amber-200">{err}</p>}
        {note && <p className="font-semibold text-emerald-200">{note}</p>}
        {data && (
          <>
            <p className="text-white/50">{data.note}</p>
            {data.locked && data.can_edit && <p className="text-amber-200/90">Somebody has rated a part, so the parts and who is credited are locked.</p>}
            {(data.parts || []).map((p) => (
              <div key={p.id} className="rounded-lg border border-white/10 bg-white/[0.03] p-2">
                <p className="font-semibold text-white/85">{p.name} <span className="font-normal text-white/45">{span(p)}</span>
                  <span className="ml-1 font-normal text-white/45">· {p.share_pct}% of the track</span></p>
                <p className="text-white/50">{payLine(p)}</p>
                {p.median != null && <p>Median <b className={`font-semibold ${ratingTone(p.median)}`}>{p.median}/10</b></p>}
                {data.may_rate ? (
                  <div className="mt-1">
                    <div className="flex flex-wrap gap-1">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => (
                        <button key={s} onClick={() => rate(p, s)}
                                className={`h-6 w-6 rounded text-[11px] ${p.my_score === s ? "bg-emerald-400/30 text-emerald-100" : "bg-white/5 text-white/70 hover:bg-white/10"}`}>{s}</button>
                      ))}
                    </div>
                    <p className="mt-0.5 text-[10px] text-white/45">
                      Free to rate{reward?.amount ? <> · <span className="text-emerald-300">+{reward.amount} ⚡</span> ({reward.left_today} left today)</> : ""}
                      {" "}· you need to have listened to the track first
                    </p>
                  </div>
                ) : <p className="text-[10px] text-white/45">You're credited on this track, so the room rates its parts, not you.</p>}
              </div>
            ))}
            {!data.parts.length && <p>No parts yet.</p>}
            {editing && rows && (
              <div className="space-y-1.5 rounded-lg border border-mcz-cyan/20 p-2">
                <p className="font-semibold text-white/80">Set the parts</p>
                {rows.map((r, i) => (
                  <div key={i} className="space-y-1 border-t border-white/10 pt-1.5">
                    <div className="flex flex-wrap gap-1.5">
                      <input className="neon-input flex-1" placeholder="Verse 1, or Drums" value={r.name} maxLength={60}
                             onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                      <input className="neon-input w-20" inputMode="text" aria-label="Starts at" placeholder="0:20" value={r.start_s}
                             onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, start_s: e.target.value } : x)))} />
                      <input className="neon-input w-20" inputMode="text" aria-label="Ends at" placeholder="1:16" value={r.end_s}
                             onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, end_s: e.target.value } : x)))} />
                      <button className="neon-btn-ghost !w-auto px-2 text-[11px]" onClick={() => setRows(rows.filter((_, j) => j !== i))}>Remove</button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {choices.map((c) => (
                        <label key={c} className="inline-flex items-center gap-1">
                          <input type="checkbox" checked={r.credits.includes(c)} onChange={() => setRows(rows.map((x, j) => (j === i ? toggleCredit(x, c) : x)))} /> @{c}
                        </label>
                      ))}
                    </div>
                    {r.credits.map((u) => {
                      const offer = data.skill_choices?.[u] || [];
                      return (
                        <div key={u} className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`Skillz @${u} used`}>
                          <span className="text-white/60">@{u} used:</span>
                          {offer.length ? offer.map((k) => {
                            const on = (r.skills?.[u] || []).includes(k);
                            return (
                              <button key={k} type="button" aria-pressed={on} onClick={() => setRows(rows.map((x, j) => (j === i ? toggleSkill(x, u, k) : x)))}
                                      className={`min-h-[32px] rounded-full border px-2.5 ${on ? "border-mcz-cyan bg-mcz-cyan/15 text-white" : "border-white/15 text-white/65"}`}>{on ? "✓ " : ""}{labelForSkill(k)}</button>
                            );
                          }) : <span className="text-white/45">no skillz showing on their profile yet</span>}
                        </div>
                      );
                    })}
                  </div>
                ))}
                <p className="text-white/45">Leave the times blank and every part gets an equal share; give every part times and the share follows its length. With nobody ticked, the part is yours. A part can be an instrument: leave its times blank. A part's rating goes to the skillz picked on it, apart from the song's own rating.</p>
                <div className="flex flex-wrap gap-1.5">
                  {rows.length < (data.max_parts || 12) && <button className="neon-btn-ghost !w-auto px-3 py-1 text-[11px]" onClick={() => setRows([...rows, emptyPart(post.author)])}>+ Add a part</button>}
                  <button className="neon-btn-ghost !w-auto px-3 py-1 text-[11px]" disabled={busy || !rows.length} onClick={save}>Save parts <span className="text-white/45">· free</span></button>
                  {data.parts.length > 0 && <button className="neon-btn-ghost !w-auto px-3 py-1 text-[11px]" disabled={busy} onClick={remove}>Remove all parts</button>}
                </div>
              </div>
            )}
            {editing && !rows && null}
            {data.can_edit && !data.locked && rows && rows.length === 0 && (
              <button className="neon-btn-ghost !w-auto px-3 py-1 text-[11px]" onClick={() => setRows([emptyPart(post.author)])}>+ Add a part</button>
            )}
          </>
        )}
      </div>
    </details>
    </>
  );
}
