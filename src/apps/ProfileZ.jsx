import { setMyAvatar } from "../myAvatar.js";
import { personaList } from "../personaShape.js";
import TwoFactorCard from "../components/TwoFactorCard.jsx";
import LoadGate from "../components/LoadGate.jsx";
import { useEffect, useRef, useState } from "react";
import { playSound } from "../sound.js";
import { Loader2, Save, Zap, Gift, Copy, Check, Users, Trash2, ShieldCheck, Loader, Lock, MessageSquare, Palette, X, Heart, Search, Upload, Image as ImageIcon, Eye, Mail } from "lucide-react";
import { api, tokenStore } from "../api.js";
import { CN_ZODIAC_EMOJI, ZODIAC_EMOJI } from "../zodiacEmoji.js";
import StartChecklist from "../components/StartChecklist.jsx";
import PersonalitieZ from "../PersonalitieZ.jsx";
import ReligionZ from "../ReligionZ.jsx";
import PoliticZ from "../PoliticZ.jsx";
import LanguageZ from "../LanguageZ.jsx";
import GlowColor from "../components/GlowColor.jsx";
import { ProfileFieldsEditor, deviceTimezone } from "../components/ProfileFieldz.jsx";
import { IconImg } from "../IconImg.jsx";
import { isPremiumTier } from "../PickConnectZ.jsx";
import { PERSONA_ICON_VARIANTS, loadPersonaIcons, personaIcon, setPersonaIcon } from "../personaIcons.js";
import { PERSONA_SKILLS, mergeSkills, skillLabel, periodsOf, skillActivity, skillYears, hasYearOnlyDates } from "../personaSkills.js";
import SkillDateInput from "../components/SkillDateInput.jsx";
import { useCharLimit } from "../limits.js";
import VoiceCard from "../components/VoiceCard.jsx";
import { PERSONAS } from "../personaVoice.js";
import CharLimit from "../CharLimit.jsx";
import CopyLink from "../CopyLink.jsx";
import { useTierLadder } from "../limits.js";
import { loadSocial, saveSocial, NATIONALITIES } from "./socialData.js";
import { SPINAZ, ENERGY, PROMPTZ, MONEY, XP } from "../resources.js";
import BadgeZ from "../BadgeZ.jsx";
import SkillProof from "../components/SkillProof.jsx";
import { BadgeWear, BadgeWearList } from "../BadgeWear.jsx";
import CreatorProfile from "../components/CreatorProfile.jsx";
import { spotlight, goToTab, goToSpot } from "../goto.js";
import { useTransactionModal } from "../TransactionModalContext.jsx";
import MemberName from "../MemberName.jsx";
import SignBonus from "../SignBonus.jsx";
import { useSubstanceScale, frequencyHint } from "../substancez.js";
import ConnectionZ from "../ConnectionZ.jsx";
import VisibilitieZ from "../VisibilitieZ.jsx";
import ReachGates from "../ReachGates.jsx";
import SoundCloudImport from "../SoundCloudImport.jsx";
import PortfolioLinks from "../PortfolioLinks.jsx";
import LocationShare from "../components/LocationShare.jsx";
import { HIDE_SENSITIVE } from "../platform.js";
import HealthNote from "../components/HealthNote.jsx";
import SupportInbox from "../components/SupportInbox.jsx";
import InventoryZ from "../components/InventoryZ.jsx";
import ProfileChecklist from "../components/ProfileChecklist.jsx";
import SuperfanZ from "../components/SuperfanZ.jsx";
import { MyClassZ } from "../components/ClassZ.jsx";
import { MyRequirementZ } from "../components/RequirementPickers.jsx";
import Gallery from "../components/Gallery.jsx";
import WhatINeed from "./WhatINeed.jsx";
import BooksAbout from "../components/BooksAbout.jsx";
import { openHoroscope } from "../components/Horoscope.jsx";
import StatsZSummary from "./StatsZSummary.jsx";
import InterestPicker from "../components/InterestPicker.jsx";

// 18+ age verification via Stripe Identity. Government ID + selfie; the backend
// webhook flips the flag only if the verified DOB proves 18+. Gates money
// betting (BattleZ) and adult content.
function Verify18Card() {
  const [st, setSt] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [waiting, setWaiting] = useState(false);

  const load = () => api("/api/economy/identity/").then((r) => { setSt(r); return r; })
    .catch(() => { setSt((p) => p || { verified_18plus: false, stripe_enabled: false, failed: true }); return null; });

  useEffect(() => {
    // A verify return (?verify=done): the server asks Stripe how it ended, so ask until it says.
    const back = new URLSearchParams(window.location.search).get("verify") === "done";
    if (back) window.history.replaceState({}, "", window.location.pathname);
    let tries = 0, timer;
    const go = async () => {
      const r = await load();
      if (back && r?.last?.result === "pending" && !r.last.needs_you && !r.last.stale && tries++ < 12) { setWaiting(true); timer = setTimeout(go, 5000); }
      else setWaiting(false);
    };
    go();
    return () => clearTimeout(timer);
  }, []);

  async function start() {
    setBusy(true); setMsg("");
    try {
      const r = await api("/api/economy/identity/", { method: "POST", body: {} });
      if (r?.already || r?.verified_18plus) { await load(); setBusy(false); return; }
      if (r?.pending) { setMsg(r.detail || "Still checking."); await load(); setBusy(false); return; }
      if (r?.url) { window.location.href = r.url; return; }
      setMsg("Couldn't start verification — try again.");
    } catch (e) {
      const m = e?.message || "";
      setMsg(/503|not configured/i.test(m) ? "ID verification isn't switched on yet."
        : (m && !/^HTTP|failed to fetch/i.test(m) ? m : "Couldn't start verification — try again."));
      load();
    }
    setBusy(false);
  }

  if (!st) return null;
  const verified = !!st.verified_18plus;
  const last = st.last;
  const holding = last?.result === "pending" && !last.stale && !last.needs_you;   // Stripe is genuinely working on it
  return (
    <div data-tour="verify-18" className={`neon-frame space-y-2 p-4 ${verified ? "" : "border-mcz-ember/30"}`}>
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/60">
        <ShieldCheck size={13} className={verified ? "text-emerald-400" : "text-mcz-ember"} /> 18+ Verification
      </p>
      {verified ? (
        <>
          <p className="flex items-center gap-2 text-sm font-semibold text-emerald-300"><Check size={15} /> Success — you're verified 18+. VybeZ, LookZMaxZ and other adult features are unlocked.</p>
          <p className="text-[11px] text-white/60">You don't need to scan again{st.verified_at ? ` (verified ${new Date(st.verified_at).toLocaleDateString()})` : ""}.</p>
        </>
      ) : (
        <>
          {last?.result === "failure" && (
            <p className="text-sm text-mcz-ember"><span className="font-semibold">Failure — your last check did not pass.</span> {last.detail}</p>
          )}
          {/* Pending is three different things. Stripe really is checking (spinner, and the button waits); the member
              has not finished (their move); or Stripe has had it for far too long (start a new one). Only the first holds
              the button: a stuck check used to lock the member out of ever starting another. */}
          {last?.result === "pending" && !holding && (
            <p className="text-sm text-mcz-gold">{last.detail}</p>
          )}
          {last?.result === "pending" && holding && (
            <p className="flex items-center gap-2 text-sm text-white/70"><Loader size={13} className={waiting ? "animate-spin" : ""} /> {last.detail}</p>
          )}
          <p className="text-[11px] text-white/50">Verify your age with a government ID + selfie (via Stripe Identity) to unlock VybeZ (finding a date), LookZMaxZ and other adult features. We never store your ID — Stripe handles it.</p>
          <button className="re-btn !w-auto px-4" onClick={start} disabled={busy || (!st.failed && !st.stripe_enabled) || st.can_start === false || holding}>
            {busy ? <Loader size={14} className="animate-spin" /> : <ShieldCheck size={14} />} {busy ? "Starting…" : last?.needs_you ? "Open the check again" : last?.stale ? "Start a new check" : last?.result === "failure" ? "Try again" : "Verify I'm 18+"}
          </button>
          {st.can_start === false && !holding && <p className="text-[11px] text-mcz-ember">3 checks did not pass in the last 24 hours — try again tomorrow.</p>}
          {st.can_start && st.attempts_left_today < 3 && <p className="text-[11px] text-white/55">{st.attempts_left_today} {st.attempts_left_today === 1 ? "try" : "tries"} left today.</p>}
          {/* A failed status request used to read as "being switched on", which says the feature is off when
              all that happened is that the server did not answer. Say which, and let them ask again. */}
          {st.failed && (
            <p className="text-[11px] text-mcz-ember">
              Couldn't load your verification status — the server didn't answer. Nothing is wrong with your account.{" "}
              <button type="button" className="underline" onClick={() => { setSt(null); load(); }}>Retry</button>
            </p>
          )}
          {!st.failed && !st.stripe_enabled && <p className="text-[11px] text-white/55">Verification is being switched on — check back soon.</p>}
        </>
      )}
      {msg && <p className="text-[11px] text-white/70">{msg}</p>}
    </div>
  );
}

// The persona list lives in personaVoice.js — one list for ProfileZ and PersonaZ.

// SubstanceZ — what a member uses, declared by them. The substances and the
// frequency scale come from the server (../substancez.js): this file used to
// carry its own copy of the list, in a different order from the one the
// SubstanceZ app and the search read.

// PreferenceZ — the genders a member is attracted to. Any one, any mix, or all.
const PARTNER_GENDERS = [
  ["male", "Male", "♂"],
  ["female", "Female", "♀"],
  ["nonbinary", "Non-binary", "⚧"],
];

// ZodiacZ — the canonical date ranges. Shown so a member can see why their sign
// is what it is; the sign itself is derived server-side from the birthday.
const ZODIAC_RANGES = {
  Aries: "March 21 – April 19", Taurus: "April 20 – May 20", Gemini: "May 21 – June 20",
  Cancer: "June 21 – July 22", Leo: "July 23 – August 22", Virgo: "August 23 – September 22",
  Libra: "September 23 – October 22", Scorpio: "October 23 – November 21",
  Sagittarius: "November 22 – December 21", Capricorn: "December 22 – January 19",
  Aquarius: "January 20 – February 18", Pisces: "February 19 – March 20",
};


// The OTHER zodiac. Unicode, like the western one above — the live app has
// never used artwork for a sign, so an animal needs no icon file to ship and
// custom art can replace these later without changing anything structural.
//
// The animal itself comes from the SERVER (`zodiac_cn`), because the year turns
// at lunar new year rather than on 1 January and the boundary needs a table. A
// client computing `year % 12` would disagree with the profile for about seven
// weeks of every year.

// Premium ICONS (cosmetic art), independent of whether the PersonaZ is premium.
// Only the manga-styled alternate art is premium. Every PersonaZ in the grid —
// Designer included — is free to pick and shows its standard icon here, so no
// tile in this grid carries the Premium badge today.
const PREMIUM_ICONS = new Set(["personaz_designer_manga.png"]);


// Skill picker for one PersonaZ — 2.2's openSkillModal, with the start date it
// never had. The date is the point: the server derives a member's experience
// from the earliest one across all their skills, so an undated skill is a claim
// and a dated one is years served.
function SkillModal({ personaKey, personaLabel, skills, onChange, onClose }) {
  const cats = PERSONA_SKILLS[personaKey] || {};
  const today = new Date().toISOString().slice(0, 10);
  // name -> skill object, so a skill carries its stints rather than one date.
  const picked = Object.fromEntries(mergeSkills(personaKey, skills).map((s) => [skillLabel(personaKey, s.name), s]));
  // Only the dates change here. Rebuilding the skill as { name, periods } erased its price and genres.
  const withPeriods = (label, periods) => {
    const { periods: _p, start: _s, ...keep } = picked[label] || { name: label };
    return periods.length ? { ...keep, periods } : keep;
  };

  // Rows being edited live here, not in the saved value. A blank stint you are
  // about to type into has no start yet, and the saved value drops startless
  // periods — so emitting straight through deleted the row the moment "picked
  // it back up" created it, making a second stint impossible to add.
  const [draft, setDraft] = useState({});
  const rowsFor = (label) => draft[label] ?? (periodsOf(picked[label]).length ? periodsOf(picked[label]) : [{ start: "" }]);

  // Drop stints with no start on the way out — a period without one is not a
  // period, and storing it would look like dated experience that isn't there.
  const clean = (rows) => rows.filter((p) => p.start)
    .map((p) => ({ start: p.start, ...(p.end ? { end: p.end } : {}),
                   ...(p.precision === "year" ? { precision: "year" } : {}),
                   ...(p.end && p.end_precision === "year" ? { end_precision: "year" } : {}) }));

  // "Select several": tap any skills (picked or not), give ONE start (a date, or just the year for
  // the old ones) and apply it to all. A skill that wasn't picked yet is picked by applying. Only
  // the FIRST stint's start moves; later "picked it back up" stints and any stop date stay, except
  // a stop that would now fall before the new start, which is dropped rather than left impossible.
  const [multi, setMulti] = useState(false);
  const [sel, setSel] = useState([]);
  const [bulk, setBulk] = useState({ start: "", precision: "" });
  const toggleSel = (label) => setSel((s) => (s.includes(label) ? s.filter((x) => x !== label) : [...s, label]));
  const allLabels = Object.values(cats).flatMap((e) => Object.values(e));
  const exitMulti = () => { setMulti(false); setSel([]); setBulk({ start: "", precision: "" }); };

  function applyBulk() {
    if (!bulk.start || !sel.length) return;
    const next = { ...picked };
    const nextDraft = {};
    for (const label of sel) {
      const rows = rowsFor(label).map((r) => ({ ...r }));
      const { precision: _old, ...first } = rows[0] || {};
      const dropEnd = first.end && first.end < bulk.start;
      if (dropEnd) { delete first.end; delete first.end_precision; }
      rows[0] = { ...first, start: bulk.start, ...(bulk.precision === "year" ? { precision: "year" } : {}) };
      nextDraft[label] = rows;
      next[label] = withPeriods(label, clean(rows));
    }
    setDraft((d) => ({ ...d, ...nextDraft }));
    onChange(Object.values(next));
    exitMulti();
  }

  function toggle(label) {
    const next = { ...picked };
    if (label in next) {
      delete next[label];
      setDraft(({ [label]: _drop, ...rest }) => rest);
    } else {
      next[label] = { name: label };
      setDraft((d) => ({ ...d, [label]: [{ start: "" }] }));
    }
    onChange(Object.values(next));
  }

  function setPeriods(label, rows) {
    setDraft((d) => ({ ...d, [label]: rows }));
    onChange(Object.values({ ...picked, [label]: withPeriods(label, clean(rows)) }));
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
         onClick={onClose}>
      <div className="neon-frame max-h-[85vh] w-full max-w-md overflow-y-auto p-5"
           onClick={(e) => e.stopPropagation()}>
        <div className="mb-1 flex items-center justify-between">
          <h3 className="font-display text-lg font-extrabold">{personaLabel} skills</h3>
          <button aria-label="Close" onClick={onClose} className="rounded-lg p-1 text-white/50 hover:bg-white/10 hover:text-white">
            <X size={16} />
          </button>
        </div>
        <p className="mb-4 text-[11px] text-white/60">
          Pick what you actually do, then say when. Experience is the time you <em>served</em> — if you stopped,
          add the end date and the years you were away don't count. Picked it back up? Add another stretch.
        </p>

        <div className="sticky top-0 z-10 -mx-1 mb-3 rounded-lg border border-white/10 bg-black/80 p-2 backdrop-blur">
          {!multi ? (
            <button onClick={() => setMulti(true)} className="text-[11px] text-mcz-cyan hover:brightness-125">
              ☑ Select several — set one start for all of them
            </button>
          ) : (
            <div className="space-y-1.5">
              <p className="text-[11px] text-white/70">
                Tap the skills that share a start. {sel.length ? `${sel.length} selected.` : "None selected yet."}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] text-white/55">Started</span>
                <SkillDateInput start={bulk.start} precision={bulk.precision} max={today}
                  onChange={(v, prec) => setBulk({ start: v, precision: prec })}
                  label="Started (all selected)"
                  inputClass="rounded border border-white/10 bg-black/40 px-2 py-1 text-[10px] text-white/70 outline-none" />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button disabled={!bulk.start || !sel.length} onClick={applyBulk}
                  className="re-btn !w-auto px-3 py-1 text-[11px] disabled:opacity-40">
                  Apply to {sel.length || "…"} skill{sel.length === 1 ? "" : "s"}
                </button>
                <button onClick={() => setSel(sel.length === allLabels.length ? [] : allLabels)}
                  className="text-[10px] text-white/55 hover:text-white">
                  {sel.length === allLabels.length ? "Clear selection" : "Select all"}
                </button>
                <button onClick={exitMulti} className="text-[10px] text-white/55 hover:text-white">Cancel</button>
              </div>
              <p className="text-[10px] text-white/45">
                Free, and nothing is lost: only each skill's first start changes. Unpicked skills you select get picked.
              </p>
            </div>
          )}
        </div>

        {Object.entries(cats).map(([cat, entries]) => (
          <div key={cat} className="mb-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-mcz-ember">{cat}</p>
            <div className="space-y-1.5">
              {Object.entries(entries).map(([key, label]) => {
                const on = label in picked;
                const rows = on ? rowsFor(label) : [];
                const total = on ? skillYears(picked[label]) : null;
                const act = on ? skillActivity(picked[label]) : null;
                return (
                  <div key={key}>
                    <button onClick={() => (multi ? toggleSel(label) : toggle(label))}
                      aria-pressed={multi ? sel.includes(label) : undefined}
                      className={`w-full rounded-lg border px-3 py-1.5 text-left text-xs transition ${
                        multi && sel.includes(label) ? "border-mcz-cyan bg-mcz-cyan/10 text-white"
                        : on ? "border-mcz-gold/70 bg-mcz-gold/10 text-white"
                           : "border-white/10 bg-black/30 text-white/60 hover:bg-white/5"}`}>
                      {multi && <span className="mr-1.5">{sel.includes(label) ? "☑" : "☐"}</span>}
                      {on && <Check size={11} className="mr-1 inline text-mcz-gold" />}{label}
                    </button>

                    {on && (
                      <div className="mt-1 space-y-1 pl-3">
                        {rows.map((pr, i) => (
                          <div key={i} className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] text-white/55">{i === 0 ? "Started" : "Again"}</span>
                            <SkillDateInput start={pr.start || ""} precision={pr.precision || ""} max={today}
                              onChange={(v, prec) => setPeriods(label, rows.map((r, j) => {
                                if (j !== i) return r;
                                const { precision: _old, ...rest } = r;
                                return { ...rest, start: v, ...(prec === "year" ? { precision: "year" } : {}) };
                              }))}
                              label={`Started ${label}`}
                              inputClass="rounded border border-white/10 bg-black/40 px-2 py-1 text-[10px] text-white/70 outline-none" />
                            {pr.end ? (
                              <>
                                <span className="text-[10px] text-white/55">until</span>
                                {/* A full date, or just the year they stopped. */}
                                <SkillDateInput end start={pr.end} precision={pr.end_precision || ""} max={today} min={pr.start || undefined}
                                  minYear={Number(String(pr.start || "").slice(0, 4)) || 1900}
                                  onChange={(v, prec) => setPeriods(label, rows.map((r, j) => {
                                    if (j !== i) return r;
                                    const { end_precision: _old, ...rest } = r;
                                    return { ...rest, end: v, ...(prec === "year" ? { end_precision: "year" } : {}) };
                                  }))}
                                  label={`Stopped ${label}`}
                                  inputClass="rounded border border-white/10 bg-black/40 px-2 py-1 text-[10px] text-white/70 outline-none" />
                                <button title="Still doing it"
                                  onClick={() => setPeriods(label, rows.map((r, j) => j === i ? { start: r.start, ...(r.precision === "year" ? { precision: "year" } : {}) } : r))}
                                  className="text-[10px] text-white/50 hover:text-mcz-cyan">still going</button>
                              </>
                            ) : (
                              <button
                                onClick={() => setPeriods(label, rows.map((r, j) => j === i ? { ...r, end: today } : r))}
                                className="text-[10px] text-white/50 hover:text-mcz-ember">
                                I stopped
                              </button>
                            )}
                            {rows.length > 1 && (
                              <button title="Remove this stretch"
                                onClick={() => setPeriods(label, rows.filter((_, j) => j !== i))}
                                className="text-[10px] text-mcz-ember/60 hover:text-mcz-ember">×</button>
                            )}
                          </div>
                        ))}

                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          {rows.every((r) => r.end) && rows.some((r) => r.start) && (
                            <button onClick={() => setPeriods(label, [...rows, { start: "" }])}
                              className="text-[10px] text-mcz-cyan hover:brightness-125">+ picked it back up</button>
                          )}
                          {total != null && (
                            <span className="text-[10px] text-mcz-cyan">
                              {hasYearOnlyDates(picked[label]) ? "about " : ""}{total} yr{total === 1 ? "" : "s"} total
                              {act?.active
                                ? <span className="text-emerald-300"> · active</span>
                                : act?.lastPlayed && <span className="text-white/50"> · last played {act.lastPlayed.slice(0, 4)}</span>}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        <button className="re-btn !w-auto px-5" onClick={onClose}>Done</button>
      </div>
    </div>
  );
}

// Bio, interests and pet peeves — for ONE persona, not the account-level bio
// above. A "Session bassist, night owl" GhostWriter and a "Loud, opinionated"
// Manager are different roles a member plays, and one shared bio line would
// flatten them into a single voice. Declared, never scored — the same reason
// PersonalitieZ is a declaration and not a quiz result.
function FlavorModal({ personaKey, personaLabel, persona, onChange, onClose }) {
  const [bio, setBio] = useState(persona.bio || "");
  const [interests, setInterests] = useState((persona.interests || []).join(", "));
  const [petPeeves, setPetPeeves] = useState((persona.pet_peeves || []).join(", "));
  const [brands, setBrands] = useState(persona.declared_brands || []);
  const [strengths, setStrengths] = useState(persona.declared_strengths || []);

  function save() {
    onChange({
      bio: bio.trim(),
      interests: interests.split(",").map((s) => s.trim()).filter(Boolean),
      pet_peeves: petPeeves.split(",").map((s) => s.trim()).filter(Boolean),
      declared_brands: brands,
      declared_strengths: strengths,
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
         onClick={onClose}>
      <div className="neon-frame max-h-[85vh] w-full max-w-md overflow-y-auto p-5"
           onClick={(e) => e.stopPropagation()}>
        <div className="mb-1 flex items-center justify-between">
          <h3 className="font-display text-lg font-extrabold">{personaLabel} — bio &amp; interests</h3>
          <button aria-label="Close" onClick={onClose} className="rounded-lg p-1 text-white/50 hover:bg-white/10 hover:text-white">
            <X size={16} />
          </button>
        </div>
        <p className="mb-4 text-[11px] text-white/60">
          What you say about THIS role — separate from your account bio above.
          Nothing here is scored. A suggestion is only kept if you accept it.
        </p>

        <label className="mb-3 block">
          <span className="mb-1 block text-[10px] uppercase tracking-widest text-white/55">Bio</span>
          <textarea className="neon-input min-h-[80px] w-full text-sm" maxLength={500}
                    value={bio} onChange={(e) => setBio(e.target.value)}
                    placeholder="A couple sentences about this role." />
        </label>
        <label className="mb-3 block">
          <span className="mb-1 block text-[10px] uppercase tracking-widest text-white/55">
            Interests <span className="normal-case text-white/30">(comma-separated)</span>
          </span>
          <input className="neon-input w-full text-sm" value={interests}
                 onChange={(e) => setInterests(e.target.value)}
                 placeholder="vinyl, analog synths, late-night sessions" />
        </label>
        <InterestPicker
          persona={{ key: personaKey, name: personaLabel, skills: persona.skills || [] }}
          interests={interests.split(",").map((s) => s.trim()).filter(Boolean)}
          setInterests={(list) => setInterests(list.join(", "))}
          brands={brands} setBrands={setBrands}
          strengths={strengths} setStrengths={setStrengths}
        />
        <label className="mb-4 block">
          <span className="mb-1 block text-[10px] uppercase tracking-widest text-white/55">
            Pet peeves <span className="normal-case text-white/30">(comma-separated)</span>
          </span>
          <input className="neon-input w-full text-sm" value={petPeeves}
                 onChange={(e) => setPetPeeves(e.target.value)}
                 placeholder="late gear, off-tempo clicks" />
        </label>

        <button className="re-btn !w-auto px-5" onClick={save}>Save</button>
      </div>
    </div>
  );
}

// Profile picture — view what you have, pick a new one, preview it, save.
// The picture lives on the economy profile (/api/economy/profile/), not on
// /api/auth/me/, so this reads its own copy rather than threading it through.
// The cap comes from the server (`avatar_max_mb`), which is the same number
// ProfileAvatarView refuses on. It was `const AVATAR_MAX_MB = 8` here — a
// second copy of a real server limit, and the copy that would not move when
// the real one did.
const AVATAR_MAX_MB_FALLBACK = 8;

function AvatarCard() {
  // The cap the server actually refuses on, rather than a copy of it.
  const { avatarMaxMb: avatarCap } = useTierLadder();
  const [url, setUrl] = useState(null);       // what's saved on the server
  const [preview, setPreview] = useState(""); // local object URL, pre-save
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const input = useRef(null);

  useEffect(() => {
    api("/api/economy/profile/").then((d) => { setUrl(d?.avatar || null); setMyAvatar(d?.avatar || null); }).catch(() => {});
  }, []);

  // Revoke the object URL when it changes or the card unmounts, or every pick
  // leaks a blob for the life of the page.
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function pick(e) {
    const f = e.target.files?.[0];
    e.target.value = ""; // let the same file be re-picked after a cancel
    if (!f) return;
    setMsg("");
    if (!f.type.startsWith("image/")) return setMsg("That file isn't an image. Use a JPG, PNG, WebP or GIF.");
    const capMb = avatarCap ?? AVATAR_MAX_MB_FALLBACK;
    if (f.size > capMb * 1024 * 1024) return setMsg(`That image is too big — keep it under ${capMb}MB.`);
    // On Android a picked file can be a handle to something that is not on the phone yet (Google Photos,
    // a cloud copy) or that the browser may not read again later. The preview can look fine and the
    // upload then dies as a bare "Failed to fetch" with nothing sent. Read the bytes NOW, while the
    // member is looking, and upload that copy — a failure here says what to do about it.
    let stable;
    try {
      stable = new File([await f.arrayBuffer()], f.name || "avatar", { type: f.type, lastModified: Date.now() });
    } catch {
      return setMsg("Couldn't read that photo from your phone. If it's in Google Photos or the cloud, download it to the phone first, or pick a different one.");
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(stable);
    setPreview(URL.createObjectURL(stable));
  }

  function discard() {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(""); setFile(null); setMsg("");
  }

  async function save() {
    if (!file) return;
    setBusy(true); setMsg("");
    try {
      const body = new FormData();
      body.append("avatar", file);
      const d = await api("/api/economy/profile/avatar/", { method: "POST", body });
      setUrl(d?.avatar || null);
      setMyAvatar(d?.avatar || null);
      discard();
      setMsg("Profile picture saved.");
    } catch (e) {
      // A browser reports a connection that never reached the server as "Failed to fetch" — say what it means.
      setMsg(/failed to fetch|networkerror|load failed/i.test(e?.message || "")
        ? "Couldn't reach the server to save that picture — nothing was changed. Check your connection and press Save again."
        : (e.message || "Couldn't save that picture."));
    }
    finally { setBusy(false); }
  }

  async function remove() {
    if (!window.confirm("Remove your profile picture?")) return;
    setBusy(true); setMsg("");
    try {
      const d = await api("/api/economy/profile/avatar/", { method: "DELETE" });
      setUrl(d?.avatar || null);
      setMyAvatar(d?.avatar || null);
      discard();
      setMsg("Picture removed.");
    } catch (e) { setMsg(e.message || "Couldn't remove it."); }
    finally { setBusy(false); }
  }

  const shown = preview || url;
  return (
    <div className="neon-frame space-y-3 p-4">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/60">
        <ImageIcon size={13} className="text-mcz-ember" /> Profile picture
      </p>
      <div className="flex items-center gap-4">
        {shown ? (
          <img src={shown} alt="Your profile picture"
               className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon" />
        ) : (
          <IconImg link={false} icon="personaz.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl opacity-60" />
        )}
        <div className="flex-1 space-y-2">
          <p className="text-[11px] text-white/60">
            {preview ? "Preview — not saved yet."
                     : url ? "This is what other members see."
                           : "No picture yet — you're showing the default PersonaZ art."}
          </p>
          <div className="flex flex-wrap gap-2">
            <input ref={input} type="file" accept="image/*" onChange={pick} className="hidden" />
            <button className="re-btn !w-auto px-4" onClick={() => input.current?.click()} disabled={busy}>
              <Upload size={14} /> {shown ? "Change" : "Choose"}
            </button>
            {!preview && (
              <button className="re-btn !w-auto px-3" onClick={() => goToSpot("filez", "filez-list")} disabled={busy}
                      title="Pick an image you've already uploaded">
                From FileZ
              </button>
            )}
            {preview && (
              <>
                <button className="neon-btn-primary !w-auto px-4" onClick={save} disabled={busy}>
                  {busy ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />} Save
                </button>
                <button className="re-btn !w-auto px-3" onClick={discard} disabled={busy}>Cancel</button>
              </>
            )}
            {url && !preview && (
              <button className="re-btn !w-auto px-3 !text-mcz-ember" onClick={remove} disabled={busy}>
                <Trash2 size={14} /> Remove
              </button>
            )}
          </div>
        </div>
      </div>
      {msg && <p className="text-[11px] text-mcz-gold">{msg}</p>}
    </div>
  );
}


export default function ProfileZ({ onViewProfile, onMessage }) {
  const { openTransactions } = useTransactionModal();
  const [me, setMe] = useState(null);
  const [sel, setSel] = useState([]);
  const [birthday, setBirthday] = useState("");
  const [nats, setNats] = useState(() => loadSocial().profile?.nationalities || []);
  const [subs, setSubs] = useState({});        // SubstanceZ: {key: "rarely"|"sometimes"|"often"|"daily"|"yes"}
  const subScale = useSubstanceScale();
  const [sober, setSober] = useState(false);   // sober BY CHOICE — a claim, not a blank
  // PersonalitieZ, as the server stores it: a 4-slot code with "-" for an
  // axis not answered. Kept as the code rather than four pieces of state so
  // what this screen holds is exactly what the column holds.
  const [personality, setPersonality] = useState("");
  // A PersonalitieZ tap saves itself. The saves are chained so a quick run of taps lands in the order tapped.
  const [personalitySaved, setPersonalitySaved] = useState("");
  const personalityQueue = useRef(Promise.resolve());
  function pickPersonality(code) {
    setPersonality(code);
    setPersonalitySaved("Saving…");
    personalityQueue.current = personalityQueue.current
      .then(() => api("/api/economy/profile/", { method: "POST", body: { personality: code } }))
      .then(() => setPersonalitySaved("Saved ✓"))
      .catch((e) => setPersonalitySaved(e.message || "Not saved. Tap Save below."));
  }
  // ReligionZ — one declared branch (the leaf key, e.g. "catholic"), or ""
  // for "hasn't said". Same shape as personality: what this screen holds is
  // exactly what the column holds.
  const [religion, setReligion] = useState("");
  // PoliticZ — one declared stance, or ""; private until the member shows it (backend politicz.py)
  const [politics, setPolitics] = useState("");
  // LanguageZ — {lang_key: "beginner"|"intermediate"|"fluent"}. Same shape
  // SubstanceZ already holds for "what, and how often".
  const [languages, setLanguages] = useState({});
  // Popular-site fields (pronouns, headline, genres…), one object, one save.
  const PF_KEYS = ["gender", "pronouns", "headline", "status", "genres", "influences", "gear", "inventory", "label", "timezone", "pinned_post_id", "cover_url"];
  const [pf, setPf] = useState(null);
  const [partners, setPartners] = useState([]); // PreferenceZ keys
  const [saved, setSaved] = useState(false);    // true briefly after a real save
  const [ref, setRef] = useState(null);
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // Chosen PersonaZ artwork, and which persona's icon picker is open.
  const [icons, setIcons] = useState(loadPersonaIcons);
  // The PUBLIC SoundCloud client id, from the same open endpoint the login
  // buttons read. Never a build-time copy — that is how a client id ends up
  // stale in one place and right in another.
  const [scClientId, setScClientId] = useState("");
  // The audiences a profile field may name, this member's own custom groups
  // included. Served, never built here.
  const { audiences } = useTierLadder();
  const [pickingIcon, setPickingIcon] = useState(null);
  const [pickingSkills, setPickingSkills] = useState(null); // persona key
  const [pickingFlavor, setPickingFlavor] = useState(null); // persona key
  const [natQuery, setNatQuery] = useState("");
  const [bio, setBio] = useState("");
  // What you wear: the badges you show and the title you picked out of them.
  const [worn, setWorn] = useState({ badges: [], title: "", hidden: 0 });
  const [skillProof, setSkillProof] = useState(null);
  // Handle editing (Premium only)
  const [handleEdit, setHandleEdit] = useState("");
  const [handleAvailable, setHandleAvailable] = useState(null);
  const [handleChecking, setHandleChecking] = useState(false);
  const [handleMsg, setHandleMsg] = useState("");
  const cl = useCharLimit();
  const premium = isPremiumTier(me?.tier);
  // Matches by PREFIX, not substring: typing "i" should give Irish, Italian,
  // Indian — not every name with an i buried in it. Word starts count too, so
  // "rican" still finds Puerto Rican and "islander" finds Pacific Islander;
  // whole-name matches sort above word matches so the obvious answer leads.
  // Selected entries are always kept — a filter that hides your own choices
  // makes them look lost and invites picking the same heritage twice.
  const natMatches = (() => {
    const q = natQuery.trim().toLowerCase();
    if (!q) return NATIONALITIES;
    const rank = ([, name]) => {
      const n = name.toLowerCase();
      if (n.startsWith(q)) return 0;                                   // Irish
      if (n.split(/[^a-zà-ÿ]+/).some((w) => w.startsWith(q))) return 1; // Puerto Rican
      return nats.includes(name) ? 2 : 3;                              // kept / dropped
    };
    return NATIONALITIES.filter((row) => rank(row) < 3)
                        .sort((a, b) => rank(a) - rank(b));
  })();

  async function deleteAccount() {
    if (!window.confirm(
      "Permanently delete your account and ALL your data? This cannot be undone.\n\n" +
      `Your posts, uploads and journal entries are deleted, and so is everything in your wallet: ` +
      `${SPINAZ} SpinaZ, ${ENERGY} Energy, ${PROMPTZ} PromptZ, ${XP} XP and any ${MONEY} cash balance. ` +
      `Money is not paid out or refunded when the account is deleted, so withdraw it first.\n\n` +
      "Any Premium, StatZ or auto top-up billing is cancelled at Stripe first, with no refund of the " +
      "paid period. If that can't be done, nothing is deleted.")) return;
    setDeleting(true);
    try {
      await api("/api/auth/me/", { method: "DELETE" });
      tokenStore.clear();
      window.location.href = "/login";
    } catch (e) {
      setMsg(e.message || "Couldn't delete account.");
      setDeleting(false);
    }
  }

  useEffect(() => {
    api("/api/auth/oauth-config/", { auth: false })
      .then((c) => setScClientId(c?.soundcloud || ""))
      .catch(() => {});
  }, []);

  const [loadErr, setLoadErr] = useState("");
  useEffect(() => {
    api("/api/auth/me/").then((d) => {
      setMe(d); setBirthday(d.birthday || "");
      // The server may hold an old or damaged form; personaShape.js reads every one of them.
      setSel(personaList(d.personas).map((x) => (
                                { key: x.key, name: x.name, skills: x.skills, start: x.start, precision: x.precision,
                                  genres: x.genres || [], bio: x.bio || "", interests: x.interests || [], pet_peeves: x.pet_peeves || [],
                                  declared_brands: x.declared_brands || [], declared_strengths: x.declared_strengths || [] })));
      if (Array.isArray(d.nationalities) && d.nationalities.length) setNats(d.nationalities);
    }).catch((e) => setLoadErr(e.message || "Your profile didn't load."));
    api("/api/auth/referrals/").then(setRef).catch(() => {});
    api("/api/economy/profile/").then((d) => {
      // The badges you wear, and the title you picked — straight off the
      // profile payload, so the header is right on first paint. The BadgeZ
      // panel below takes over from here and keeps it live.
      setWorn({ badges: d?.badges, title: d?.badge_title, hidden: d?.badges_hidden || 0});
      setSkillProof(d?.skill_ratings);
      setBio(d?.bio || "");
      // Older saves are a bare list of keys with no frequency. Read them as
      // declared-but-unspecified rather than inventing a frequency for someone.
      setSubs(Array.isArray(d?.substances)
        ? Object.fromEntries(d.substances.map((k) => [k, "yes"]))
        : (d?.substances || {}));
      setSober(!!d?.sober);
      setPersonality(d?.personality || "");
      setReligion(d?.religion || "");
      setPolitics(d?.politics || "");
      setLanguages(d?.languages && typeof d.languages === "object" ? d.languages : {});
      setPartners(Array.isArray(d?.attracted_to) ? d.attracted_to : []);
      const got = Object.fromEntries(PF_KEYS.map((k) => [k, d?.[k] ?? (["genres", "influences", "gear", "inventory"].includes(k) ? [] : "")]));
      got.pinned_post_id = d?.pinned_post?.id ?? d?.pinned_post_id ?? null;
      if (!got.timezone) got.timezone = deviceTimezone();
      setPf(got);
    }).catch(() => {});
  }, []);

  const refLink = ref ? `${window.location.origin}/register?ref=${encodeURIComponent(ref.code)}` : "";
  function copyRef() {
    if (!refLink) return;
    navigator.clipboard?.writeText(refLink).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }).catch(() => {});
  }

  const hasPersona = (key) => sel.some((x) => x.key === key);
  function toggle(key, label) {
    setSel((cur) => cur.some((x) => x.key === key)
      ? cur.filter((x) => x.key !== key)
      : [...cur, { key, name: label, skills: [] }]);
  }
  const skillsOf = (key) => (sel.find((x) => x.key === key)?.skills) || [];
  function setSkills(key, skills) {
    setSel((cur) => cur.map((x) => (x.key === key ? { ...x, skills } : x)));
  }
  const personaOf = (key) => sel.find((x) => x.key === key) || {};
  function setFlavor(key, flavor) {
    setSel((cur) => cur.map((x) => (x.key === key ? { ...x, ...flavor } : x)));
  }

  function toggleNat(name) {
    setNats((s) => (s.includes(name) ? s.filter((n) => n !== name) : [...s, name]));
  }

  async function save() {
    setBusy(true); setMsg(""); setSaved(false);
    // Mirror the public profile into the shared social store so SocialiZeZ
    // can surface & heritage-filter this user immediately.
    saveSocial({
      ...loadSocial(),
      profile: {
        // The NAME, not the persona object. sel[0] is {key, name, skills};
        // storing it whole put an object where SocialiZeZ renders a
        // string, and React refuses to render an object as a child — the
        // whole tab died with "Objects are not valid as a React child".
        user: me?.username, persona: sel[0]?.name || sel[0]?.key || "Creator",
        icon: "personaz.png", nationalities: nats,
      },
    });
    try {
      // Two writes: identity fields on the account, metrics on the searchable
      // economy profile. Both must land before this reports success.
      const d = await api("/api/auth/me/", {
        method: "PATCH",
        body: { personas: sel, birthday: birthday || null, nationalities: nats },
      });
      await api("/api/economy/profile/", {
        method: "POST",
        body: { bio, substances: sober ? {} : subs, sober, attracted_to: partners,
                nationalities: nats, personality, religion, politics, languages, ...(pf || {}) },
      });
      setMe(d);
      setSaved(true);
      playSound("saved");
      setMsg("Saved. Your bio, PersonaZ, ZodiacZ, NationalitieZ, SubstanceZ, PreferenceZ, PersonalitieZ, ReligionZ, LanguageZ and music details are live.");
      setTimeout(() => setSaved(false), 4000);
    } catch (e) {
      // Previously this swallowed every failure and answered "Saved locally",
      // so a profile that never reached the server looked saved.
      setMsg(e.message || "Couldn't save your profile — nothing was changed.");
    } finally { setBusy(false); }
  }

  if (!me) return <LoadGate error={loadErr} what="your profile" onRetry={() => window.location.reload()} />;

  return (
    <div className="space-y-6">
      <StartChecklist refresh={`${saved}${personalitySaved}`} />
      <CreatorProfile username={me?.username} worn={worn} visibility={me?.visibility} audiences={audiences} />

      <header className="flex items-center gap-4">
        <IconImg link={false} icon="personaz.png" alt="ProfileZ" className="h-16 w-16 rounded-2xl shadow-neon" />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-3xl font-extrabold" style={{ color: "#ffcf3f" }}>{me.username}</h2>
            {/* Your own link, on your own profile, in plain sight. This is the
                one people actually need — it is what you paste into a bio or
                send to a venue, and reading it out of the URL bar of a page
                you have to navigate to first is why nobody had it. */}
            <CopyLink username={me.username} />
          </div>
          <p className="flex flex-wrap gap-2 pt-1 text-sm">
            {/* Your own tier, on your own identity page — even more relevant
                here than the top bar's copy of this same pill, which already
                opens MembershipZ. */}
            <button type="button" onClick={() => goToTab("membershipz")}
                    className="pill uppercase !text-mcz-cyan cursor-pointer hover:!border-mcz-cyan/70 hover:!bg-mcz-cyan/10 transition active:scale-95">
              {me.tier} tier
            </button>
            {/* The sign is set right here on this page; what it's WORTH lives
                in the SignBonus panel further down (spotlight("birthday")
                already lands there for the "no birthday" case below). */}
            {me.zodiac && (
              <button type="button" onClick={() => openHoroscope(me.zodiac)} title={`Today's ${me.zodiac} horoscope`}
                      className="pill cursor-pointer hover:!border-mcz-gold/60 hover:!text-mcz-gold transition active:scale-95">
                {ZODIAC_EMOJI[me.zodiac]} {me.zodiac}
              </button>
            )}
            {me.zodiac_cn && (
              <button type="button" onClick={() => spotlight("birthday")}
                      title={me.zodiac_cn.approximate
                        ? "Worked out from your birth year — that year's lunar new year date isn't in our table, so if you were born in January or early February this may be the neighbouring animal."
                        : `Year of the ${me.zodiac_cn.animal}`}
                      className="pill cursor-pointer hover:!border-white/30 hover:!bg-white/10 transition active:scale-95">
                {CN_ZODIAC_EMOJI[me.zodiac_cn.animal] || me.zodiac_cn.emoji} {me.zodiac_cn.animal}
                {/* Said, not hidden: a sign somebody is told is theirs,
                    wrongly, is worse than one the app admits it is unsure of. */}
                {me.zodiac_cn.approximate && <span className="ml-1 text-white/30">?</span>}
              </button>
            )}
            {/* Same figures CommunityBar shows in the top bar, already wired
                to open their LogZ history there — this header had the
                identical numbers sitting inert. */}
            <button type="button" onClick={() => openTransactions({ emoji: "⚡", label: "Energy", key: "energy" })}
                    className="pill !text-mcz-gold cursor-pointer hover:!border-mcz-gold/70 hover:!bg-mcz-gold/10 transition active:scale-95">
              <Zap size={11} className="inline" /> {me.energy} Energy
            </button>
            <button type="button" onClick={() => openTransactions({ emoji: SPINAZ, label: "SpinaZ", key: "spinaz" })}
                    className="pill !text-mcz-pink cursor-pointer hover:!border-mcz-pink/70 hover:!bg-mcz-pink/10 transition active:scale-95">
              {SPINAZ} {me.spinaz} SpinaZ
            </button>
          </p>
          {/* Worn, not filed away. The medals sit on the card the room sees,
              and tapping one drops you at the panel that switches it. */}
          <BadgeWear badges={worn.badges} title={worn.title} className="pt-1.5"
                     onOpen={() => spotlight("badgez")} />
        </div>
      </header>
      {/* What each worn badge DOES, on the page — no hover, no tap needed (Corey).
          Tapping a row shows everybody else wearing it. */}
      <SkillProof skills={skillProof} mine />
      <BadgeWearList badges={worn.badges} mine />

      {/* BadgeZ — the medal, and the effect it actually carries. It reports
          what you wear back up, so the header medals follow the switches
          here without waiting for a reload. */}
      <BadgeZ onWear={setWorn} />
      {worn.hidden > 0 && (
        <p className="-mt-4 text-[11px] text-white/50">
          {worn.hidden === 1 ? "One badge is" : `${worn.hidden} badges are`} hidden —
          you keep the effect either way, the room just doesn't see it.
        </p>
      )}

      <div data-tour="avatar"><AvatarCard /></div>

      <VoiceCard />

      {!HIDE_SENSITIVE() && <ProfileChecklist />}
      {!HIDE_SENSITIVE() && <Verify18Card />}
      <TwoFactorCard />
      {!HIDE_SENSITIVE() && <HealthNote where="profile" />}
      <SupportInbox />

      {/* HandleZ — customize your profile handle/username (Premium only) */}
      {premium && (
        <div className="neon-frame space-y-3 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/60">
            <span className="text-mcz-cyan">Handle</span>
          </p>
          <p className="text-sm text-white/60">Your current handle: <span className="font-semibold text-white">{me.username}</span></p>
          <input
            type="text"
            placeholder="New handle (3-20 chars, letters/numbers/underscore)"
            value={handleEdit}
            onChange={(e) => {
              const v = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20);
              setHandleEdit(v);
              // Real-time availability check
              if (v.length >= 3 && v !== me.username) {
                setHandleChecking(true);
                api(`/api/auth/check-username/?username=${encodeURIComponent(v)}`)
                  .then((r) => {
                    setHandleAvailable(r.available);
                    setHandleMsg(r.reason || (r.available ? "✓ Available!" : ""));
                  })
                  .catch(() => setHandleMsg(""))
                  .finally(() => setHandleChecking(false));
              } else if (v === me.username) {
                setHandleAvailable(false);
                setHandleMsg("This is already your handle");
              } else {
                setHandleAvailable(null);
                setHandleMsg("");
              }
            }}
            className="neon-input text-sm"
          />
          {handleChecking && <p className="text-xs text-mcz-gold">Checking...</p>}
          {handleMsg && (
            <p className={`text-xs ${handleAvailable ? "text-emerald-300" : "text-mcz-ember"}`}>
              {handleMsg}
            </p>
          )}
          <button
            className="neon-btn-primary !py-2 !text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!handleAvailable || handleChecking}
            onClick={async () => {
              setHandleMsg("");
              try {
                await api("/api/auth/me/", { method: "PATCH", body: { username: handleEdit } });
                setHandleEdit("");
                setHandleAvailable(null);
                setHandleMsg("Handle updated!");
                setTimeout(() => setHandleMsg(""), 2000);
                // Reload to update all references to username
                window.location.reload();
              } catch (e) {
                setHandleMsg(e.message || "Couldn't update handle.");
              }
            }}
          >
            Update Handle
          </button>
        </div>
      )}

      {/* ReferZ — invite links + referred members.
          `referral-code` is the anchor EarnZ has been linking to since it
          shipped — and it never existed, so "Take me there" dropped people at
          the top of ProfileZ to hunt for the invite box. QuestZ needed the same
          anchor, so it is one anchor serving both rather than a second name
          for the same control. */}
      <div className="neon-frame space-y-3 p-4" data-tour="referral-code">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/60">
          <Gift size={13} className="text-mcz-ember" /> ReferZ
          <span className="ml-auto flex items-center gap-1 text-mcz-pink">
            +{ref?.reward_per_join ?? 300} {SPINAZ} / legit join
          </span>
        </p>
        <p className="text-[11px] text-white/55">Share your link. You earn SpinaZ every time someone new joins with it.</p>
        <div className="flex items-center gap-2">
          <input
            readOnly
            value={refLink || "Loading your link…"}
            onFocus={(e) => e.target.select()}
            className="w-full rounded-lg border border-white/[0.08] bg-black/40 px-3 py-2 text-xs text-white/80 outline-none"
          />
          <button className="re-btn !w-auto px-3" onClick={copyRef} disabled={!refLink}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="pill"><Users size={11} className="inline" /> {ref?.count ?? 0} referred</span>
          <span className="pill !text-mcz-pink">{SPINAZ} {ref?.spinaz_earned ?? 0} earned</span>
        </div>
        {ref?.members?.length > 0 && (
          <div className="space-y-1 border-t border-white/[0.06] pt-2">
            {ref.members.map((m) => (
              <div key={m.username} className="flex items-center justify-between rounded bg-white/[0.03] px-2 py-1.5">
                <div>
                  <MemberName username={m.username} className="text-sm" />
                  <p className="text-[11px] text-white/55">
                    {new Date(m.joined).toLocaleDateString()} · +{m.reward} {SPINAZ}
                  </p>
                </div>
                <div className="flex gap-1">
                  {onViewProfile && <button onClick={() => onViewProfile(m.username)} title="View profile" className="rounded p-1 text-white/50 hover:bg-white/10 hover:text-white transition"><Eye size={13} /></button>}
                  {onMessage && <button onClick={() => onMessage(m.username)} title="Message" className="rounded p-1 text-white/50 hover:bg-white/10 hover:text-white transition"><Mail size={13} /></button>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div data-tour="what-i-need"><WhatINeed /><BooksAbout about="seeking" /></div>

      <StatsZSummary />

      <div className="neon-frame space-y-2 p-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-white/60">ZodiacZ — birthday</p>
        <input data-tour="birthday" type="date" className="neon-input !w-auto" value={birthday || ""} onChange={(e) => setBirthday(e.target.value)} />
        <p className="text-xs text-white/55">Your sign auto-detects from your birthday. Only the sign shows publicly.</p>
        <BooksAbout about="sign" />

        {/* The bonus sits under the field that decides it. The sign is set
            here, so this is where somebody finds out what it's worth — and
            they find out BEFORE going and doing the thing, which is the whole
            of the rule. */}
        <div className="border-t border-white/10 pt-3">
          <SignBonus onOpenBirthday={() => spotlight("birthday")} />
        </div>

        {/* A link you can make and never unmake is one a mistake is permanent
            in — and the mistake here signs you into the wrong account forever,
            because a known provider_uid wins before any other check. */}
        <div className="border-t border-white/10 pt-3" data-tour="connections">
          <ConnectionZ connections={me?.connections} onChange={setMe} />
        </div>

        {/* Set per field, because "public" is not one decision. Somebody can
            want their first name found and their birthday not. */}
        <div className="border-t border-white/10 pt-3" data-tour="visibility">
          <VisibilitieZ visibility={me?.visibility} audiences={audiences} onChange={setMe} />
        </div>
        <div data-tour="reach-gates"><ReachGates /></div>

        {/* The portfolio: the links that say who you are. They have been shown on
            the profile and the widget board all along, and nothing mounted could
            make one. */}
        <div className="border-t border-white/10 pt-3" data-tour="portfolio-links">
          <PortfolioLinks />
          <GlowColor />
        </div>
        {/* Opt-in, approximate, adults only — the server has read it for distance gates for a
            long time and nothing let a member turn it on. */}
        <div className="border-t border-white/10 pt-3" hidden={HIDE_SENSITIVE()}>
          <LocationShare initial={!!me.shares_location} />
        </div>
        {/* What they play, wear and work with — rated by members piece by piece and in total. */}
        <div className="border-t border-white/10 pt-3">
          <InventoryZ />
        </div>
        {/* Who keeps coming back to your work. */}
        <div className="border-t border-white/10 pt-3">
          {/* Where you stand on ThuroZ and SeXi, in the server's own words: the count first, then the bar. */}
          <MyClassZ />
          <MyRequirementZ className="mt-3" />
          <SuperfanZ />
        </div>
        <div className="border-t border-white/10 pt-3">
          <Gallery username={me?.username} mine />
        </div>

        {/* Sits with the sign-ins above it: importing a catalogue is the same
            SoundCloud authorisation, spent on a track list instead of a
            login. */}
        <div className="border-t border-white/10 pt-3" data-tour="sc-import">
          <SoundCloudImport clientId={scClientId} />
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-white/60">
          Your PersonaZ — pick every role you play ({sel.length} selected)
        </p>
        <div data-tour="personas" className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {PERSONAS.map(([key, label, icon]) => {
            const shown = personaIcon(key, icon, icons);
            const hasVariants = (PERSONA_ICON_VARIANTS[key] || []).length > 1;
            return (
              <div key={key} className="relative">
                <button onClick={() => toggle(key, label)}
                  className={`flex w-full flex-col items-center gap-2 rounded-2xl border p-3 transition ${
                    hasPersona(key)
                      ? "border-mcz-gold/70 bg-mcz-gold/10 shadow-neon"
                      : "border-white/10 bg-black/30 hover:bg-white/5"
                  }`}>
                  <span className="relative">
                    <IconImg icon={shown} alt={label} className="h-14 w-14 rounded-full object-cover" />
                    {PREMIUM_ICONS.has(shown) && (
                      <span className="absolute -bottom-1 -right-1 rounded-md bg-mcz-ember px-1 py-0.5 text-[7px] font-bold uppercase tracking-wide text-white shadow-neon">
                        Premium
                      </span>
                    )}
                  </span>
                  <span className="text-xs">{label}</span>
                  {hasPersona(key) && (
                    <span className="text-[9px] text-mcz-cyan">
                      {skillsOf(key).length} skill{skillsOf(key).length === 1 ? "" : "s"}
                    </span>
                  )}
                </button>
                {hasPersona(key) && (
                  <button onClick={() => setPickingSkills(key)}
                    data-tour="skills"
                    className="mt-1 w-full rounded-lg border border-mcz-cyan/30 py-1 text-[10px] font-semibold text-mcz-cyan hover:bg-mcz-cyan/10">
                    + Skills
                  </button>
                )}
                {hasPersona(key) && (
                  <button onClick={() => setPickingFlavor(key)}
                    className="mt-1 w-full rounded-lg border border-mcz-gold/30 py-1 text-[10px] font-semibold text-mcz-gold hover:bg-mcz-gold/10">
                    + Bio &amp; interests
                  </button>
                )}
                {hasVariants && (
                  <button
                    onClick={() => setPickingIcon(key)}
                    title={`Change the ${label} icon`}
                    className="absolute right-1 top-1 rounded-lg border border-white/10 bg-black/60 p-1 text-white/60 transition hover:text-white"
                  >
                    <Palette size={12} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* PersonalitieZ — four axes, three states each. It sits beside the
          other declared metrics rather than in a dating screen of its own,
          because it is one declaration that every member search filters on:
          CollabZ, BattleZ, VenueZ, MessageZ and VybeZ all read the same
          column. A personality field that only worked in the dating app
          would be the fourth copy of a profile filter within a year. */}
      {pf && <div data-tour="profile-details"><ProfileFieldsEditor value={pf} onChange={setPf} /><BooksAbout about="details" /></div>}

      <PersonalitieZ mine value={personality} onChange={pickPersonality} status={personalitySaved} />
      <BooksAbout about="personality" />

      {/* ReligionZ — one declared branch out of fifty, grouped into
          families (Christianity → Catholic, Lutheran, ...; Islam → Sunni,
          Shia, ...). Same shape and same reasoning as PersonalitieZ above:
          a declaration filterable everywhere, never a score. */}
      {!HIDE_SENSITIVE() && <div data-tour="religionz"><ReligionZ value={religion} onChange={setReligion} /><BooksAbout about="religion" /></div>}

      {/* PoliticZ — same shape, but PRIVATE until the member chooses who may see it; the note says so before anything is picked. */}
      {!HIDE_SENSITIVE() && <div data-tour="politicz"><PoliticZ value={politics} onChange={setPolitics} /><BooksAbout about="politics" /></div>}

      {/* LanguageZ — languages spoken AND how well, grouped by region.
          Multi-select where ReligionZ is one-of, because a member commonly
          speaks several languages and (usually) practises one religion. */}
      <div data-tour="languagez"><LanguageZ value={languages} onChange={setLanguages} /><BooksAbout about="languages" /></div>

      {/* PreferenceZ — partner genderZ. Any one, any mix, or all three. */}
      <div data-tour="preferencez" hidden={HIDE_SENSITIVE()}>
        <p className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/60">
          <Heart size={13} className="text-mcz-pink" /> PreferenceZ — partner genderZ ({partners.length} selected)
        </p>
        <p className="mb-2 text-[11px] text-white/55">
          Who you're attracted to. Pick one, pick two, pick all three — it becomes a filter on SocialiZeZ.
        </p>
        <div className="flex flex-wrap gap-2">
          {PARTNER_GENDERS.map(([key, label, glyph]) => (
            <button key={key}
              onClick={() => setPartners((v) => v.includes(key) ? v.filter((x) => x !== key) : [...v, key])}
              className={`rounded-full border px-4 py-2 text-sm transition ${
                partners.includes(key)
                  ? "border-mcz-pink/70 bg-mcz-pink/10 text-white shadow-neon"
                  : "border-white/10 bg-black/30 text-white/60 hover:bg-white/5"}`}>
              <span className="mr-1.5">{glyph}</span>{label}
            </button>
          ))}
        </div>
        <BooksAbout about="preferences" />
      </div>

      {/* SubstanceZ — declared use and how often, another searchable metric. */}
      <div data-tour="substancez" hidden={HIDE_SENSITIVE()}>
        <p className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/60">
          <IconImg icon="substancez.png" alt="" className="h-5 w-5 rounded" />
          SubstanceZ ({sober ? "sober by choice" : `${Object.keys(subs).length} declared`})
        </p>
        {/* Who can see this, said BEFORE anything is declared. SubstanceZ is open
            to members by default, and a default that is not stated is a
            disclosure by accident. The level is the server's own answer for this
            member (VisibilitieZ's), never assumed here. */}
        {Array.isArray(me?.visibility) && (() => {
          const who = (field) => {
            const row = me.visibility.find((v) => v.field === field);
            if (!row) return "";
            return (Array.isArray(row.level) ? row.level : [row.level])
              .map((t) => (audiences || []).find((a) => a.token === t)?.label || t).join(" + ");
          };
          const subsWho = who("substances");
          if (!subsWho) return null;
          return (
            <p className="mb-2 text-[11px] text-white/55">
              Who can see this: <span className="font-semibold text-white/80">{subsWho}</span>
              {sober && who("sober") && <> · sober by choice: <span className="font-semibold text-white/80">{who("sober")}</span></>}
              . Adults only, always.{" "}
              <button type="button" className="re-link" onClick={() => goToSpot("profilez", "visibility")}>Change who</button>
            </p>
          );
        })()}
        <p className="mb-2 text-[11px] text-white/55">
          What you actually use, and how often — a daily habit and a few times a year are different
          lives. Honest beats flattering; it's a filter, so it puts you with people who live the same
          way. Pick how often for each one you use; leave the rest blank.
        </p>

        {/* Sober BY CHOICE is a claim. An empty list only means you didn't say. */}
        <button
          onClick={() => { setSober((v) => !v); if (!sober) setSubs({}); }}
          className={`mb-3 rounded-full border px-3 py-1.5 text-xs transition ${
            sober ? "border-emerald-300/70 bg-emerald-300/10 text-emerald-200 shadow-neon"
                  : "border-white/10 bg-black/30 text-white/60 hover:bg-white/5"}`}>
          <span className="mr-1">🚫</span>Sober by choice
        </button>

        {subScale === null && (
          <p className="flex items-center gap-2 text-[11px] text-white/55"><Loader2 className="animate-spin" size={12} /> Loading…</p>
        )}
        {subScale === false && (
          <p className="text-[11px] text-mcz-ember">
            Couldn't load the SubstanceZ list. What you've already declared is unchanged — reload to edit it.
          </p>
        )}
        {subScale && (
          <>
            {/* The scale, said once up front: "often" has to mean the same thing to everyone. */}
            <p className="mb-2 text-[10px] text-white/50">
              {subScale.frequencies.map((f) => `${f.label} = ${f.hint}`).join(" · ")}
            </p>
            <div className={`space-y-2 ${sober ? "pointer-events-none opacity-35" : ""}`}>
              {subScale.substances.map((sub) => {
                const stance = subs[sub.key];
                const unsaid = stance === subScale.legacy;
                return (
                  <div key={sub.key}
                       className={`rounded-xl border p-2.5 transition ${
                         stance ? "border-mcz-cyan/50 bg-mcz-cyan/5" : "border-white/10 bg-black/30"}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm text-white"><span className="mr-1.5">{sub.emoji}</span>{sub.label}</span>
                      {stance && (
                        <button type="button" className="text-[11px] text-white/60 hover:text-white" disabled={sober}
                                onClick={() => setSubs((v) => { const n = { ...v }; delete n[sub.key]; return n; })}>
                          Clear
                        </button>
                      )}
                    </div>
                    <div role="group" aria-label={`How often: ${sub.label}`} className="mt-1.5 flex flex-wrap gap-1.5">
                      {subScale.frequencies.map((f) => {
                        const on = stance === f.key;
                        return (
                          <button key={f.key} type="button" aria-pressed={on} disabled={sober} title={f.hint}
                                  onClick={() => setSubs((v) => ({ ...v, [sub.key]: f.key }))}
                                  className={`rounded-full border px-3 py-1 text-xs transition ${
                                    on
                                      ? (f.key === "often" || f.key === "daily"
                                          ? "border-mcz-ember/80 bg-mcz-ember/15 text-white shadow-neon"
                                          : "border-mcz-cyan/70 bg-mcz-cyan/10 text-white shadow-neon")
                                      : "border-white/10 bg-black/30 text-white/60 hover:bg-white/5"}`}>
                            {f.label}
                          </button>
                        );
                      })}
                    </div>
                    {stance && !unsaid && (
                      <p className="mt-1 text-[10px] text-white/55">{frequencyHint(subScale, stance)}</p>
                    )}
                    {unsaid && (
                      <p className="mt-1 text-[10px] text-amber-300/90">
                        You picked this before frequency existed — choose how often so it reads right.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {sober ? (
          <p className="mt-2 text-[11px] text-emerald-300/80">
            Sober by choice — you'll show up for people filtering for that, which an empty list can't do.
          </p>
        ) : Object.keys(subs).length === 0 ? (
          <p className="mt-2 text-[11px] text-white/55">
            Nothing declared. That reads as "didn't say", not as sober — use the button above if you mean sober.
          </p>
        ) : null}
        <BooksAbout about="substances" />
      </div>

      {/* Your bio. It already rendered on member profiles with no way to
          write one — the field existed everywhere except where you type it. */}
      <div data-tour="bio">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-white/60">
          Bio — who you are
        </p>
        <p className="mb-2 text-[11px] text-white/55">
          The first thing anyone reads on your profile. What you make, who you want to work with.
        </p>
        <textarea
          value={bio}
          rows={4}
          onChange={(e) => setBio(cl.clamp(e.target.value))}
          placeholder="Producer out of Denver. Trap and drill, mostly. Looking for vocalists who write their own hooks."
          className="neon-input resize-y text-sm"
        />
        <CharLimit cl={cl} value={bio} className="mt-1" />
        <BooksAbout about="bio" />
      </div>

      <div>
        <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/60">
          <IconImg icon="nationalitiez.png" alt="" className="h-5 w-5 rounded" />
          NationalitieZ — your heritage ({nats.length} selected)
        </p>
        <p className="mb-2 text-[11px] text-white/55">
          Represent your ancestry. Selections become a filterable metric on SocialiZeZ.
        </p>

        {/* 62 entries is a wall to scan. Type to narrow it; anything already
            selected stays visible regardless of the query, so filtering can
            never hide a choice you have made. */}
        <div data-tour="nationalities" className="relative mb-2">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/50" />
          <input
            value={natQuery}
            onChange={(e) => setNatQuery(e.target.value)}
            placeholder="Start typing — i shows Irish, Italian, Indian…"
            className="neon-input !py-2 pl-9 pr-8 text-xs"
          />
          {natQuery && (
            <button onClick={() => setNatQuery("")}
              title="Clear"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-white/55 hover:text-white">
              <X size={13} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {natMatches.map(([flag, name]) => (
            <button
              key={name}
              onClick={() => toggleNat(name)}
              className={`rounded-full border px-3 py-1 text-xs transition ${
                nats.includes(name)
                  ? "border-mcz-pink/70 bg-mcz-pink/15 text-white shadow-neon"
                  : "border-white/10 bg-black/30 text-white/60 hover:bg-white/5"
              }`}
            >
              {flag} {name}
            </button>
          ))}
        </div>
        {natQuery && (
          <p className="mt-2 text-[11px] text-white/50">
            {natMatches.length === 0
              ? <>Nothing matches “{natQuery}”. Try a shorter word.</>
              : <>{natMatches.length} of {NATIONALITIES.length} shown{nats.length > 0 && " · your selections stay visible"}.</>}
          </p>
        )}
        <BooksAbout about="nationalities" />
      </div>

      {msg && <p className="rounded-lg bg-white/5 px-3 py-2 text-sm text-mcz-gold">{msg}</p>}
      <div data-tour="save" className="flex flex-wrap items-center gap-3">
        <button className="neon-btn-primary !w-auto px-6" disabled={busy} onClick={save}>
          {busy ? <Loader2 className="animate-spin" size={16} />
                : saved ? <Check size={16} />
                : <Save size={16} />}
          {busy ? "Saving…" : saved ? "Saved" : "Save ProfileZ"}
        </button>
        {saved && (
          <span className="flex items-center gap-1 text-xs text-emerald-300">
            <Check size={13} /> Your profile is live.
          </span>
        )}
      </div>

      {/* Danger zone — permanent account deletion */}
      <div className="mt-8 rounded-2xl border border-red-500/25 bg-red-500/5 p-4">
        <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-mcz-ember/80">Danger zone</p>
        <p className="mb-3 text-xs text-white/50">
          Permanently delete your account and all your data (posts, referrals, messages, SpinaZ). This can't be undone.
        </p>
        <p className="mb-3 text-xs text-mcz-ember">
          Premium, StatZ and auto top-up billing is cancelled at Stripe first, with no refund of the
          paid period. If it can't be cancelled, your account is not deleted and you're told.
        </p>
        <button
          className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm font-semibold text-mcz-ember transition hover:bg-red-500/20 disabled:opacity-50"
          disabled={deleting}
          onClick={deleteAccount}
        >
          {deleting ? <Loader2 className="mr-1 inline animate-spin" size={14} /> : <Trash2 className="mr-1 inline" size={14} />}
          Delete my account
        </button>
      </div>

      {pickingSkills && (
        <SkillModal
          personaKey={pickingSkills}
          personaLabel={(PERSONAS.find(([k]) => k === pickingSkills) || [])[1] || pickingSkills}
          skills={skillsOf(pickingSkills)}
          onChange={(sk) => setSkills(pickingSkills, sk)}
          onClose={() => setPickingSkills(null)}
        />
      )}

      {pickingFlavor && (
        <FlavorModal
          personaKey={pickingFlavor}
          personaLabel={(PERSONAS.find(([k]) => k === pickingFlavor) || [])[1] || pickingFlavor}
          persona={personaOf(pickingFlavor)}
          onChange={(flavor) => setFlavor(pickingFlavor, flavor)}
          onClose={() => setPickingFlavor(null)}
        />
      )}

      {/* PersonaZ icon picker — the art only; the PersonaZ itself is always free. */}
      {pickingIcon && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setPickingIcon(null)}
        >
          <div className="neon-frame w-full max-w-sm p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold">
                {(PERSONAS.find(([k]) => k === pickingIcon) || [])[1]} icon
              </h3>
              <button onClick={() => setPickingIcon(null)} className="rounded-lg p-1 text-white/50 hover:bg-white/10 hover:text-white">
                <X size={16} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {(PERSONA_ICON_VARIANTS[pickingIcon] || []).map((v) => {
                const locked = v.premium && !premium;
                const current = personaIcon(pickingIcon, (PERSONA_ICON_VARIANTS[pickingIcon] || [])[0]?.icon, icons) === v.icon;
                return (
                  <button
                    key={v.icon}
                    disabled={locked}
                    onClick={() => { setIcons(setPersonaIcon(pickingIcon, v.icon)); setPickingIcon(null); }}
                    title={locked ? "Premium members can use this artwork" : v.label}
                    className={`relative flex flex-col items-center gap-2 rounded-2xl border p-3 transition ${
                      current
                        ? "border-mcz-gold/70 bg-mcz-gold/10 shadow-neon"
                        : locked
                        ? "border-white/5 opacity-45"
                        : "border-white/10 bg-black/30 hover:bg-white/5"
                    }`}
                  >
                    <IconImg icon={v.icon} alt={v.label} className="h-20 w-20 rounded-2xl object-cover" />
                    <span className="text-xs">{v.label}</span>
                    {v.premium && (
                      <span className="absolute right-1 top-1 flex items-center gap-0.5 rounded-md bg-mcz-ember px-1 py-0.5 text-[7px] font-bold uppercase tracking-wide text-white">
                        {locked && <Lock size={7} />} Premium
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {!premium && (
              <p className="mt-4 text-[11px] text-white/60">
                The PersonaZ is free for everyone — only the alternate artwork needs Premium.{" "}
                <button type="button" onClick={() => { setPickingIcon(null); goToSpot("membershipz", "membershipz-plans"); }}
                        className="text-mcz-cyan hover:underline">
                  Upgrade in MembershipZ to unlock it.
                </button>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
