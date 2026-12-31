import { useEffect, useRef, useState } from "react";
import { Loader2, Save, X } from "lucide-react";
import GenreMulti from "./GenreMulti.jsx";
import { SkillWork } from "./SkillProof.jsx";
import { RatingNumber } from "./Rating.jsx";
import { genreTitle } from "../personaGenres.js";
import { PERSONA_SKILLS, findSkill, parseYear, periodsOf, skillDurationShown, skillLabel, splitLabel, suggestedRateUnit, yearOnlyStart } from "../personaSkills.js";
import { groupArt, groupOfSkill } from "../skillGroupArt.js";
import { skillArt } from "../skillArt.js";
import { STYLE_INFO } from "../styleInfo.js";
import { skillIdeas } from "../skillIdeas.js";
import { playSound } from "../sound.js";

// One persona's skills as a board you play with: tap a tile to add it, tap it again to tune it.
// Your picks sit on the stage at the top (a fixed-height row, so adding never moves the tile under your
// thumb). Each pick carries four marks — ⏳ since when, 🎧 work, 💵 price, 🎵 genres — lit when set, so what is
// missing is visible without reading. Nothing here is a level or a score: the years are the member's own.

const SLIDER_YEARS = 60;
const buzz = () => { try { navigator.vibrate?.(8); } catch { /* not on this device */ } };

function Marks({ s, proof }) {
  const hasWork = !!(proof?.work_total || proof?.takes?.length || proof?.sessions);
  return (
    <span className="flex gap-0.5 text-[10px]" aria-hidden>
      {[["⏳", !!periodsOf(s).length], ["🎧", hasWork], ["💵", !!s.rate_cents], ["🎵", !!s.genres?.length]].map(([e, on]) => (
        <span key={e} className={on ? "" : "opacity-25 grayscale"}>{e}</span>
      ))}
    </span>
  );
}

function Row({ emoji, title, hint, children }) {
  return (
    <div className="border-t border-white/10 pt-3">
      <p className="mb-1.5 text-sm font-bold">{emoji} {title} <span className="text-[11px] font-normal text-white/55">{hint}</span></p>
      {children}
    </div>
  );
}

function Tuner({ proof, s, personaKey, onDate, onPrice, onGenres, onRemove, onClose }) {
  const { name, emoji } = splitLabel(skillLabel(personaKey, s.name));
  const own = skillArt(personaKey, s.name);   // spells the skill, so the name is not written again
  const art = own || groupArt(groupOfSkill(PERSONA_SKILLS[personaKey], s.name) || "");
  const info = STYLE_INFO[Object.values(PERSONA_SKILLS[personaKey] || {}).flatMap((g) => Object.keys(g)).find((k) => findSkill(personaKey, [s], k))];
  const stints = periodsOf(s);
  const first = stints[0];
  const thisYear = new Date().getFullYear();
  const years = first ? Math.max(0, thisYear - Number(first.start.slice(0, 4))) : 0;
  const [exact, setExact] = useState(!!first && first.precision !== "year");
  const [price, setPrice] = useState(s.rate_cents ? String(s.rate_cents / 100) : "");
  const unit = s.rate_unit || (s.rate_cents ? "hour" : suggestedRateUnit(personaKey, s.name));
  // A stop date, or a second stretch, needs the full editor: sliding the start would rewrite history.
  const simple = stints.length <= 1 && !first?.end;
  // Most people know the year, not the day: the year is the question, an exact date is the extra.
  const [typed, setTyped] = useState(first ? first.start.slice(0, 4) : "");
  const typeYear = (v) => {
    const t = v.replace(/\D/g, "").slice(0, 4);
    setTyped(t);
    if (!t) onDate("", ""); else if (parseYear(t)) onDate(yearOnlyStart(parseYear(t)), "year");
  };
  const setYears = (n) => { setTyped(String(thisYear - n)); onDate(yearOnlyStart(thisYear - n), "year"); };

  return (
    <div className="mcz-reveal space-y-3 rounded-2xl border border-mcz-cyan/50 bg-black/60 p-3 shadow-neon" role="group" aria-label={`Tune ${name}`}>
      <div className="flex items-center gap-3">
        {art ? <img src={art} alt="" className="h-20 w-20 shrink-0 rounded-xl" /> : <span className="text-4xl" aria-hidden>{emoji}</span>}
        <div className="min-w-0 flex-1">
          <p className={own ? "sr-only" : "truncate font-display text-lg font-extrabold"}>{name}</p>
          <p className="text-xs text-mcz-gold">{skillDurationShown(s) || "No time set yet"}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={`Close ${name}`} className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/70"><X size={16} /></button>
      </div>

      {info && <p className="text-sm text-white/85" data-tour="style-info">{info}</p>}

      <Row emoji="⏳" title="Since what year?" hint="a rough year is fine">
        {simple && !exact && (
          <>
            <input type="text" inputMode="numeric" placeholder={`e.g. ${thisYear - 5}`} value={typed} aria-label={`Year you started ${name}`}
              onChange={(e) => typeYear(e.target.value)} className="neon-input !w-32 !py-1.5 text-center font-display text-xl font-bold" />
            <input type="range" min="0" max={Math.max(SLIDER_YEARS, years)} step="1" value={years} aria-label={`Years doing ${name}`}
              aria-valuetext={first ? `since ${first.start.slice(0, 4)}` : "not set"}
              onChange={(e) => setYears(Number(e.target.value))} className="h-8 w-full accent-mcz-cyan" />
            <div className="flex items-center justify-between text-[11px] text-white/60">
              <span>this year</span>
              <button type="button" className="min-h-[32px] text-white/55 underline" onClick={() => setExact(true)}>I know the exact date</button>
              <span>long ago</span>
            </div>
          </>
        )}
        {(!simple || exact) && (
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/60">
            <input type="date" value={first?.start || ""} max={first?.end || new Date().toISOString().slice(0, 10)} aria-label={`Started ${name}`}
              onChange={(e) => onDate(e.target.value, "")} className="neon-input !w-auto !py-1 text-xs" />
            {simple ? <button type="button" className="min-h-[32px] text-mcz-cyan" onClick={() => { setTyped(first ? first.start.slice(0, 4) : ""); if (first) onDate(yearOnlyStart(Number(first.start.slice(0, 4))), "year"); setExact(false); }}>Just the year</button>
              : <span>Breaks and stop dates are in ProfileZ.</span>}
          </div>
        )}
      </Row>

      <Row emoji="🎧" title="Work & ratings" hint="credit this skill on posts, coach takes and workouts">
        {proof?.rating != null && <p className="mb-1 text-[12px] text-white/60"><RatingNumber value={proof.rating} size="md" outOf /> from {proof.count} rating{proof.count === 1 ? "" : "s"}</p>}
        <SkillWork s={proof || {}} />
      </Row>

      <Row emoji="💵" title="Price?" hint="blank = no price shown">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-white/60" aria-hidden>$</span>
          <input type="number" min="0" step="0.01" inputMode="decimal" placeholder="0" value={price} aria-label={`Price for ${name}`}
            onChange={(e) => { setPrice(e.target.value); onPrice({ dollars: e.target.value, unit }); }}
            className="neon-input !w-24 !py-1 text-sm" />
          {[["hour", "per hour"], ["work", "per work"]].map(([k, l]) => (
            <button key={k} type="button" aria-pressed={unit === k} onClick={() => onPrice({ unit: k })}
              className={`min-h-[36px] rounded-full border px-3 text-xs ${unit === k ? "border-mcz-gold bg-mcz-gold/15 text-white" : "border-white/15 text-white/60"}`}>{l}</button>
          ))}
        </div>
      </Row>

      <Row emoji="🎵" title={`${genreTitle(personaKey)}?`} hint="pick as many as you like">
        <GenreMulti personaKey={personaKey} value={s.genres || []} onChange={onGenres} label={name} />
      </Row>

      <button type="button" onClick={onRemove} className="min-h-[36px] text-xs text-mcz-ember">Remove {name}</button>
    </div>
  );
}

// `quick` is OnboardZ's version: the tiles alone, a tap adds and a second tap takes away. Dates and prices wait for PersonaZ.
export default function SkillBoard({ personaKey, label, skills, genres, onAdd, onRemove, onDate, onPrice, onGenres, onPersonaGenres, proof = {}, dirty, busy, msg, onSave, quick = false, others = [] }) {
  const tree = PERSONA_SKILLS[personaKey] || {};
  const cats = Object.keys(tree);
  const [cat, setCat] = useState(cats[0]);
  const [tuning, setTuning] = useState(null);     // the stored name of the skill being tuned
  const [fresh, setFresh] = useState(null);
  const stage = useRef(null);
  const row = useRef(null);
  const ideas = skillIdeas(personaKey, skills, others);
  const tuned = skills.find((s) => s.name === tuning);

  // The newest pick slides into view on the stage.
  useEffect(() => { if (fresh && row.current) row.current.scrollLeft = row.current.scrollWidth; }, [fresh, skills.length]);

  const tune = (name) => {
    setTuning(name);
    requestAnimationFrame(() => stage.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };
  const tap = (k) => {
    buzz();
    const had = findSkill(personaKey, skills, k);
    if (had) return quick ? onRemove(had.name) : tune(had.name);
    playSound("saved");
    setFresh(k); setTuning(null);
    onAdd(k);
  };

  return (
    <div className="space-y-3">
      {!quick && <div ref={stage} className="scroll-mt-40 space-y-3">
        <p className="text-xs text-white/70"><b className="text-white">Tap</b> what you do. <b className="text-white">Tap it again</b> for ⏳ start year, 🎧 work, 💵 price and 🎵 {genreTitle(personaKey).toLowerCase()}.</p>
        <div ref={row} className="flex h-[92px] items-center gap-2 overflow-x-auto rounded-2xl border border-mcz-cyan/30 bg-gradient-to-r from-mcz-cyan/10 via-black/40 to-mcz-gold/10 p-2" aria-label={`Your ${label} skills`} role="group">
          {!skills.length && <p className="w-full text-center text-sm text-white/55">✨ Your skills light up here</p>}
          {skills.map((s) => {
            const { name, emoji } = splitLabel(skillLabel(personaKey, s.name));
            const art = skillArt(personaKey, s.name);
            return (
              <button key={s.name} type="button" aria-pressed={tuning === s.name} aria-label={`Tune ${name}`} onClick={() => (tuning === s.name ? setTuning(null) : tune(s.name))}
                className={`flex h-[74px] w-[84px] shrink-0 flex-col items-center justify-center rounded-xl border bg-black/50 px-1 ${s.name === fresh ? "mcz-rung-in" : ""} ${tuning === s.name ? "border-mcz-cyan shadow-neon" : "border-white/15"}`}>
                {art ? <img src={art} alt="" className="h-14 w-14 rounded-lg" /> : <>
                  <span className="text-xl leading-tight" aria-hidden>{emoji}</span>
                  <span className="w-full truncate text-center text-[11px] font-semibold">{name}</span>
                </>}
                <Marks s={s} proof={proof[s.name]} />
              </button>
            );
          })}
        </div>
        {tuned && (
          <Tuner key={tuned.name} proof={proof[tuned.name]} s={tuned} personaKey={personaKey} onClose={() => setTuning(null)}
            onDate={(d, p) => onDate(tuned.name, d, p)} onPrice={(v) => onPrice(tuned.name, v)} onGenres={(g) => onGenres(tuned.name, g)}
            onRemove={() => { playSound("deleted"); setTuning(null); onRemove(tuned.name); }} />
        )}
        {/* Its height is always reserved, so the first tap never pushes the tiles down. */}
          <div className="flex min-h-[44px] items-center gap-3">
            {dirty && (
              <button type="button" className="neon-btn-primary !w-auto px-5 py-2 text-sm" disabled={busy} onClick={onSave}>
                {busy ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />} Save {label}
              </button>
            )}
            <span role="status" className={`text-xs ${!msg ? "text-white/55" : /^Saved/.test(msg) ? "text-emerald-300" : "text-mcz-ember"}`}>{msg || (dirty ? "Not saved yet" : "")}</span>
          </div>
      </div>}

      {/* Its height is always reserved too: an idea arriving never moves the tile under your thumb. */}
      <div className="min-h-[7.5rem] rounded-2xl border border-mcz-gold/30 bg-mcz-gold/[0.06] p-2" data-tour="skill-ideas">
        <p className="mb-1.5 px-1 text-xs font-bold text-mcz-gold">✨ {!ideas ? "Suggested SkillZ" : ideas.from ? `Goes with ${ideas.from}` : "You have these already. Add them here too?"}</p>
        {ideas ? (
          <div className="flex gap-2 overflow-x-auto">
            {ideas.keys.map((k) => {
              const { name, emoji } = splitLabel(skillLabel(personaKey, k));
              const art = skillArt(personaKey, k);
              return (
                <button key={k} type="button" aria-label={`Add ${name}`} onClick={() => tap(k)}
                  className="relative flex h-20 w-20 shrink-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border border-white/15 bg-black/40 text-center transition active:scale-95">
                  {art ? <img src={art} alt="" className="h-full w-full object-cover" />
                    : <><span className="text-2xl leading-none" aria-hidden>{emoji}</span><span className="px-1 text-[11px] leading-tight text-white/85">{name}</span></>}
                  <span aria-hidden="true" className="absolute right-1 top-1 rounded-full bg-mcz-gold px-1.5 text-xs font-black text-black">+</span>
                </button>
              );
            })}
          </div>
        ) : <p className="flex h-20 items-center justify-center px-2 text-center text-sm text-white/65">{skills.length ? "🏆 You have them all." : "Tap a skill. Ones that go with it show up here."}</p>}
      </div>

      <div className="flex gap-2 overflow-x-auto p-1 pb-2" role="tablist" aria-label="Skill groups">
        {cats.map((c) => {
          const keys = Object.keys(tree[c]);
          const n = keys.filter((k) => findSkill(personaKey, skills, k)).length;
          const art = groupArt(c);
          return (
            <button key={c} type="button" role="tab" aria-selected={cat === c} aria-label={`${c}${n ? `, ${n} picked` : ""}`} title={c} onClick={() => setCat(c)}
              className={`relative flex h-28 w-28 shrink-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border-2 text-center text-sm font-bold transition active:scale-95 ${cat === c ? "border-mcz-cyan bg-mcz-cyan/15 text-white shadow-neon" : "border-white/15 text-white/70"}`}>
              {art ? <img src={art} alt="" loading="lazy" className={`h-full w-full object-cover ${cat === c ? "" : "opacity-70"}`} />
                : <><span className="text-3xl" aria-hidden>{splitLabel(tree[c][keys[0]]).emoji}</span><span className="px-1 leading-tight">{c}</span></>}
              {n > 0 && <b className="absolute right-1 top-1 rounded-full bg-mcz-gold px-1.5 text-[11px] text-black">{n}</b>}
            </button>
          );
        })}
      </div>
      <div key={cat} className="mcz-tab-enter grid grid-cols-3 gap-2 sm:grid-cols-5">
        {Object.entries(tree[cat] || {}).map(([k, full]) => {
          const { name, emoji } = splitLabel(full);
          const on = !!findSkill(personaKey, skills, k);
          const art = skillArt(personaKey, k);
          return (
            <button key={k} type="button" aria-pressed={on} aria-label={name} onClick={() => tap(k)}
              className={`relative flex min-h-[84px] flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border text-center transition active:scale-95 ${art ? "aspect-square" : "p-2"} ${on ? "border-mcz-cyan bg-mcz-cyan/15 shadow-neon" : "border-white/10 bg-white/[0.03]"} ${k === fresh ? "mcz-badge-flash" : ""}`}>
              {art ? <img src={art} alt="" loading="lazy" className={`h-full w-full object-cover ${on ? "" : "opacity-80"}`} /> : <>
                <span className={`text-2xl leading-none ${on ? "" : "opacity-70"}`} aria-hidden>{emoji}</span>
                <span className={`text-[11px] leading-tight ${on ? "font-bold text-white" : "text-white/70"}`}>{name}</span>
              </>}
              {on && <span className={`absolute right-1 top-1 rounded-full px-1 text-[11px] ${art ? "bg-mcz-cyan font-bold text-black" : "text-mcz-cyan"}`} aria-hidden>✓</span>}
            </button>
          );
        })}
      </div>

      {!quick && <div className="border-t border-white/10 pt-3">
        <p className="mb-1.5 text-xs font-bold">🎵 {genreTitle(personaKey)} for all of {label}</p>
        <GenreMulti personaKey={personaKey} value={genres || []} label={label} onChange={onPersonaGenres} />
      </div>}
    </div>
  );
}
