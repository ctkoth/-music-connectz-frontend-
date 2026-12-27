// SocialiZeZ — who's actually here, filterable by NationalitieZ heritage.
//
// This screen used to render six invented people (NovaBeatz, SopranoSol,
// KxngDrill, MiaMix, DreVision, SeoulKeys) from a hardcoded SEED array, with
// only the CURRENT member's own localStorage-cached profile merged in on top
// — never another real member, because the real member search
// (`GET /api/economy/members/`) had no caller here at all. VybeZ already
// wired that same endpoint for its filter-heavy search; SocialiZeZ is
// the ROOM (who is here) rather than VybeZ's LOOKING (who matches what),
// but "who is here" was fake for the entire life of this screen — a member
// searching their own heritage would find five strangers who do not exist
// and never themselves unless they had already saved a profile.
//
// Real members now, real avatars (a member's own uploaded custom icon, via
// `_avatar_url` server-side — never a generic persona placeholder standing
// in for a person), and a persona chip is only shown when the member has
// actually claimed one. A nationality pill carries its flag emoji
// (`FLAG_FOR`, socialData.js) rather than a two-letter code, and a card is
// clickable anywhere on it — not only on the name — because the whole card
// is "this member", not just the text inside it.
import { useCallback, useEffect, useState } from "react";
import { MapPin, Search, UserRound } from "lucide-react";
import { api } from "../api.js";
import { IconImg } from "../IconImg.jsx";
import MemberName from "../MemberName.jsx";
import { FollowToggle, MemberStatus } from "../components/MemberRow.jsx";
import RangeGates from "../RangeGates.jsx";
import { ClassMarks } from "../components/ClassZ.jsx";
import { gatesQuery } from "../gatesQuery.js";
import { HIDE_HEALTH } from "../platform.js";
import { NATIONALITIES, FLAG_FOR, personaLabel } from "./socialData.js";
import { goToSpot, openMember } from "../goto.js";
import { purposeOf } from "../appPurpose.js";

export default function SocialConnectZ() {
  const [rows, setRows] = useState([]);
  const [nat, setNat] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Your own standards, the same ranges every gated deal and door uses. Exclusive: a member with no
  // value for one you set — or who hides it — is out.
  const [ranges, setRanges] = useState({});
  // The server's line about who a class filter left out, shown unreworded.
  const [classNote, setClassNote] = useState("");
  // Whether the server had YOUR location to measure from. A distance range is exclusive like the other four, so
  // without an origin it excludes everybody; the screen says why instead of showing an empty room.
  const [originShared, setOriginShared] = useState(true);
  // HealthZ: find adults who chose to be findable by a condition. Hidden on iOS 1.0 (platform.js).
  const [condition, setCondition] = useState("");
  const [condTerm, setCondTerm] = useState("");
  const [notCondition, setNotCondition] = useState("");
  const [notTerm, setNotTerm] = useState("");
  useEffect(() => { const t = setTimeout(() => setCondition(condTerm.trim()), 400); return () => clearTimeout(t); }, [condTerm]);
  useEffect(() => { const t = setTimeout(() => setNotCondition(notTerm.trim()), 400); return () => clearTimeout(t); }, [notTerm]);

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    const qs = gatesQuery(ranges);
    if (condition && !HIDE_HEALTH()) qs.push(`condition=${encodeURIComponent(condition)}`);
    if (notCondition && !HIDE_HEALTH()) qs.push(`condition_not=${encodeURIComponent(notCondition)}`);
    return api(`/api/economy/members/${qs.length ? `?${qs.join("&")}` : ""}`)
      .then((d) => { setRows(d.members || []); setClassNote(d.class_note || ""); setOriginShared(d.origin_shared !== false); })
      // The real error. A directory that quietly shows nobody on a 500 reads
      // as "no members" rather than "the request failed" — the exact
      // distinction the funnel's own `pct: null` rule exists to keep clear.
      .catch((e) => setError(e.message || "Couldn't load SocialiZeZ."))
      .finally(() => setLoading(false));
  }, [ranges, condition, notCondition]);

  // One delay for every range, for the reason VybeZ gives: these are number boxes, and each
  // keystroke would otherwise be a full member search.
  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const filtered = rows.filter((m) => {
    const natMatch = !nat || (m.nationalities || []).includes(nat);
    const personaNames = (m.personas || []).map((p) => personaLabel(p, 99)).join(" ");
    const text = `${m.username} ${m.display_name || ""} ${personaNames} ${(m.regions || []).join(" ")}`.toLowerCase();
    const qMatch = !q || text.includes(q.toLowerCase());
    return natMatch && qMatch;
  });

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-3">
        <IconImg icon="social_connectz.png" alt="SocialiZeZ" className="h-11 w-11 rounded-xl" />
        <div>
          <h2 className="font-display text-xl font-extrabold">SocialiZeZ</h2>
          <p className="text-xs text-white/60">Who's here — filter by NationalitieZ heritage.</p>
        </div>
      </header>

      {/* PostZ leads: it is what people here have made. Then the other ways to reach people. InfernoZ is built (adults only, ID-checked; the server decides who sees it),
          so it is a door like the other two. */}
      <div className="grid gap-2 sm:grid-cols-2">
        {[["postz", "PostZ", "postz.png"], ["messagez", "MessageZ", "messagez.png"], ["vybez", "VybeZ", "vybez.png"], ["infernoz", "InfernoZ", "infernoz.png"]].map(([k, label, icon]) => (
          <button key={k} onClick={() => goToSpot(k, `${k}:main`)}
            className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-left hover:border-white/25">
            <IconImg icon={icon} alt={label} className="h-12 w-12 shrink-0 rounded-lg" />
            <span className="min-w-0"><span className="block text-[16px] font-bold text-white">{label}</span>
              <span className="block text-[12px] text-white/60">
                {k === "infernoz"
                  ? "A hookup or a collab on one piece of work. 18+ and ID-checked; a like stays silent until it is mutual."
                  : k === "vybez"
                    ? "Dating for a long-term relationship, or a PartnerZ group of three or more to make more than one piece of work together. Collabs and battles are one-on-one. Dating is 18+."
                    : k === "postz"
                      ? "Share your work. Members rate and comment on it."
                      : purposeOf(k)}
              </span></span>
          </button>
        ))}
      </div>

      {/* Filters.
          `social-feed` is another anchor EarnZ has linked to since it shipped
          without it ever existing — "Share another member's post" landed at the
          top of the tab. QuestZ's reach milestone points here too, because
          reach is measured from verified social sources. */}
      <div className="re-card space-y-3" data-tour="social-feed">
        <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-black/40 px-3">
          <Search size={16} className="text-white/55" />
          <input className="w-full bg-transparent py-2 text-sm text-white placeholder-white/30 outline-none" placeholder="Search name, persona, region…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      {/* All five ranges, the same set a CollabZ, VenueZ or BattleZ post gates on: skill rating, skill price,
          attractiveness, age and distance. This one left distance out, so a member could ask who was near them
          everywhere but here. */}
      <RangeGates value={ranges} onChange={setRanges} title="Your standards — who shows up here" />
      {Array.isArray(ranges.km) && ranges.km[1] != null && !originShared && (
        <p role="status" className="text-[11px] text-mcz-ember">
          Distance is measured from your own location, and it is not shared, so nobody can be inside it.{" "}
          <button type="button" className="re-link" onClick={() => goToSpot("profilez", "visibility")}>Turn it on in ProfileZ</button>
        </p>
      )}
      {classNote && <p role="status" className="text-[11px] text-white/55">{classNote}</p>}
        {!HIDE_HEALTH() && (
          <div className="space-y-1" data-tour="social-condition">
            <input className="neon-input w-full !py-2 text-sm" placeholder="Find adults who share a condition — e.g. asthma"
                   value={condTerm} onChange={(e) => setCondTerm(e.target.value)} />
            <input className="neon-input w-full !py-2 text-sm" placeholder="Hide members who share… e.g. anxiety"
                   value={notTerm} onChange={(e) => setNotTerm(e.target.value)} />
            <p className="text-[11px] text-white/45">
              Only members 18+ who chose, for that one condition, to be findable. Free. Nothing else about them is shown.
              Hiding only removes names from your own list, and only for members who chose to share that condition.
            </p>
          </div>
        )}
        <div className="flex items-center gap-2">
          <IconImg icon="nationalitiez.png" alt="" className="h-6 w-6 rounded" />
          <select aria-label="NationalitieZ" className="w-full rounded-lg border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-mcz-ember/60" value={nat} onChange={(e) => setNat(e.target.value)}>
            <option value="">🌐 All NationalitieZ</option>
            {NATIONALITIES.map(([flag, name]) => (
              <option key={name} value={name}>{flag} {name}</option>
            ))}
          </select>
          {nat && (
            <button className="re-link shrink-0 px-2 text-xs" onClick={() => setNat("")}>Clear</button>
          )}
        </div>
        <p className="re-label">
          {loading ? "Loading…" : `${filtered.length} creator${filtered.length !== 1 ? "s" : ""} match`}
        </p>
      </div>

      {error && (
        <p className="re-card text-sm text-mcz-pink">{error}</p>
      )}

      {/* Results — real members from GET /api/economy/members/. Tap anywhere
          on a card to open the member's full profile; nothing here is a
          dead end. */}
      <div className="grid gap-3 sm:grid-cols-2">
        {filtered.map((m) => (
          <article
            key={m.username}
            onClick={() => openMember(m.username)}
            className="cursor-pointer rounded-2xl border border-white/10 bg-white/[0.03] p-3 transition hover:border-white/20"
          >
            <div className="flex items-center gap-3">
              <span className="shrink-0 rounded-full bg-gradient-to-br from-cyan-400 via-violet-500 to-fuchsia-500 p-[2px]">
                {m.avatar
                  ? <img src={m.avatar} alt="" className="h-16 w-16 rounded-full bg-black object-cover" />
                  : <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black text-2xl font-extrabold text-white/80">
                      {(m.display_name || m.username)[0].toUpperCase()}
                    </span>}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[18px] font-bold text-white">{m.display_name || m.username}</div>
                <div className="truncate text-[13px] text-white/60">@{m.username}</div>
                {m.headline && <div className="truncate text-[13px] text-white/80">{m.headline}</div>}
                {m.personas?.[0]?.name && <div className="truncate text-[12px] text-violet-300">{personaLabel(m.personas[0])}</div>}
                {m.matched_conditions?.length > 0 && <div className="truncate text-[12px] text-emerald-300">Shares: {m.matched_conditions.join(", ")}</div>}
              </div>
            </div>
            {(m.regions || []).length > 0 && (
              <div className="mt-2 flex items-center gap-1 text-[12px] text-white/60">
                <MapPin size={12} /> {m.regions.join(", ")}
              </div>
            )}
            <div className="mt-1"><MemberStatus m={m} /></div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {(m.nationalities || []).map((n) => (
                <button
                  key={n}
                  onClick={(e) => { e.stopPropagation(); setNat(n); }}
                  className="pill hover:!text-white"
                  title={`Filter by ${n}`}
                >
                  {FLAG_FOR[n] || "🌐"} {n}
                </button>
              ))}
            </div>
            {/* Nothing is a dead end — the same handoff every other member
                list on this platform uses, not a second implementation. */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <MemberName username={m.username} />
              <FollowToggle m={m} />
              <ClassMarks classes={m.classes} />
            </div>
          </article>
        ))}
        {!loading && !error && filtered.length === 0 && (
          <p className="text-sm text-white/60">
            {rows.length === 0 ? "No members yet." : "No creators match that heritage yet."}
          </p>
        )}
      </div>
    </div>
  );
}
