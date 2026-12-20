// VenueZ — CollabZ when everyone is in the same room.
//
// The backend has been complete since it was written and no screen ever called
// it: the icons were in `App.jsx`'s icon map, and there was no tab, no route
// and no component. This is that screen.
//
// Three things about it are load-bearing, and all three are rules the server
// already enforces — rendered here so a member meets them BEFORE committing
// rather than after:
//
//   1. ONE RULE decides which way the money goes, and it reads the same in
//      both directions: whoever RECEIVES the skill pays for it, and the price
//      comes from whoever PROVIDES it. So a performance charges the visitor at
//      the HOST's rates, and a session charges the host at the VISITOR's. A
//      screen that only ever rendered "what this costs you" would be wrong
//      half the time, which is why <Quote> takes a side and never assumes one.
//
//   2. THE AREA IS PUBLIC, THE ADDRESS IS NOT. `area` is enough to decide
//      whether you can get there; the doorstep is released only once the host
//      has ACCEPTED you. That is a safety rule, not a UI one — a public
//      address beside the hours its owner will be out is a different product
//      from this one — so the absence is explained here rather than left as a
//      blank field somebody reads as a bug.
//
//   3. ⚡ IS THE ASKER'S, AND ONLY FOR SKILLS THE ASKER NAMED. Asking for a
//      seat costs the combined price of the skills you say you're bringing,
//      off your own rates. Naming none costs nothing and prices the money off
//      the room's own list. Both halves are stated on the control, and the
//      quote comes from the server's own `quote_for` via /quote/ so what the
//      button says is what the booking will do.
import DateLink from "../components/DateLink.jsx";
import Term from "../components/Term.jsx";
import Empty from "../components/Empty.jsx";
import ThoroughMark from "../components/ThoroughMark.jsx";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight, CalendarClock, Check, Handshake, Loader2, MapPin, Mic2, Plus,
  ShieldCheck, Star, Users, X,
} from "lucide-react";
import { api } from "../api.js";
import { useSay } from "../voice.js";
import { P } from "../phrases.js";
import { playSound } from "../sound.js";
import { asList } from "../shape.js";
import { goToSpot } from "../goto.js";
import { HIDE_HEALTH } from "../platform.js";
import { IconImg } from "../IconImg.jsx";
import { ENERGY, MONEY, SPINAZ } from "../resources.js";
import { onHandoff } from "../handoff.js";
import Refused, { isInsufficient } from "../Refused.jsx";
import SkillsUsed from "../SkillsUsed.jsx";
import { labelForSkill } from "../personaSkills.js";
import MentionText from "../MentionParser.jsx";
import MemberName from "../MemberName.jsx";
import RangeGates from "../RangeGates.jsx";
import { seed, remember } from "../remember.js";
import UsualHint from "../components/UsualHint.jsx";

const money = (cents) => `$${((cents || 0) / 100).toFixed(2)}`;

const KIND = {
  performance: {
    label: "Performance",
    icon: Mic2,
    // Said as the rule, not as a category name. "Performance" alone does not
    // tell anybody which way the money goes.
    rule: "The visitor came for the host — so the visitor pays, at the host's rates.",
  },
  session: {
    label: "Session 🤝",
    icon: Handshake,
    rule: "The host wanted the room full — so the host pays, at the visitor's rates.",
  },
  free: { label: "Free", icon: Users, rule: "Nobody pays." },
  spinaz: {
    label: `SpinaZ entry ${SPINAZ}`,
    icon: Star,
    rule: `Visitors pay a flat ${SPINAZ} entry. It's held when they ask, refunded if the host declines or anyone cancels before the start, and paid to the host once it starts.`,
  },
};

const CATEGORY = { music: "Music", fitness: "🏋️ Fitness / lifting" };

const when = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString(undefined, {
    weekday: "short", day: "numeric", month: "short",
    hour: "numeric", minute: "2-digit",
  });
};

const BOOKING_LABEL = {
  requested: "Asked — waiting on the host",
  accepted: "Accepted — you're in",
  declined: "Declined",
  cancelled: "Cancelled",
  attended: "Attended",
};

/** The money, from the viewer's side, in the paradigm's colours.
 *
 * `mine` is whether the viewer hosts this room. The quote names the sides
 * ("host" / "visitor") rather than usernames precisely so this can be rendered
 * before a visitor is chosen — so turning a side into "you" happens here.
 */
function Quote({ q, mine, host }) {
  if (!q) return null;
  if (q.kind === "spinaz") {
    return mine ? (
      <p className="text-[13px]">
        <span className="font-semibold text-emerald-300">+{q.spinaz} {SPINAZ}</span>
        <span className="ml-1.5 text-white/60">from each visitor you accept, paid once it starts</span>
      </p>
    ) : (
      <p className="text-[13px]">
        <span className="font-semibold text-mcz-ember">−{q.spinaz} {SPINAZ}</span>
        <span className="ml-1.5 text-white/60">entry to @{host} · held now, refunded if declined or cancelled before it starts</span>
      </p>
    );
  }
  if (q.free) {
    return <span className="text-[12px] text-white/60">Free — nobody pays.</span>;
  }
  const iPay = mine ? q.payer_is_host : !q.payer_is_host;
  const other = mine ? "the visitor" : `@${host}`;

  // A zero that is NOT "free", which is a different fact and has to read as
  // one: "+$0.00 — the host pays you" makes a room nobody has priced yet look
  // like a room worth nothing. Which zero it is depends on who provides.
  if (!q.amount_cents) {
    const fromVisitor = q.payer_is_host && !q.lines?.length;
    return (
      <p className="text-[12px] text-white/60">
        {fromVisitor
          ? (mine
              ? "Priced from what each visitor brings — nothing named yet."
              : "Priced from what you bring. Name your skills below to see it.")
          : `Nothing on this one is priced${mine ? "" : ` by @${host}`} yet, so it costs nothing.`}
        {q.unpriced?.length > 0 && ` Unpriced: ${q.unpriced.map(labelForSkill).join(", ")}.`}
      </p>
    );
  }

  return (
    <div className="space-y-1">
      <p className="text-[13px]">
        {iPay ? (
          <span className="font-semibold text-mcz-ember">−{money(q.amount_cents)} {MONEY}</span>
        ) : (
          <span className="font-semibold text-emerald-300">+{money(q.amount_cents)} {MONEY}</span>
        )}
        <span className="ml-1.5 text-white/60">
          {iPay ? `you pay ${other}` : `${other} pays you`}
        </span>
      </p>
      <p className="text-[10px] text-white/50">
        {iPay
          ? "Held in CollabZ escrow, not paid outright — refunded if declined or cancelled before it starts, released after the room has run."
          : "Held in CollabZ escrow and paid to you after the room has run, unless it's disputed."}
        {" "}<Term k="escrow">What is escrow?</Term>
      </p>

      {/* Per hour multiplies; an agreed total is the total however long it
          runs. Both are said, because "$50" means two different things. */}
      <p className="text-[10px] text-white/50">
        {q.basis === "hour"
          ? `${money(q.hourly_cents)} an hour × ${q.hours}h`
          : `Agreed total for the ${q.hours}h — the total however long it runs.`}
      </p>

      {Array.isArray(q.lines) && q.lines.length > 0 && (
        <ul className="space-y-0.5 text-[11px]">
          {q.lines.map((l, i) => (
            <li key={`${l.skill}-${i}`} className="flex justify-between gap-3 text-white/60">
              <span className="truncate">{labelForSkill(l.skill)}</span>
              <span className={l.cents ? "text-white/65" : "text-white/25"}>
                {l.cents ? money(l.cents) : "unpriced"}
              </span>
            </li>
          ))}
        </ul>
      )}

      {/* Named rather than dropped: a silent omission reads as a discount and
          then surprises somebody at the door. */}
      {q.unpriced?.length > 0 && (
        <p className="text-[10px] text-white/50">
          {q.unpriced.length} of these {q.unpriced.length === 1 ? "is" : "are"} unpriced
          {mine || q.payer_is_host ? "" : ` by @${host}`} and add nothing:{" "}
          {q.unpriced.map(labelForSkill).join(", ")}.
        </p>
      )}
    </div>
  );
}

/** Ask for a seat: the skills, the hours, and what both cost, before the ask. */
function AskPanel({ venue, onDone, onFlash }) {
  const talk = useSay();
  const [skills, setSkills] = useState([]);
  const [hours, setHours] = useState(venue.hours || 1);
  const [quote, setQuote] = useState(null);
  const [busy, setBusy] = useState(false);
  const [short, setShort] = useState(null);

  // The price for what is actually being asked for. The card's own quote is
  // the room's defaults, so the moment either input moves it stops being the
  // figure that will be charged — which is the whole reason /quote/ exists.
  useEffect(() => {
    let live = true;
    const p = new URLSearchParams({ hours: String(hours) });
    if (skills.length) p.set("skills", skills.join(","));
    api(`/api/economy/venuez/${venue.id}/quote/?${p}`)
      .then((d) => live && setQuote(d))
      .catch(() => live && setQuote(null));
    // A refusal was about a different ask. Dropping a skill must not leave the
    // old shortfall sitting under a price that has since changed.
    setShort(null);
    return () => { live = false; };
  }, [venue.id, skills, hours]);

  const energy = quote?.energy;
  const blocked = energy?.cost > 0 && !energy.affordable;

  // Knowing it is unaffordable BEFORE the button is pressed is the whole point
  // of quoting — but disabling the button on its own hides the reason, which
  // turns the one moment a member has decided they want the thing into a dead
  // grey control. So the same panel a refusal would have shown is rendered
  // from the quote, out of the server's own numbers. `Refused` reads
  // `err.data || err`, so the quote's figures go in as they came back rather
  // than being re-derived here.
  const refusalFromQuote = blocked && {
    insufficient: true,
    resource: "energy",
    detail: `Asking for this seat costs ${energy.cost} ⚡ and you have ${energy.available}.`,
    energy_needed: energy.cost,
    energy_available: energy.available,
    energy_short: energy.short,
    lines: energy.lines,
  };

  async function ask() {
    setBusy(true); setShort(null);
    try {
      await api(`/api/economy/venuez/${venue.id}/book/`, {
        method: "POST", body: { skills, hours: Number(hours) || 1 },
      });
      playSound("collab");
      onFlash(talk(P.venue_asked));
      onDone();
    } catch (e) {
      // A priced refusal stays on screen with the way out of it; a flash that
      // clears in three seconds would take the answer with it.
      if (isInsufficient(e)) { setShort(e); playSound("error"); return; }
      onFlash(e.message || "Couldn't ask for that seat.");
      playSound("error");
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
      <div>
        <label className="text-[11px] font-semibold uppercase tracking-widest text-white/60">
          How long
        </label>
        <input type="number" min="1" max="24" value={hours}
               onChange={(e) => setHours(e.target.value)}
               className="neon-input !py-1.5 mt-1 text-xs" />
      </div>

      <SkillsUsed value={skills} onChange={setSkills} label="What you're bringing" />

      {/* The distinction that decides both prices, said plainly, because it is
          not guessable: naming skills is what makes this cost ⚡, and on a
          session it is also what the host will be paying you for. */}
      <p className="text-[10px] leading-relaxed text-white/50">
        {skills.length === 0
          ? "Name nothing and the room's own list prices it — that costs you no ⚡, "
            + "because you didn't write it."
          : "You named these, so they price the money AND cost ⚡ to ask, both off "
            + "your own rates. Skills you haven't priced cost nothing."}
      </p>

      <div className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-2.5">
        <Quote q={quote?.quote} mine={false} host={venue.host} />
        <p className="text-[12px]">
          {energy?.cost > 0 ? (
            <>
              <span className="font-semibold text-mcz-ember">−{energy.cost} {ENERGY}</span>
              <span className="ml-1.5 text-white/60">to ask</span>
            </>
          ) : (
            <span className="text-white/60">Asking costs no {ENERGY}.</span>
          )}
        </p>
      </div>

      <button className="neon-btn-primary !w-auto px-5" onClick={ask}
              disabled={busy || blocked}>
        {busy ? <Loader2 className="animate-spin" size={14} /> : <Check size={14} />}
        {" "}Ask for a seat
        {energy?.cost > 0 && (
          <span className="ml-1 text-mcz-ember">−{energy.cost} {ENERGY}</span>
        )}
      </button>

      {/* A refused ask takes nothing — worth saying, because the rule elsewhere
          in the app is that a post is charged whatever it can afford. */}
      <p className="text-[10px] text-white/50">
        Nothing is charged if the host says no, and nothing is charged if this
        is refused.
      </p>

      {(short || refusalFromQuote) && <Refused err={short || refusalFromQuote} />}
    </div>
  );
}

const ESCROW_SAID = {
  funded: "held in CollabZ escrow",
  delivered: "held in CollabZ escrow",
  released: "paid out",
  refunded: "refunded",
  disputed: "disputed in CollabZ",
};

/** Where a booking's money is right now, and the door to the deal holding it. */
function EscrowLine({ b }) {
  const e = b.escrow;
  if (!e) return null;
  const waiting = ["funded", "delivered"].includes(e.status);
  return (
    <p className="flex flex-wrap items-center gap-1.5 text-[10px] text-white/60">
      {MONEY} {money(b.quoted_cents)} {ESCROW_SAID[e.status] || e.status}
      {waiting && e.auto_release_at && ` — pays out ${new Date(e.auto_release_at).toLocaleDateString()} unless disputed`}
      <Term k="escrow">What is escrow?</Term>
      <button className="text-mcz-cyan underline" onClick={() => goToSpot("collabz", "collabz-deals")}>
        Open in CollabZ
      </button>
    </p>
  );
}

/** One asked-for seat, as the HOST sees it: who, what they bring, what it owes. */
function BookingRow({ b, venue, onRespond, onRateGuest, busy }) {
  const happened = new Date(venue.starts_at) <= new Date();
  return (
    <li className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <MemberName username={b.visitor} className="text-[13px]" />
          <p className="text-[10px] text-white/55">
            {BOOKING_LABEL[b.status] || b.status} · {b.hours}h
          </p>
        </div>
        <span className={`pill shrink-0 ${b.payer_is_host ? "!text-mcz-ember" : "!text-emerald-300"}`}>
          {b.payer_is_host ? "−" : "+"}{money(b.quoted_cents)} {MONEY}
        </span>
      </div>

      {b.skills?.length > 0 && (
        <p className="text-[10px] text-white/55">
          Bringing: {b.skills.map(labelForSkill).join(", ")}
        </p>
      )}
      <EscrowLine b={b} />
      {b.status === "requested" && b.payer_is_host && b.quoted_cents > 0 && (
        <p className="text-[10px] text-white/55">Letting them in holds this from your balance until the room has run.</p>
      )}

      {b.status === "requested" && (
        <div className="flex flex-wrap gap-2">
          <button className="neon-btn-primary !w-auto px-3 py-1.5 text-xs"
                  disabled={busy} onClick={() => onRespond(b.id, true)}>
            <Check size={12} /> Let them in
            {b.payer_is_host && b.quoted_cents > 0 && (
              <span className="ml-1 text-mcz-ember">−{money(b.quoted_cents)} {MONEY}</span>
            )}
          </button>
          <button className="re-btn !w-auto px-3 py-1.5 text-xs"
                  disabled={busy} onClick={() => onRespond(b.id, false)}>
            <X size={12} /> Decline
          </button>
        </div>
      )}

      {/* The host's half of a two-sided rating — they were both there, and each
          knows something the other cannot report about themselves. */}
      {happened && ["accepted", "attended"].includes(b.status) && (
        <button className="re-btn !w-auto px-3 py-1.5 text-xs"
                onClick={() => onRateGuest(b)}>
          <Star size={12} /> Rate @{b.visitor}
        </button>
      )}
    </li>
  );
}

// ISO -> the local "YYYY-MM-DDTHH:mm" a datetime-local input needs to show
// the room's own time back, not UTC.
function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function Venue({ v, onChanged, onFlash }) {
  const talk = useSay();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const kind = KIND[v.kind] || KIND.free;
  const KindIcon = kind.icon;

  const act = async (fn, ok) => {
    setBusy(true);
    try { await fn(); if (ok) onFlash(ok); onChanged(); }
    catch (e) { onFlash(e.message || "That didn't go through."); }
    finally { setBusy(false); }
  };

  // A typo in the price, time, description or capacity used to mean calling
  // the whole room off — which refunds and closes every real booking — and
  // reposting from scratch. Each booking's own price is frozen at the moment
  // it was made, so these fields can move without touching what anybody
  // already agreed to pay. Not offered here: `kind`, which decides who pays
  // whom and locks the moment anyone has asked for a seat — changing that is
  // a different room, not a correction to this one.
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);
  function startEdit() {
    setDraft({
      title: v.title, description: v.description, area: v.area,
      starts_at: toLocalInput(v.starts_at), hours: String(v.hours),
      capacity: String(v.capacity), min_age: String(v.min_age),
      spinaz_price: String(v.spinaz_price || ""),
    });
    setEditing(true);
  }
  async function saveEdit() {
    await act(() => api(`/api/economy/venuez/${v.id}/`, {
      method: "PATCH",
      body: {
        title: draft.title.trim(), description: draft.description.trim(), area: draft.area.trim(),
        starts_at: draft.starts_at ? new Date(draft.starts_at).toISOString() : undefined,
        hours: Number(draft.hours) || v.hours,
        capacity: Number(draft.capacity) || v.capacity,
        min_age: Number(draft.min_age) || 0,
        ...(v.kind === "spinaz" ? { spinaz_price: Number(draft.spinaz_price) || 0 } : {}),
      },
    }), "Updated.");
    setEditing(false);
  }

  const respond = (id, accept) => act(
    () => api(`/api/economy/venuez/bookings/${id}/respond/`, { method: "POST", body: { accept } }),
    accept ? "They're in — they can see the address now." : "Declined.",
  );

  const cancelBooking = (id) => act(
    () => api(`/api/economy/venuez/bookings/${id}/cancel/`, { method: "POST", body: {} }),
    "Cancelled.",
  );

  const callOff = () => window.confirm(`Call off “${v.title || v.name || "this"}”? Everyone who asked will see it's off.`) && act(
    () => api(`/api/economy/venuez/${v.id}/`, { method: "DELETE" }),
    "Called off. Everyone who asked can see that.",
  );

  const rate = async (booking) => {
    const who = booking ? `@${booking.visitor}` : "this night";
    const raw = window.prompt(`Rate ${who} 1–10`);
    const score = Number(raw);
    if (!raw || !Number.isFinite(score) || score < 1 || score > 10) return;
    await act(
      () => api(`/api/economy/venuez/${v.id}/rate/`, {
        method: "POST",
        body: { score: Math.round(score), ...(booking ? { booking: booking.id } : {}) },
      }),
      talk(P.venue_rated(Math.round(score))),
    );
    playSound("rating_given");
  };

  return (
    <div className="neon-frame space-y-3 p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold">{v.title}</p>
          <p className="text-xs text-white/55">
            by @{v.host}<ThoroughMark mark={v.host_mark} compact /> · <KindIcon size={11} className="inline" /> {kind.label}
            {v.category === "fitness" && <span className="ml-1 text-emerald-300">· {CATEGORY.fitness}</span>}
            {v.for_condition && !HIDE_HEALTH() && <span className="ml-1 text-emerald-300" title={v.for_condition_note}>· for people who share {v.for_condition}</span>}
            {v.distance_km != null && <span className="ml-1 text-white/60">· about {v.distance_km} km away</span>}
            {v.status === "cancelled" && (
              <span className="ml-1 text-mcz-ember">· called off</span>
            )}
          </p>
        </div>
        {/* "3/8" reads as easily as three taken as three left. Say which. */}
        <span className="pill flex shrink-0 items-center gap-1"
              title={`${v.capacity} seats in total`}>
          <Users size={11} /> {v.seats_left} left
        </span>
      </div>

      <p className="text-[11px] text-white/55">{kind.rule}</p>

      {v.description && (
        <p className="text-[12px] text-white/70"><MentionText text={v.description} /></p>
      )}

      <div className="space-y-1 text-[12px] text-white/65">
        <p className="flex items-center gap-1.5">
          <CalendarClock size={12} className="text-mcz-cyan" /> <DateLink day={v.starts_at}>{when(v.starts_at)}</DateLink> · {v.hours}h
        </p>
        <p className="flex items-center gap-1.5">
          <MapPin size={12} className="text-mcz-cyan" /> {v.area}
        </p>
        {/* The doorstep, or why it isn't here. A blank field reads as a bug;
            an absence with a reason reads as the safety rule it is. */}
        {v.address ? (
          <p className="flex items-center gap-1.5 text-emerald-300">
            <ShieldCheck size={12} /> {v.address}
          </p>
        ) : !v.mine && (
          <p className="text-[10px] text-white/50">
            {v.my_booking?.status === "requested"
              ? "The address comes when the host says yes."
              : "The area is public; the address is shared once you're accepted."}
          </p>
        )}
        {v.min_age > 0 && (
          <p className="text-[11px] text-mcz-gold">{v.min_age}+ only.</p>
        )}
      </div>

      {v.skills?.length > 0 && (
        <p className="text-[10px] text-white/55">The room's list: {v.skills.map(labelForSkill).join(", ")}</p>
      )}

      {/* The money, before anything is agreed to, from this viewer's side.
          This one is SPECULATIVE — the room's defaults — so it is dropped the
          moment a real figure exists: while the ask panel is open (that panel
          quotes what is actually being asked for) and once a booking is made
          (the booking carries the frozen quote). Two prices on one screen
          leaves a member working out which of them is the real one, and the
          speculative one is never the answer. */}
      {!asking && !v.my_booking && (
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
          <Quote q={v.quote} mine={v.mine} host={v.host} />
        </div>
      )}

      {/* ---- The visitor's side ------------------------------------------ */}
      {!v.mine && v.my_booking && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
          <span className="text-[12px] text-white/70">
            {BOOKING_LABEL[v.my_booking.status] || v.my_booking.status}
            {v.my_booking.quoted_cents > 0 && (
              <span className={`ml-1.5 ${v.my_booking.payer_is_host ? "text-emerald-300" : "text-mcz-ember"}`}>
                {v.my_booking.payer_is_host ? "+" : "−"}{money(v.my_booking.quoted_cents)} {MONEY}
              </span>
            )}
          </span>
          {!["cancelled", "attended", "declined"].includes(v.my_booking.status) && (
            <button className="re-btn !w-auto px-3 py-1 text-[11px]" disabled={busy}
                    onClick={() => cancelBooking(v.my_booking.id)}>
              Withdraw
            </button>
          )}
          <div className="w-full"><EscrowLine b={v.my_booking} /></div>
        </div>
      )}

      {!v.mine && !v.my_booking && (
        asking ? (
          <AskPanel venue={v} onFlash={onFlash}
                    onDone={() => { setAsking(false); onChanged(); }} />
        ) : (
          <div>
            <button className="neon-btn-primary !w-auto px-5" disabled={!v.can_book}
                    onClick={() => setAsking(true)}>
              <Plus size={14} /> Ask for a seat
            </button>
            {/* Every refusal is a sentence somebody can act on, so it is shown
                rather than the button silently doing nothing. */}
            {!v.can_book && v.why_not && (
              <p className="mt-1 text-[11px] text-white/60">{v.why_not}</p>
            )}
          </div>
        )
      )}

      {/* ---- The host's side --------------------------------------------- */}
      {v.mine && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-white/60">
              Who's asked ({v.bookings?.length || 0})
            </p>
            {!["cancelled", "done"].includes(v.status) && !editing && (
              <button className="re-btn !w-auto px-3 py-1 text-[11px]" disabled={busy}
                      onClick={startEdit}>
                Edit
              </button>
            )}
          </div>
          {editing && (
            <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <input className="neon-input !py-2 text-xs" placeholder="What is it?"
                     value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              <textarea className="neon-input !py-2 text-xs" placeholder="Description"
                        value={draft.description}
                        onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
              <input className="neon-input !py-2 text-xs" placeholder="Area — a city or neighbourhood (public)"
                     value={draft.area} onChange={(e) => setDraft({ ...draft, area: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <input className="neon-input !py-2 text-xs" type="datetime-local"
                       value={draft.starts_at} onChange={(e) => setDraft({ ...draft, starts_at: e.target.value })} />
                <input className="neon-input !py-2 text-xs" type="number" min="1" max="24"
                       placeholder="Hours" value={draft.hours}
                       onChange={(e) => setDraft({ ...draft, hours: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input className="neon-input !py-2 text-xs" type="number" min="1" max="500"
                       placeholder="Seats" value={draft.capacity}
                       onChange={(e) => setDraft({ ...draft, capacity: e.target.value })} />
                <input className="neon-input !py-2 text-xs" type="number" min="0" max="99"
                       placeholder="Minimum age (0 = anyone)" value={draft.min_age}
                       onChange={(e) => setDraft({ ...draft, min_age: e.target.value })} />
              </div>
              {v.kind === "spinaz" && (
                <input className="neon-input !py-2 text-xs" type="number" min="1" inputMode="numeric"
                       placeholder={`Entry per visitor, in ${SPINAZ}`} value={draft.spinaz_price}
                       onChange={(e) => setDraft({ ...draft, spinaz_price: e.target.value })} />
              )}
              {/* Each booking already made froze its own price at the moment
                  it was agreed, so none of this moves what anybody already
                  owes — only what the room says now and what the next person
                  to ask sees. */}
              <p className="text-[10px] text-white/50">
                Nobody who's already booked owes anything different — their price was
                locked in when they asked.
              </p>
              <div className="flex gap-2">
                <button className="neon-btn-primary !w-auto px-4 py-1.5 text-xs" disabled={busy}
                        onClick={saveEdit}>
                  Save
                </button>
                <button className="re-btn !w-auto px-4 py-1.5 text-xs" disabled={busy}
                        onClick={() => setEditing(false)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
          {v.bookings?.length ? (
            <ul className="space-y-2">
              {v.bookings.map((b) => (
                <BookingRow key={b.id} b={b} venue={v} busy={busy}
                            onRespond={respond} onRateGuest={rate} />
              ))}
            </ul>
          ) : (
            <p className="text-[12px] text-white/55">Nobody yet.</p>
          )}
          {v.status !== "cancelled" && (
            <button className="re-btn !w-auto px-3 py-1.5 text-xs" disabled={busy}
                    onClick={callOff}>
              Call it off
            </button>
          )}
        </div>
      )}

      {/* ---- Rating the night -------------------------------------------- */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
        <span className="text-[11px] text-white/60">
          {v.rating?.count > 0
            ? <>Rated {v.rating.median}/10 by {v.rating.count}</>
            : "Not rated yet"}
          {v.rating?.mine != null && (
            <span className="ml-1 text-mcz-cyan">· you gave {v.rating.mine}</span>
          )}
        </span>
        {v.rating?.can_rate ? (
          <button className="re-btn !w-auto px-3 py-1 text-[11px]" onClick={() => rate(null)}>
            <Star size={11} /> Rate the night
          </button>
        ) : (
          // Attendance-gated on purpose: somebody who wasn't in the room would
          // be rating the description, which is a score off form completeness.
          v.rating?.why_not && (
            <span className="text-[10px] text-white/30">{v.rating.why_not}</span>
          )
        )}
      </div>

      {/* Nothing is a dead end: a room full of people who could work together
          opens into the app that handles that. The server names the door. */}
      {v.open_in?.map((d) => (
        <button key={d.target}
                className="flex w-full items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-left hover:border-mcz-ember/40"
                onClick={() => goToSpot(d.app, d.target)}>
          <Handshake size={12} className="shrink-0 text-mcz-cyan" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12px] text-white/80">{d.label}</span>
            <span className="block text-[10px] text-white/50">{d.what}</span>
          </span>
          <ArrowRight size={12} className="shrink-0 text-white/25" />
        </button>
      ))}
    </div>
  );
}

function HostForm({ onCreated, onFlash }) {
  const talk = useSay();
  const [f, setF] = useState(() => seed("venuez", {
    title: "", area: "", address: "", kind: "performance", starts_at: "",
    hours: 2, basis: "hour", capacity: 1, min_age: 0, description: "",
    category: "music", spinaz_price: "", for_condition: "",
  }, ["kind", "basis", "category", "area", "hours"]));
  const [skills, setSkills] = useState([]);
  const [gates, setGates] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => {
    if (["kind", "basis", "category", "area", "hours"].includes(k)) remember(`venuez.${k}`, e.target.value);
    setF({ ...f, [k]: e.target.value });
  };

  async function create() {
    if (!f.title.trim() || !f.area.trim() || !f.starts_at) {
      onFlash("A room needs a title, an area and a time.");
      return;
    }
    setBusy(true);
    try {
      await api("/api/economy/venuez/", {
        method: "POST",
        body: {
          ...f,
          title: f.title.trim(), area: f.area.trim(), address: f.address.trim(),
          hours: Number(f.hours) || 1,
          capacity: Number(f.capacity) || 1,
          min_age: Number(f.min_age) || 0,
          for_condition: HIDE_HEALTH() ? "" : f.for_condition.trim(),
          spinaz_price: f.kind === "spinaz" ? Number(f.spinaz_price) || 0 : 0,
          skills, gates,
        },
      });
      setF({ ...f, title: "", address: "", description: "", starts_at: "", for_condition: "" });
      setSkills([]);
      onFlash(talk(P.venue_hosted));
      playSound("collab");
      onCreated();
    } catch (e) {
      onFlash(e.message || "Couldn't put that room up.");
      playSound("error");
    } finally { setBusy(false); }
  }

  return (
    <div data-tour="venuez-host" className="neon-frame space-y-3 p-4">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-white/60">
        Host a room
      </p>

      <input className="neon-input !py-2 text-xs" placeholder="What is it?"
             value={f.title} onChange={set("title")} />

      <select data-memo="own" className="neon-input !py-2 text-xs" value={f.category} onChange={set("category")}
              aria-label="What kind of room">
        <option value="music">Music room</option>
        <option value="fitness">🏋️ Fitness / lifting — a gym space or training session</option>
      </select>
<UsualHint field="venuez.category" value={f.category} onUse={(v) => { remember("venuez.category", v); setF({ ...f, category: v }); }} />

      <div className="space-y-1">
        <select aria-label="Kind of booking" data-memo="own" className="neon-input !py-2 text-xs" value={f.kind} onChange={set("kind")}>
          <option value="performance">{f.category === "fitness" ? "Training — they pay your Weightlifter rates" : "Performance — they come for you"}</option>
          <option value="session">Session 🤝 — you want the room full</option>
          <option value="free">Free — nobody pays</option>
          <option value="spinaz">SpinaZ entry {SPINAZ} — a flat price in SpinaZ</option>
        </select>
<UsualHint field="venuez.kind" value={f.kind} onUse={(v) => { remember("venuez.kind", v); setF({ ...f, kind: v }); }} />
        {f.kind === "spinaz" && (
          <input className="neon-input !py-2 text-xs" type="number" min="1" inputMode="numeric"
                 placeholder={`Entry per visitor, in ${SPINAZ}`} value={f.spinaz_price} onChange={set("spinaz_price")} />
        )}
        {/* Which way the money goes, said as you choose it rather than found
            out afterwards by whoever ends up owing. */}
        <p className="text-[10px] text-white/55">{(KIND[f.kind] || KIND.free).rule}</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <input className="neon-input !py-2 text-xs" type="datetime-local"
               value={f.starts_at} onChange={set("starts_at")} />
        <input className="neon-input !py-2 text-xs" type="number" min="1" max="24"
               placeholder="Hours" value={f.hours} onChange={set("hours")} />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <select aria-label="Pricing basis" data-memo="own" className="neon-input !py-2 text-xs" value={f.basis} onChange={set("basis")}>
          <option value="hour">Per hour</option>
          <option value="total">Agreed total</option>
        </select>
<UsualHint field="venuez.basis" value={f.basis} onUse={(v) => { remember("venuez.basis", v); setF({ ...f, basis: v }); }} />
        <input className="neon-input !py-2 text-xs" type="number" min="1" max="500"
               placeholder="Seats" value={f.capacity} onChange={set("capacity")} />
      </div>

      <input className="neon-input !py-2 text-xs" placeholder="Area — a city or neighbourhood (public)"
             value={f.area} onChange={set("area")} />
      <div className="space-y-1">
        <input className="neon-input !py-2 text-xs" placeholder="Address — the doorstep (optional)"
               value={f.address} onChange={set("address")} />
        {/* The safety rule, at the field it governs, so nobody has to trust
            that we do the right thing with it. */}
        <p className="text-[10px] text-white/50">
          Only people whose booking you ACCEPT ever see this. It is never on the
          listing.
        </p>
      </div>

      {!HIDE_HEALTH() && (
        <div className="space-y-1" data-tour="venuez-for-condition">
          <input className="neon-input !py-2 text-xs" maxLength={80} placeholder="A room for people who share… (optional, e.g. Asthma)"
                 value={f.for_condition} onChange={set("for_condition")} />
          <p className="text-[10px] text-white/45">
            A theme you name, not a check: any adult can come, you see nothing about who does beyond their booking, and
            members under 18 never see the room. Naming one makes it 18+. It can't be used to keep anyone out.
          </p>
        </div>
      )}

      <div className="space-y-1">
        <input className="neon-input !py-2 text-xs" type="number" min="0" max="99"
               placeholder="Minimum age (0 = anyone)"
               value={f.min_age} onChange={set("min_age")} />
        <p className="text-[10px] text-white/50">
          Enforced at the door and again when you accept, not left to a line in
          the description.
        </p>
      </div>

      <textarea className="neon-input !py-2 text-xs" rows={3} placeholder="Anything else?"
                value={f.description} onChange={set("description")} />

      <RangeGates requirements value={gates} onChange={setGates} title="Who can ask for a seat" />

      {/* The host is naming what they want visitors to BRING, not skills they hold, so the
          whole catalogue stays here; every picker that names the member's OWN skills reads
          their profile instead. */}
      <SkillsUsed source="catalogue" value={skills} onChange={setSkills} label="What's on offer here" />
      <p className="text-[10px] leading-relaxed text-white/50">
        {f.kind === "session"
          ? "On a session this is what you're asking people to bring — each visitor's "
            + "own rates price what you'll owe them."
          : f.kind === "performance"
            ? "On a performance these price off YOUR rates, and that is what a visitor pays."
            : f.kind === "spinaz"
              ? `The entry is the flat ${SPINAZ} price above, so these describe the room rather than price it.`
              : "Nobody pays for a free room, so these are description rather than price."}
        {f.category === "fitness" && f.kind === "performance" &&
          " Add the Weightlifter persona in ProfileZ and price skills like Personal Training or Gym Space — those rates are what visitors pay."}
      </p>

      <button className="neon-btn-primary !w-auto px-5" onClick={create} disabled={busy}>
        {busy ? <Loader2 className="animate-spin" size={14} /> : <Plus size={14} />}
        {" "}Put the room up
      </button>
      <p className="text-[10px] text-white/50">
        Hosting costs nothing. Money moves per the rule above, once somebody is in.
      </p>
    </div>
  );
}

export default function VenueZ() {
  const [venues, setVenues] = useState(null);
  const [msg, setMsg] = useState("");
  const [tab, setTab] = useState("rooms");
  const [cat, setCat] = useState("");
  // "Within N km" — measured by the server between two positions members chose to share.
  const [km, setKm] = useState("");
  const [near, setNear] = useState(null);
  const [forTerm, setForTerm] = useState("");
  const [forQ, setForQ] = useState("");
  useEffect(() => { const t = setTimeout(() => setForQ(forTerm.trim()), 400); return () => clearTimeout(t); }, [forTerm]);

  // BodieZ's session summary hands over {category: "fitness"} so a lifter
  // lands on gym rooms rather than open mics.
  useEffect(() => onHandoff("venuez", (p) => {
    if (p.category) setCat(p.category);
    setTab("rooms");
  }), []);

  const load = useCallback(async () => {
    try {
      const q = new URLSearchParams();
      if (cat) q.set("category", cat);
      if (km) q.set("max_km", km);
      if (forQ && !HIDE_HEALTH()) q.set("for", forQ);
      const d = await api(`/api/economy/venuez/${q.toString() ? `?${q}` : ""}`);
      setVenues(asList(d?.venues ?? d));
      setNear(d?.near || null);
    } catch (e) {
      setMsg(e.message || "Couldn't load VenueZ.");
      setVenues([]);
    }
  }, [cat, km, forQ]);

  useEffect(() => { load(); }, [load]);

  const flash = (m) => { setMsg(m); setTimeout(() => setMsg(""), 4000); };

  const mine = (venues || []).filter((v) => v.mine);
  const theirs = (venues || []).filter((v) => !v.mine);

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-4">
        <IconImg icon="venuez.png" alt="VenueZ" className="h-16 w-16 rounded-2xl shadow-neon" />
        <div>
          <h2 className="font-display text-3xl font-extrabold" style={{ color: "#facc15" }}>
            VenueZ
          </h2>
          <p className="text-sm text-white/60">
            CollabZ when everyone's in the same room. Whoever receives the skill
            pays for it, and the price comes from whoever brings it.
          </p>
        </div>
      </header>

      {msg && <p className="rounded-lg bg-white/5 px-3 py-2 text-sm text-mcz-gold">{msg}</p>}

      <div className="flex gap-2">
        {[["rooms", `Rooms${theirs.length ? ` (${theirs.length})` : ""}`],
          ["mine", `Yours${mine.length ? ` (${mine.length})` : ""}`],
          ["host", "Host one"]].map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)}
                  className={`pill ${tab === k ? "!border-mcz-gold/60 !text-mcz-gold" : ""}`}>
            {label}
          </button>
        ))}
      </div>

      {tab !== "host" && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter rooms">
          {[["", "All"], ["music", "Music"], ["fitness", CATEGORY.fitness]].map(([k, label]) => (
            <button key={k || "all"} onClick={() => setCat(k)} aria-pressed={cat === k}
                    className={`pill !py-1 text-xs ${cat === k ? "!border-emerald-400/60 !text-emerald-300" : ""}`}>
              {label}
            </button>
          ))}
        </div>
      )}

      {tab !== "host" && (
        <div className="space-y-1" data-tour="venuez-near">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Distance">
            <span className="text-xs text-white/50">Within</span>
            {[["", "Any distance"], ["10", "10 km"], ["25", "25 km"], ["50", "50 km"], ["100", "100 km"]].map(([k, label]) => (
              <button key={k || "any"} onClick={() => setKm(k)} aria-pressed={km === k}
                      className={`pill !py-1 text-xs ${km === k ? "!border-emerald-400/60 !text-emerald-300" : ""}`}>
                {label}
              </button>
            ))}
          </div>
          {/* The server says why a filter can't run, and what it left out — never a silent
              shorter list. Your own rooms always show. */}
          {near?.note && (
            <p className="text-[11px] text-white/55">
              {near.note}{" "}
              <button className="text-mcz-cyan underline" onClick={() => goToSpot("profilez", "location-share")}>
                Turn it on
              </button>
            </p>
          )}
          {km && near?.viewer_shares && (near.hidden_far > 0 || near.hidden_no_location > 0) && (
            <p className="text-[11px] text-white/45">
              {near.hidden_far > 0 && `${near.hidden_far} farther than ${km} km left out. `}
              {near.hidden_no_location > 0 && `${near.hidden_no_location} left out because the host hasn't shared a location, so the distance can't be measured.`}
            </p>
          )}
        </div>
      )}

      {tab !== "host" && !HIDE_HEALTH() && (
        <div className="space-y-1" data-tour="venuez-for">
          <input className="neon-input w-full !py-2 text-xs" placeholder="Rooms for people who share… e.g. asthma"
                 value={forTerm} onChange={(e) => setForTerm(e.target.value)} />
          <p className="text-[11px] text-white/45">Themes hosts chose to name. Any adult can come; nothing about you is checked.</p>
        </div>
      )}

      {venues === null && (
        <p className="flex items-center gap-2 text-white/50">
          <Loader2 className="animate-spin" size={16} /> Loading…
        </p>
      )}

      {tab === "host" && <HostForm onCreated={() => { load(); setTab("mine"); }} onFlash={flash} />}

      {tab === "rooms" && venues && (
        <div data-tour="venuez-rooms" className="space-y-3">
          {theirs.length === 0 ? (
            <p className="text-sm text-white/60">
              No rooms coming up. Put one up and it lands here for everyone else.
            </p>
          ) : theirs.map((v) => (
            <Venue key={v.id} v={v} onChanged={load} onFlash={flash} />
          ))}
        </div>
      )}

      {tab === "mine" && venues && (
        <div className="space-y-3">
          {mine.length === 0 ? (
            <Empty text="You haven't put a room up yet." action="Put one up" onAction={() => goToSpot("venuez", "venuez-host")} />
          ) : mine.map((v) => (
            <Venue key={v.id} v={v} onChanged={load} onFlash={flash} />
          ))}
        </div>
      )}
    </div>
  );
}
