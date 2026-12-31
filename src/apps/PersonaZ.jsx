import { useEffect, useRef, useState } from "react";
import { personaList } from "../personaShape.js";
import { Loader2, Sparkles, UserRound, Users } from "lucide-react";
import { api } from "../api.js";
import { IconImg } from "../IconImg.jsx";
import MemberName from "../MemberName.jsx";
import VoiceCard from "../components/VoiceCard.jsx";
import { PERSONAS, PERSONA_READ } from "../personaVoice.js";
import { forgetMySkills } from "../components/SkillTagger.jsx";
import { flatSkills } from "../skillsUsed.js";
import PersonaSince from "../components/PersonaSince.jsx";
import GetRated from "../components/GetRated.jsx";
import PersonaCard from "../components/PersonaCard.jsx";
import { roster } from "../personaRoster.js";
import SkillBoard from "../components/SkillBoard.jsx";
import { PERSONA_SKILLS, labelForSkill, mergeSkills, periodsOf, skillDurationShown, suggestedRateUnit } from "../personaSkills.js";
import { say, useVoice } from "../voice.js";
import { onHandoff } from "../handoff.js";

// PersonaZ — every persona, every skill, Corey's read on each in YOUR voice
// (VoiceZ: slang, emoji and explicit, the switches right here at the top),
// and two ways to use it:
//
//   * Mine — say which personas you are and which skills you have, with the
//     date you started each. Experience is shown in the unit that reads
//     naturally (days → weeks → months → years) and is the SAME number the
//     server derives experience from (profile_max_experience sums stints).
//   * Members — everybody else who holds a persona, with how long they've
//     had each skill, through the one member search every screen uses.
//
// It writes through PATCH /api/auth/me/ {personas}, the same writer ProfileZ
// uses, so the two screens edit one list and cannot disagree.

export default function PersonaZ() {
  const voice = useVoice();
  const [sel, setSel] = useState(null);
  const [open, setOpen] = useState(null);
  const [mode, setMode] = useState("mine");
  const [members, setMembers] = useState({});
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const version = useRef(0);
  const latest = useRef(null);
  const queue = useRef(Promise.resolve());
  // The work and rating behind each of my skills, by the name it is stored under. Optional: the board works without it.
  const [proof, setProof] = useState({});
  useEffect(() => {
    api("/api/economy/ratez/skills/").then((d) => setProof(Object.fromEntries(flatSkills(d).map((s) => [s.skill, s])))).catch(() => {});
  }, []);

  // Somebody with no persona yet starts on the ones they can pick. Once only, and never over a tab they chose or were sent to.
  const picked = useRef(false);
  useEffect(() => {
    if (!sel || picked.current) return;
    picked.current = true;
    if (!sel.some((p) => PERSONAS.some(([k]) => k === p.key))) setMode("more");
  }, [sel]);

  // OnboardZ (and anything else) can hand over WHICH persona to open, so "add your skills" lands on
  // that persona's skills rather than at the top of the list.
  useEffect(() => onHandoff("personaz", (h) => {
    if (h?.persona) { setMode("mine"); picked.current = true; setOpen(h.persona); }
  }), []);

  useEffect(() => {
    api("/api/auth/me/").then((d) => setSel(personaList(d.personas).map((x) => ({ ...x, skills: mergeSkills(x.key, x.skills) })))).catch((e) => setMsg(e.message));
  }, []);

  useEffect(() => {
    if (mode !== "members" || !open || members[open]) return;
    api(`/api/economy/members/?personas=${open}`)
      .then((r) => setMembers((m) => ({ ...m, [open]: r.members || [] }))).catch(() => setMembers((m) => ({ ...m, [open]: [] })));
  }, [mode, open]); // eslint-disable-line react-hooks/exhaustive-deps

  // The opened persona sits under the board, so bring it into view or the tap looks like it did nothing.
  const panel = useRef(null);
  const loaded = !!sel;
  useEffect(() => { if (open && loaded) panel.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [open, loaded]);

  const mineOf = (key) => sel?.find((p) => p.key === key);
  const edit = (fn) => { version.current += 1; setSel((cur) => fn(cur || [])); setDirty(true); setMsg(""); };
  const claim = (key, label) => edit((cur) => (cur.some((p) => p.key === key) ? cur : [...cur, { key, name: label, skills: [] }]));
  // Removing takes its skills and dates with it, and it saves at once: so it asks first when there is something to lose.
  const drop = (key, label) => {
    const n = mineOf(key)?.skills.length || 0;
    if (n && !window.confirm(`Remove ${label}? Its ${n} skill${n === 1 ? "" : "s"} and their dates go too.`)) return;
    edit((cur) => cur.filter((p) => p.key !== key));
  };
  // A tap on a tile claims it and opens it. A tap on one already yours only opens it, so nothing is lost by tapping.
  const tap = (key, label) => { if (!mineOf(key)) claim(key, label); setMode("mine"); setOpen(key); };
  const toggleSkill = (key, sk) => edit((cur) => cur.map((p) => (p.key !== key ? p : {
    ...p, skills: p.skills.some((s) => s.name === sk) ? p.skills.filter((s) => s.name !== sk) : [...p.skills, { name: sk }],
  })));
  const setStart = (key, sk, date, precision) => edit((cur) => cur.map((p) => (p.key !== key ? p : {
    ...p, skills: p.skills.map((s) => {
      if (s.name !== sk) return s;
      const periods = periodsOf(s);
      const rest = periods.slice(1);
      // Spread `s` so the price and its unit survive a date edit — rebuilding the skill as
      // { name, periods } silently erased them.
      const { start: _legacy, ...keep } = s;
      // The first stint's own precision is replaced, never inherited: a year-only answer turned back into
      // a full date must not keep claiming to be approximate.
      const { precision: _old, ...first } = periods[0] || {};
      return { ...keep, periods: date ? [{ ...first, start: date, ...(precision === "year" ? { precision: "year" } : {}) }, ...rest] : rest };
    }),
  })));
  const setGenres = (key, sk, genres) => edit((cur) => cur.map((p) => (p.key !== key ? p : {
    ...p, skills: p.skills.map((s) => {
      if (s.name !== sk) return s;
      const next = { ...s };
      if (genres.length) next.genres = genres; else delete next.genres;
      return next;
    }),
  })));
  const setPersonaGenres = (key, genres) => edit((cur) => cur.map((p) => {
    if (p.key !== key) return p;
    const { genres: _old, ...rest } = p;
    return genres.length ? { ...rest, genres } : rest;
  }));
  const setPrice = (key, sk, { dollars, unit }) => edit((cur) => cur.map((p) => (p.key !== key ? p : {
    ...p, skills: p.skills.map((s) => {
      if (s.name !== sk) return s;
      const next = { ...s };
      if (dollars !== undefined) {
        const cents = Math.max(0, Math.round(parseFloat(dollars) * 100) || 0);
        if (cents) { next.rate_cents = cents; next.rate_unit = unit || s.rate_unit || (s.rate_cents ? "hour" : suggestedRateUnit(key, sk)); }
        else { delete next.rate_cents; delete next.rate_unit; }
      } else if (unit) next.rate_unit = unit;
      return next;
    }),
  })));

  // Every change saves itself, a short pause after the last one. Writes are chained so an older list can never land
  // after a newer one, and leaving the screen inside the pause still sends it.
  async function save() {
    const list = latest.current, mine = version.current;
    setBusy(true); setMsg("");
    queue.current = queue.current.then(async () => {
      try {
        await api("/api/auth/me/", { method: "PATCH", body: { personas: list } });
        forgetMySkills();
        if (version.current === mine) { setDirty(false); setMsg("Saved ✓"); }
      } catch (e) { setMsg(e.message || "Not saved."); } finally { setBusy(false); }
    });
    return queue.current;
  }
  latest.current = sel;
  const pending = useRef(null);
  pending.current = dirty ? save : null;
  useEffect(() => {
    if (!dirty) return undefined;
    const t = setTimeout(() => { pending.current?.(); pending.current = null; }, 700);
    return () => clearTimeout(t);
  }, [sel]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { pending.current?.(); }, []);

  const { yours, rest } = roster(PERSONAS, sel, proof);
  const cards = mode === "mine" ? yours : mode === "more" ? rest : PERSONAS.map((row) => ({ row, card: null }));
  const go = (k) => { picked.current = true; setMode(k); setOpen(null); };
  return (
    <div className="space-y-5">
      <header className="flex items-center gap-4">
        <IconImg icon="personaz.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon sm:h-24 sm:w-24" />
        <div>
          <h2 className="sr-only">PersonaZ</h2>
          <p className="text-sm text-white/60">Your characters. Tap one to open it.</p>
        </div>
      </header>

      <div className="flex flex-wrap gap-2" role="tablist">
        {[["mine", `Yours ${sel ? yours.length : ""}`, UserRound], ["more", `Not yet ${sel ? rest.length : ""}`, Sparkles], ["members", "Members", Users]].map(([k, l, Icon]) => (
          <button key={k} role="tab" aria-selected={mode === k} onClick={() => go(k)}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm ${mode === k ? "border-mcz-cyan bg-mcz-cyan/15" : "border-white/15 text-white/60"}`}>
            <Icon size={14} /> {l}
          </button>
        ))}
        <span role="status" className={`ml-auto self-center text-sm ${/Saved/.test(msg) || busy ? "text-emerald-300" : "text-mcz-ember"}`}>{busy ? "Saving…" : msg}</span>
        {mode === "mine" && dirty && !busy && msg && !/Saved/.test(msg) && <button type="button" className="re-link" onClick={save}>Try again</button>}
      </div>
      {!sel && !msg && <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p>}

      {sel && (
        <div className="space-y-3" data-tour="personaz-skills">
          {mode === "mine" && !yours.length && (
            <p className="text-center text-sm text-white/75">No characters yet. <button type="button" className="re-link" onClick={() => go("more")}>Pick your first →</button></p>
          )}
          {mode === "more" && <p className="text-center text-sm text-white/75">{rest.length ? "Tap every one that fits. Free, and you can undo it." : "🏆 You have every one."}</p>}
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
            {cards.map(({ row, card }) => (
              <PersonaCard key={row[0]} row={row} card={card} open={open === row[0]} cta={mode === "members" ? "Who plays this?" : undefined}
                onClick={() => (mode === "members" ? setOpen(open === row[0] ? null : row[0]) : tap(row[0], row[1]))} />
            ))}
          </div>
          {mode === "mine" && yours.length > 0 && (
            <p className="text-center text-[11px] text-white/55">
              <b className="text-mcz-gold">+</b> skills · <b>yrs</b> since you started · <span className="text-mcz-gold">★</span> median of the ratings your skills have · <span className="text-mcz-ember">●</span> something to add
            </p>
          )}

          {PERSONAS.filter(([key]) => key === open).map(([key, label, , emoji]) => {
            const mine = mineOf(key);
            return (
              <section key={key} ref={panel} className="neon-frame space-y-3 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold">{emoji} {label}</h3>
                  {mode === "mine" && mine && (
                    <button type="button" className="ml-auto rounded-full border border-mcz-ember/50 px-3 py-1 text-xs text-mcz-ember" onClick={() => drop(key, label)}>Not me</button>
                  )}
                </div>
                {PERSONA_READ[key] && <p className="text-[13px] leading-relaxed text-white/75">{say(PERSONA_READ[key], voice)}</p>}

                {mode === "mine" && yours.find((c) => c.row[0] === key)?.card.todo && (
                  <p className="text-sm font-semibold text-mcz-gold">● {yours.find((c) => c.row[0] === key).card.todo}</p>
                )}
                {mode === "mine" && mine && (
                  <PersonaSince persona={mine} label={label} onChange={(next) => edit((cur) => cur.map((p) => (p.key === key ? next : p)))} onSkillDate={(sk, d, prec) => setStart(key, sk, d, prec)} />
                )}
                {mode === "mine" && key === "ghostwriter" && mine?.skills.length > 0 && <GetRated skills={mine.skills} proof={proof} />}
                {mode === "mine" && (mine ? (
                  <SkillBoard others={sel} personaKey={key} label={label} skills={mine.skills} genres={mine.genres}
                    onAdd={(sk) => toggleSkill(key, sk)} onRemove={(sk) => toggleSkill(key, sk)}
                    onDate={(sk, d, prec) => setStart(key, sk, d, prec)} onPrice={(sk, v) => setPrice(key, sk, v)}
                    onGenres={(sk, g) => setGenres(key, sk, g)} onPersonaGenres={(g) => setPersonaGenres(key, g)}
                    proof={proof} dirty={dirty} busy={busy} msg={msg} onSave={save} />
                ) : (
                  <button type="button" className="neon-btn-primary !w-auto px-5 py-2 text-sm" onClick={() => claim(key, label)}>{emoji} This is me — pick my skills</button>
                ))}

                {mode === "members" && (
                  <div className="mt-3">
                    {members[key] === undefined && <p className="flex items-center gap-2 text-xs text-white/50"><Loader2 className="animate-spin" size={12} /> Finding {label}s…</p>}
                    {members[key]?.length === 0 && <p className="text-xs text-white/55">Nobody else has said they're a {label} yet.</p>}
                    <div className="grid gap-2 sm:grid-cols-2">
                      {(members[key] || []).map((m) => {
                        const theirs = (m.personas || []).find((p) => p.key === key);
                        return (
                          <div key={m.username} className="re-card space-y-1.5 p-2.5">
                            <MemberName username={m.username} />
                            <div className="flex flex-wrap gap-1">
                              {(theirs?.skills || []).slice(0, 8).map((s) => (
                                <span key={s.name} className="pill text-[10px]">
                                  {labelForSkill(s.name)}{skillDurationShown(s) ? ` · ${skillDurationShown(s)}` : ""}
                                </span>
                              ))}
                              {!theirs?.skills?.length && <span className="text-[11px] text-white/55">No skills listed yet.</span>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <details className="rounded-xl border border-white/10 bg-black/20 p-2">
        <summary className="cursor-pointer text-xs text-white/60">
          Read in your voice — slang {voice.slang ? "on" : "off"} · emoji {voice.emoji ? "on" : "off"} · explicit {voice.explicit ? "on" : "off"}
        </summary>
        <div className="mt-2"><VoiceCard /></div>
      </details>

    </div>
  );
}
