// VybeZ — find a person, filtered by what they've said about themselves.
//
// The member search this runs on (`GET /api/economy/members/`) has existed
// for a long time and **had no caller anywhere in this app.** Regions,
// genders, both zodiacs, sober, substances, five range gates and distance,
// all implemented, all reachable only by typing a URL. That is the same shape
// as the five trial coaches nothing linked to: built, working, invisible.
//
// So VybeZ is a screen before it is a feature. It gives that endpoint its
// surface, and PersonalitieZ is the filter it was missing.
//
// Cross-pollination: no card here is a dead end. Every one opens a profile,
// a message, or a collab — a grid of people you cannot do anything with is a
// contact sheet, not a connection app.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Search, SlidersHorizontal, UserRound } from "lucide-react";
import { api } from "../api.js";
import { IconImg } from "../IconImg.jsx";
import MemberName from "../MemberName.jsx";
import { FollowToggle, MemberStatus } from "../components/MemberRow.jsx";
import { PersonalityFilter, personalityQuery } from "../PersonalitieZ.jsx";
import { ReligionFilter, religionQuery, useReligions } from "../ReligionZ.jsx";
import { PoliticsFilter, politicsQuery, usePolitics } from "../PoliticZ.jsx";
import { LanguageFilter, languageQuery, useLanguages } from "../LanguageZ.jsx";
import { SignLink } from "../components/Horoscope.jsx";
import { goToSpot, goToTab } from "../goto.js";
import { useSubstanceScale } from "../substancez.js";
import RangeGates from "../RangeGates.jsx";
import { ClassMarks } from "../components/ClassZ.jsx";
import { gatesQuery } from "../gatesQuery.js";
import { personaLabel } from "./socialData.js";
import { memberColor } from "../memberColor.js";

// Age is the one range worth having on the front of this screen; the rest of
// the gates live behind "More filters" because a wall of sliders is how a
// search stops being used. Nothing here is a tier number or a limit — these
// are the searcher's own choices.
const AGE_FLOOR = 13;
const AGE_CEIL = 99;

function Chip({ on, children, ...rest }) {
  return (
    <button type="button" {...rest}
      className={`rounded-full border px-3 py-1.5 text-[12px] transition ${
        on ? "border-mcz-pink/70 bg-mcz-pink/10 text-white shadow-neon"
           : "border-white/10 bg-black/30 text-white/60 hover:bg-white/5"}`}>
      {children}
    </button>
  );
}

function MemberCard({ m, religionLabel, politicsLabel, languageLabel }) {
  return (
    <div className="re-card space-y-2">
      <div className="flex items-center gap-3">
        {m.avatar
          ? <img src={m.avatar} alt="" className="h-11 w-11 rounded-xl object-cover" />
          : <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/5">
              <UserRound size={18} className="text-white/55" />
            </div>}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-white" style={{ color: memberColor(m.tier) || undefined }}>{m.display_name}</p>
          <p className="truncate text-[11px] text-white/60">
            {m.age ? `${m.age}` : ""}
            {m.distance_km != null ? `${m.age ? " · " : ""}${Math.round(m.distance_km)}km` : ""}
          </p>
        </div>
      </div>

      {/* Who they are and what they do, off the card itself: personas (with their roles), the skills under them, and the
          overall rating median. The server sends `personas` and `overall`; a member with none of them shows nothing here. */}
      {(m.personas?.length > 0 || m.overall != null) && (
        <div className="space-y-1.5 text-[11px]">
          {m.personas?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {m.personas.slice(0, 3).map((p, i) => (
                <span key={(p && (p.key || p.name)) || i} className="pill !border-mcz-cyan/40 !text-mcz-cyan">
                  {personaLabel(p)}
                </span>
              ))}
            </div>
          )}
          {m.personas?.length > 0 && (() => {
            const skills = m.personas.flatMap((p) => (p?.skills || []).map((k) => k?.name).filter(Boolean));
            return skills.length > 0 ? (
              <p className="text-white/70">
                Skills: {skills.slice(0, 5).join(", ")}{skills.length > 5 ? ` +${skills.length - 5}` : ""}
              </p>
            ) : null;
          })()}
          {m.overall != null && (
            <p className="text-white/70">Overall rating: <span className="font-bold text-white">{Number(m.overall).toFixed(1)}/10</span></p>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 text-[11px]">
        {/* The declaration, worn. Four letters and nothing else — no type
            nickname, no description of what somebody is "like": this is what
            they told us, not a theory about them. */}
        {m.personality && (
          <span className="pill !border-mcz-cyan/40 !text-mcz-cyan">🧭 {m.personality}</span>
        )}
        {m.sign && <SignLink sign={m.sign} />}
        {m.sign_cn?.animal && <span className="pill">{m.sign_cn.emoji} {m.sign_cn.animal}</span>}
        {m.sober && <span className="pill !border-emerald-300/40 !text-emerald-300">sober</span>}
        {/* The label comes from the SAME lookup the filter builds, off the
            server's own list — never re-derived from the key by guessing at
            a title case, which is the second place this list would live. */}
        {m.politics && politicsLabel?.[m.politics] && (
          <span className="pill">🗳️ {politicsLabel[m.politics]}</span>
        )}
        {m.religion && religionLabel[m.religion] && (
          <span className="pill">🕊️ {religionLabel[m.religion]}</span>
        )}
        {Object.entries(m.languages || {}).slice(0, 3).map(([key, level]) => (
          languageLabel[key] && (
            <span key={key} className="pill">🗣️ {languageLabel[key]} · {level}</span>
          )
        ))}
        {(m.regions || []).slice(0, 2).map((r) => <span key={r} className="pill">{r}</span>)}
      </div>

      {/* Nothing is a dead end — and the handoff is `MemberName`'s, not one
          invented here. It opens the profile modal and hands MessageZ the
          person (`messagez-compose`, prefilled), which is a landing on the
          control rather than a tab switch wearing a handoff's clothes. A
          second implementation of "open this member" would be the thing that
          drifts from it. */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <MemberStatus m={m} />
        <MemberName username={m.username} />
        <FollowToggle m={m} />
        <ClassMarks classes={m.classes} />
      </div>
    </div>
  );
}

export default function VybeZ() {
  const [personality, setPersonality] = useState({});
  const [religions, setReligions] = useState([]);
  const [politics, setPolitics] = useState([]);
  const [langFilter, setLangFilter] = useState([]);
  const [genders, setGenders] = useState([]);
  const [soberOnly, setSoberOnly] = useState(false);
  const [ageMin, setAgeMin] = useState("");
  const [ageMax, setAgeMax] = useState("");
  const [maxKm, setMaxKm] = useState("");
  // The community ranges — skill rating, skill price and attractiveness — are YOUR standard to set,
  // and the same ranges every gated deal and door already uses. Exclusive, as everywhere: a member with
  // no value, or who hides theirs, is out of a range you set.
  const [ranges, setRanges] = useState({});
  const [more, setMore] = useState(false);
  // SubstanceZ, from the searcher's side: substances to steer clear of, and
  // how much of them is still fine ("" = none at all, the filter's original
  // meaning). Both lists come from the server, never typed here.
  const subScale = useSubstanceScale();
  const [avoid, setAvoid] = useState([]);
  const [avoidUpTo, setAvoidUpTo] = useState("");

  const [rows, setRows] = useState([]);
  const [note, setNote] = useState("");
  const [originShared, setOriginShared] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // VybeZ — finding someone — is 18+. The server says so (403 `adult_only`) with its own
  // sentence, shown as it came; nothing here works out an age. Collabs, battles and the coach
  // stay open at any age, so the card points at the door that does.
  const [locked, setLocked] = useState("");

  // Fetched ONCE at the screen level and handed down as a lookup, never
  // per-card — a card component calling this hook itself would mean up to
  // a hundred cards on one page each firing their own request, the exact
  // per-row cost this app has already paid for once (see the feed/member
  // search N+1 writeup in CLAUDE.md).
  const politicsList = usePolitics();
  const politicsLabel = useMemo(() => Object.fromEntries(politicsList.map((r) => [r.key, r.label])), [politicsList]);
  const religionList = useReligions();
  const religionLabel = useMemo(
    () => Object.fromEntries(religionList.map((r) => [r.key, r.label])),
    [religionList],
  );
  const languageList = useLanguages();
  const languageLabel = useMemo(
    () => Object.fromEntries(languageList.map((l) => [l.key, l.label])),
    [languageList],
  );

  const search = useCallback(() => {
    const parts = ["vybez=1"];       // names this surface, so the 18+ rule applies to it and not to other member pickers
    const p = personalityQuery(personality);
    if (p) parts.push(p);
    const pq = politicsQuery(politics);
    if (pq) parts.push(pq);
    const rq = religionQuery(religions);
    if (rq) parts.push(rq);
    const lq = languageQuery(langFilter);
    if (lq) parts.push(lq);
    if (genders.length) parts.push(`genders=${genders.join(",")}`);
    if (soberOnly) parts.push("sober=1");
    if (ageMin) parts.push(`age_min=${ageMin}`);
    if (ageMax) parts.push(`age_max=${ageMax}`);
    if (maxKm) parts.push(`max_km=${maxKm}`);
    parts.push(...gatesQuery({ rating: ranges.rating, price: ranges.price, attract: ranges.attract, rank: ranges.rank,
                               thuro: ranges.thuro, sexi: ranges.sexi, thorough: ranges.thorough }));
    if (avoid.length) {
      parts.push(`substances=${avoid.join(",")}`);
      if (avoidUpTo) parts.push(`substance_max=${avoidUpTo}`);
    }
    setLoading(true);
    setError("");
    return api(`/api/economy/members/${parts.length ? `?${parts.join("&")}` : ""}`)
      .then((d) => {
        setRows(d.members || []);
        // The server's own line about who it hid and why. Never reworded here
        // — an empty grid has two completely different causes (nobody
        // matches, or nobody has said) and only the server knows which.
        setNote([d.personality_note, d.class_note].filter(Boolean).join(" "));
        setOriginShared(!!d.origin_shared);
      })
      // The real error. A search that quietly returns nothing on a 500 is the
      // worst bug class in this app, and it has shipped twice.
      .catch((e) => {
        if (e.status === 403 && /18\+/.test(e.message || "")) { setLocked(e.message); return; }
        setError(e.message || "Couldn't run that search.");
      })
      .finally(() => setLoading(false));
  }, [personality, religions, politics, langFilter, genders, soberOnly, ageMin, ageMax, maxKm, ranges, avoid, avoidUpTo]);

  // Debounced, because three of these filters are TEXT INPUTS and `search`
  // is in the effect's deps. Typing "25" into age-min fired two full member
  // searches; filling all three numeric fields fired seven or eight. That
  // search is the heaviest read on the platform (regions, genders, both
  // zodiacs, sober, substances, five range gates and distance), so a
  // keystroke was never an acceptable trigger for it.
  //
  // One delay for every filter rather than a special case for the text ones:
  // a toggle answering 300ms later is imperceptible, and two code paths into
  // one search is how the two come to disagree about what was asked.
  useEffect(() => {
    const t = setTimeout(search, 300);
    return () => clearTimeout(t);
  }, [search]);

  if (locked) {
    return (
      <div className="space-y-4" data-vybez-locked>
        <header className="flex items-center gap-3">
          <IconImg icon="vybez.png" alt="VybeZ" className="h-11 w-11 rounded-xl" />
          <h2 className="font-display text-xl font-extrabold">VybeZ</h2>
        </header>
        <div className="neon-frame space-y-3 p-4">
          <p className="text-sm text-white/80">{locked}</p>
          {/* This wall is a stated birthday in the 13-17 range — not an ID check — so
              there are two honest ways out of it if that birthday is wrong: fix it, or
              let a verified ID confirm 18+ (the server already lets ID verification
              override a mistyped birthday, in the permissive direction only). Neither
              is a workaround for an actual minor; both are just routing a member to the
              control that fixes a wrong answer, same as any other field. */}
          <p className="text-[11px] text-white/60">
            If that birthday is wrong,{" "}
            <button className="re-link" onClick={() => goToSpot("profilez", "birthday")}>fix it in ProfileZ</button>
            {" "}or{" "}
            <button className="re-link" onClick={() => goToSpot("profilez", "verify-18")}>verify you're 18+</button>.
          </p>
          <button className="re-btn !w-auto px-3 py-1.5" onClick={() => goToTab("collabz")}>Find collaborators in CollabZ</button>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <header className="flex items-center gap-3">
        <IconImg icon="vybez.png" alt="VybeZ" className="h-11 w-11 rounded-xl" />
        <div className="flex-1">
          <h2 className="font-display text-xl font-extrabold">VybeZ</h2>
          <p className="text-xs text-white/60">
            Find people by what they've actually said about themselves — four personality axes,
            plus everything else on their profile. Free, and nothing here costs a resource:
            searching spends nothing.
          </p>
        </div>
      </header>

      <div className="neon-frame space-y-4 p-4">
        <PersonalityFilter value={personality} onChange={setPersonality} note={note} />

        <div className="flex flex-wrap items-center gap-2">
          {["man", "woman", "nonbinary"].map((g) => (
            <Chip key={g} on={genders.includes(g)}
                  onClick={() => setGenders((v) => v.includes(g) ? v.filter((x) => x !== g) : [...v, g])}>
              {g}
            </Chip>
          ))}
          <Chip on={soberOnly} onClick={() => setSoberOnly((v) => !v)}>sober by choice</Chip>
          <button type="button" onClick={() => setMore((v) => !v)}
                  className="ml-auto inline-flex items-center gap-1 text-[11px] text-white/50 hover:text-white">
            <SlidersHorizontal size={13} /> {more ? "Fewer filters" : "More filters"}
          </button>
        </div>

        {more && (
          <div className="space-y-4">
            <ReligionFilter value={religions} onChange={setReligions} />
            <PoliticsFilter value={politics} onChange={setPolitics} />
            <LanguageFilter value={langFilter} onChange={setLangFilter} />
            {subScale && (
              <div className="space-y-2">
                <p className="text-[11px] text-white/50">Steer clear of people who use…</p>
                <div className="flex flex-wrap gap-1.5">
                  {subScale.substances.map((sub) => (
                    <Chip key={sub.key} on={avoid.includes(sub.key)}
                          onClick={() => setAvoid((v) => v.includes(sub.key) ? v.filter((x) => x !== sub.key) : [...v, sub.key])}>
                      {sub.emoji} {sub.label}
                    </Chip>
                  ))}
                </div>
                {avoid.length > 0 && (
                  <label className="block text-[11px] text-white/50">
                    …but I'm fine with
                    <select value={avoidUpTo} onChange={(e) => setAvoidUpTo(e.target.value)}
                            className="ml-2 rounded-lg border border-white/[0.08] bg-black/40 px-2 py-1 text-xs text-white outline-none">
                      <option value="">no use at all</option>
                      {subScale.frequencies.map((f) => (
                        <option key={f.key} value={f.key}>up to {f.label.toLowerCase()} ({f.hint})</option>
                      ))}
                    </select>
                    <span className="mt-1 block text-[10px] text-white/50">
                      People who haven't said how often can't be counted under a limit, so they're hidden unless you pick
                      the top of the scale. Someone who hasn't declared anything isn't hidden.
                    </span>
                  </label>
                )}
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-[11px] text-white/50">
                Age from
                <input type="number" min={AGE_FLOOR} max={AGE_CEIL} value={ageMin}
                       onChange={(e) => setAgeMin(e.target.value)} className="neon-input !py-2 text-xs" />
              </label>
              <label className="text-[11px] text-white/50">
                Age to
                <input type="number" min={AGE_FLOOR} max={AGE_CEIL} value={ageMax}
                       onChange={(e) => setAgeMax(e.target.value)} className="neon-input !py-2 text-xs" />
              </label>
              <label className="text-[11px] text-white/50">
                Within (km)
                <input type="number" min={1} value={maxKm} disabled={!originShared}
                       onChange={(e) => setMaxKm(e.target.value)} className="neon-input !py-2 text-xs" />
                {/* A distance filter with no origin silently matches nobody, so
                    it says why rather than looking broken. */}
                {!originShared && (
                  <span className="mt-1 block text-[10px] text-white/50">
                    Turn on location sharing to search by distance —{" "}
                    <button className="re-link" onClick={() => goToSpot("profilez", "visibility")}>ProfileZ</button>
                  </span>
                )}
              </label>
            </div>
            <RangeGates keys={["rating", "price", "attract", "rank"]} value={ranges} onChange={setRanges}
                        title="Your standards — rating, price, attractiveness" />
          </div>
        )}
      </div>

      {loading && (
        <p className="flex items-center gap-2 text-white/50">
          <Loader2 className="animate-spin" size={16} /> Searching…
        </p>
      )}

      {error && (
        <p className="rounded-lg border border-mcz-ember/30 bg-mcz-ember/10 px-3 py-2 text-sm text-mcz-ember">
          {error}
        </p>
      )}

      {!loading && !error && (
        rows.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((m) => (
              <MemberCard key={m.username} m={m} religionLabel={religionLabel} politicsLabel={politicsLabel} languageLabel={languageLabel} />
            ))}
          </div>
        ) : (
          <div className="re-card space-y-1 text-center">
            <Search size={18} className="mx-auto text-white/25" />
            <p className="text-sm text-white/60">Nobody matched that.</p>
            {/* `note` already says when the cause is "nobody has said" rather
                than "nobody matches". Without it, the two look identical and
                the wrong one is the one people believe. */}
            <p className="text-[11px] text-white/55">
              {note || "Loosen a filter — every axis you add is an AND, not an OR."}
            </p>
          </div>
        )
      )}
    </div>
  );
}
