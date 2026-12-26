// CollabZ — escrowed collaboration deals, wired to the API that exists.
//
// PostZ is for show. CollabZ is where a showcase turns into work somebody gets
// paid for, and the escrow is the trust primitive that lets a stranger take
// the first deal: what each payer owes is HELD by the deal, not handed over,
// until the payers release it.
//
// This tab used to call `/api/collabz/` — a collab-call board with roles,
// geolocation and an "I'm in" button. None of that exists on the server; the
// real endpoint is `/api/economy/collab/` and it is a settlement, not a notice
// board. (The call board is a genuine idea with no backend at all. It needs
// building, not faking.)
//
// Every money figure is stated BEFORE the button that moves it, per the
// cost/gain rule — a price you discover by paying it is a bill.
import Term from "../components/Term.jsx";
import CreditsWaiting from "../components/CreditsWaiting.jsx";
import CrewPicker from "../components/CrewPicker.jsx";
import SkillSplit from "../components/SkillSplit.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import PartnerzMark from "../components/PartnerzMark.jsx";
import DealCard, { dealGroup } from "../components/DealCard.jsx";
import { celebratePartnerz } from "../milestones.js";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight, Check, Clock, Disc3, Handshake, Image as ImageIcon, Loader2, Mic, Music, Plus,
  Scale, Send, ShieldCheck, Star, X,
} from "lucide-react";
import { api } from "../api.js";
import { useSay } from "../voice.js";
import { P } from "../phrases.js";
import { playSound } from "../sound.js";
import { asList } from "../shape.js";
import { goToSpot, openMember } from "../goto.js";
import { onHandoff } from "../handoff.js";
import { hasBlobs, primaryMedia, storageNote, uploadWork } from "../uploadWork.js";
import CollabFiles from "../CollabFiles.jsx";
import CollabSpace from "../components/CollabSpace.jsx";
import AdvancePay from "../components/AdvancePay.jsx";
import { IconImg } from "../IconImg.jsx";
import { ENERGY, MONEY, SPINAZ } from "../resources.js";
import { labelForSkill, skillQuoteLine } from "../personaSkills.js";
import Refused, { isInsufficient } from "../Refused.jsx";
import RangeGates from "../RangeGates.jsx";
import MediaFields from "../MediaFields.jsx";
import SkillsUsed from "../SkillsUsed.jsx";
import MentionText from "../MentionParser.jsx";
import MemberName from "../MemberName.jsx";
import ThoroughMark from "../components/ThoroughMark.jsx";
import { loadLimits } from "../limits.js";
import { coverMb, size } from "../collabSpace.js";
import { seed, remember } from "../remember.js";
import UsualHint from "../components/UsualHint.jsx";

const money = (cents) => `$${((cents || 0) / 100).toFixed(2)}`;
const STATUS_LABEL = {
  draft: "Draft — not funded yet", funded: "Funded — held in escrow",
  delivered: "Delivered — awaiting release", released: "Released",
  disputed: "Disputed", refunded: "Refunded", cancelled: "Cancelled",
};

function Amount({ cents, currency }) {
  return currency === "spinaz"
    ? <span>{cents} {SPINAZ}</span>
    : <span>{money(cents)} {MONEY}</span>;
}

// The escrow window, before the money goes in rather than after.
//
// The server has shipped `auto_release_days` since CollabZ was written and no
// screen ever read it — so a payer funded a deal without being told how long
// their cash sits or when their last chance to dispute it closes. That is the
// cost/gain rule broken on the most expensive button in the app: the cost of
// funding is not only the amount, it is the amount AND the days.
//
// It is also where PartnerZ becomes visible. A window that is quietly four
// days shorter than the one on the card beside it reads as a bug; named, it
// is the only thing being somebody's PartnerZ is worth.
function EscrowWindow({ deal }) {
  const days = deal.auto_release_days;
  if (!days) return null;
  const base = deal.auto_release_default_days;
  return (
    <p className="text-[11px] text-white/50">
      <Clock size={11} className="mr-1 inline align-[-1px]" />
      Releases itself {days} day{days === 1 ? "" : "s"} after it's funded unless
      somebody <Term k="dispute">disputes</Term> it. <Term k="escrow">What is escrow?</Term>
      {deal.auto_release_partnerz && base > days && (
        <span className="text-emerald-300">
          {" "}<Term k="partnerz">PartnerZ</Term> — {base - days} days sooner than usual, because you've
          finished work together before.
        </span>
      )}
    </p>
  );
}

function Deal({ deal, onAction, onRate, onDistribute, onFlash, onPatch, busy }) {
  const cur = deal.currency;
  const me = deal.participants.find((p) => p.username === deal.__me) || {};
  const held = cur === "spinaz" ? deal.held_spinaz : deal.held_cents;

  const act = (verb) => onAction(deal.id, verb);

  // Mirrors the server's own gate (collab.py: CollabDetailView.patch) so the
  // button only ever appears when the request would actually succeed — the
  // server still decides for real, this just keeps the member from pressing
  // a door that's already closed.
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);
  const othersResponded = deal.participants.some(
    (p) => p.username !== deal.initiator && (p.accepted_at || p.funded));
  const canEdit = deal.mine && deal.status === "draft" && !othersResponded;

  function startEdit() {
    setDraft({
      title: deal.title, description: deal.description,
      worths: Object.fromEntries(deal.participants.map((p) => [p.username, (p.worth_cents / 100).toString()])),
    });
    setEditing(true);
  }
  async function saveEdit() {
    const cents = (v) => Math.max(0, Math.round(Number(v || 0) * 100));
    const ok = await onPatch(deal.id, {
      title: draft.title.trim(), description: draft.description.trim(),
      worths: Object.fromEntries(Object.entries(draft.worths).map(([u, v]) => [u, cents(v)])),
    });
    if (ok) setEditing(false);
  }

  return (
    <div className="neon-frame space-y-3 p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold">{deal.title || "Untitled deal"}</p>
          <PartnerzMark pairs={deal.partnered} />
          <p className="text-xs text-white/55">
            by <button className="hover:underline" onClick={() => openMember(deal.initiator)}>@{deal.initiator}</button>
            <ThoroughMark mark={deal.marks?.[deal.initiator]} compact />
            {" · "}{STATUS_LABEL[deal.status] || deal.status}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {held > 0 && (
            <span className="pill flex items-center gap-1 !text-emerald-300">
              <ShieldCheck size={11} /> <Amount cents={held} currency={cur} /> held
            </span>
          )}
          {canEdit && !editing && (
            <button className="text-white/55 hover:text-white" onClick={startEdit} title="Fix a typo in the title, brief or worth">
              Edit
            </button>
          )}
        </div>
      </div>

      {editing && (
        <div className="space-y-2 rounded-xl border border-mcz-cyan/25 bg-black/30 p-3">
          <input className="neon-input" placeholder="Title" value={draft.title}
                 onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          <textarea className="neon-input" rows={2} placeholder="Brief" value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          {deal.participants.map((p) => (
            <label key={p.username} className="flex items-center justify-between gap-2 text-[11px] text-white/60">
              @{p.username}'s contribution is worth
              <input className="neon-input !w-28 !py-1" inputMode="decimal" value={draft.worths[p.username] ?? ""}
                     onChange={(e) => setDraft({ ...draft, worths: { ...draft.worths, [p.username]: e.target.value } })} />
            </label>
          ))}
          <div className="flex gap-2">
            <button className="neon-btn-primary !w-auto px-3 py-1.5 text-xs" onClick={saveEdit} disabled={busy}>Save</button>
            <button className="neon-btn-ghost !w-auto px-3 py-1.5 text-xs" onClick={() => setEditing(false)}>Cancel</button>
          </div>
          <p className="text-[10px] text-white/50">
            This stays editable only until someone else accepts the deal or funds their share — once they have, the numbers are theirs too and this door closes.
          </p>
        </div>
      )}

      {/* Back to where it came from. A deal that can't point at the post it
          grew out of is a dead end in the direction people travel. */}
      {deal.source_post && (
        <button
          className="flex w-full items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-left hover:border-mcz-ember/40"
          onClick={() => goToSpot("postz", "feed")}
        >
          <Music size={12} className="shrink-0 text-mcz-cyan" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12px] text-white/80">
              From “{deal.source_post.title}”
            </span>
            <span className="block text-[10px] text-white/50">@{deal.source_post.author} · in PostZ</span>
          </span>
          <ArrowRight size={12} className="shrink-0 text-white/25" />
        </button>
      )}

      {/* The work. A deal you can't hear is a settlement about nothing. */}
      {(deal.media_url || deal.image_url || deal.description || deal.lyrics) && (
        <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-2">
          {deal.description && <p className="text-[12px] text-white/70"><MentionText text={deal.description} /></p>}
          {deal.media_url && (
            deal.media_type === "video"
              ? <video src={deal.media_url} controls className="w-full rounded-lg" />
              : <audio src={deal.media_url} controls className="w-full" />
          )}
          {deal.image_url && <img src={deal.image_url} alt="" className="w-full rounded-lg" />}
          {deal.lyrics && (
            <details>
              <summary className="cursor-pointer text-[11px] text-white/60">Lyrics / script</summary>
              <p className="mt-1 whitespace-pre-wrap text-[12px] text-white/70">{deal.lyrics}</p>
            </details>
          )}
        </div>
      )}

      {deal.split_mode === "rating" && (
        <div className="rounded-lg border border-mcz-gold/25 bg-mcz-gold/5 px-3 py-2">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-mcz-gold">
            <Scale size={12} /> Split by contribution rating
          </p>
          <p className="mt-1 text-[10px] leading-relaxed text-white/60">
            At release the pot is re-cut by what people outside the deal judged each person
            contributed. It needs {deal.rating_min_raters} raters — under that it pays the agreed
            worth instead. Nobody on the deal can rate it.
          </p>
          {deal.split_snapshot?.reason && (
            <p className="mt-1 text-[10px] text-white/60">{deal.split_snapshot.reason}</p>
          )}
        </div>
      )}

      {deal.i_am_participant && <CollabSpace dealId={deal.id} me={deal.__me} />}
      {/* v1 down, v2 up — the deal is where the work actually passes. */}
      {deal.i_am_participant && <CollabFiles dealId={deal.id} onFlash={onFlash} />}

      {deal.i_am_participant && (deal.media_url || deal.image_url) && (
        <button className="flex items-center gap-1.5 text-[11px] text-white/60 hover:text-mcz-cyan"
                onClick={() => onDistribute(deal.id)}
                title="Fill a release from this deal — the master, cover and lyrics are already here">
          <Disc3 size={12} /> Distribute this
        </button>
      )}

      {deal.i_am_participant && !deal.mine && ["draft", "funded", "delivered", "disputed"].includes(deal.status) && (
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2 text-[11px] text-white/60">
          {me.accepted_at ? (
            <>
              You've accepted this collab, so you can message the others on it (and call, when you are both on StatZ).
              <button className="ml-2 underline" disabled={busy} onClick={() => onAction(deal.id, "accept", { accept: false })}>Withdraw</button>
            </>
          ) : (
            <>
              @{deal.initiator} put you on this. Accepting lets everyone on it message you — including members in a different age group, which is
              not allowed anywhere else — and you can withdraw at any time.
              <button className="ml-2 rounded bg-mcz-cyan/20 px-2 py-0.5 text-mcz-cyan" disabled={busy} onClick={() => onAction(deal.id, "accept", { accept: true })}>Accept</button>
            </>
          )}
        </div>
      )}

      <ul className="space-y-1">
        {deal.participants.map((p) => (
          <li key={p.username} className="flex items-center justify-between gap-2 text-[12px]">
            <span className="flex min-w-0 items-center">
              <MemberName username={p.username} className="truncate text-white/75" />
              <ThoroughMark mark={deal.marks?.[p.username]} compact />
            </span>
            <span className="flex shrink-0 items-center gap-2 text-[11px]">
              {p.pays_cents > 0 && (
                <span className="text-mcz-ember">−<Amount cents={p.pays_cents} currency={cur} /></span>
              )}
              {p.receives_cents > 0 && (
                <span className="text-emerald-300">+<Amount cents={p.receives_cents} currency={cur} /></span>
              )}
              {p.funded && <Check size={11} className="text-emerald-300" />}
              {/* Rate what they did — but only if you're not on the deal. */}
              {deal.split_mode === "rating" && !deal.i_am_participant && deal.rating_keys?.[p.username] && (
                <button className="text-white/30 hover:text-mcz-gold"
                        title={`Rate @${p.username}'s contribution`}
                        onClick={() => onRate(deal.rating_keys[p.username], p.username)}>
                  <Star size={11} />
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>

      <SkillSplit dealId={deal.id} names={(deal.participants || []).map((p) => p.username).filter(Boolean)} />
      {["draft", "funded", "delivered"].includes(deal.status) && <EscrowWindow deal={deal} />}
      <AdvancePay deal={deal} onAction={onAction} busy={busy} />

      <div className="flex flex-wrap gap-2">
        {deal.status === "draft" && me.pays_cents > 0 && (
          <button className="neon-btn-primary !w-auto px-4 py-2 text-xs"
                  onClick={() => act("fund")} disabled={busy}>
            Fund your share — <Amount cents={me.pays_cents} currency={cur} />
            {deal.stake_spinaz ? <> + {deal.stake_spinaz} {SPINAZ} stake</> : null}
          </button>
        )}
        {deal.status === "funded" && deal.i_am_participant && (
          <button className="re-btn !w-auto px-4 py-2 text-xs" onClick={() => act("deliver")} disabled={busy}>
            <Send size={13} /> Mark delivered
          </button>
        )}
        {deal.status === "delivered" && deal.i_am_payer && (
          <button className="neon-btn-primary !w-auto px-4 py-2 text-xs" onClick={() => act("release")} disabled={busy}>
            <Handshake size={13} /> Release the escrow
          </button>
        )}
        {["funded", "delivered"].includes(deal.status) && deal.i_am_payer && (
          <button className="re-btn !w-auto px-3 py-2 text-xs !text-mcz-ember"
                  onClick={() => act("dispute")} disabled={busy}>
            <X size={13} /> Dispute
          </button>
        )}
        {/* The /refund/ door existed on the server the whole time with
            nothing here calling it — not even for a payer, who the copy on
            the Start a deal form already promised could cancel. Shown to
            whoever the server will actually let press it: a payer any time
            before delivery, or the deal's own starter while it's still a
            draft nobody has responded to (they may not be a payer at all —
            they could be the one getting paid). */}
        {deal.status === "draft" && (deal.mine || me.pays_cents > 0) && (
          <button className="re-btn !w-auto px-3 py-2 text-xs !text-mcz-ember"
                  onClick={() => act("refund")} disabled={busy}>
            <X size={13} /> Withdraw this deal
          </button>
        )}
        {["funded", "disputed"].includes(deal.status) && me.pays_cents > 0 && (
          <button className="re-btn !w-auto px-3 py-2 text-xs !text-mcz-ember"
                  onClick={() => act("refund")} disabled={busy}>
            <X size={13} /> Cancel — refund what's held
          </button>
        )}
      </div>
    </div>
  );
}

export default function CollabZ() {
  const talk = useSay();
  const [deals, setDeals] = useState(null);
  const [dealTab, setDealTab] = useState("all");
  const [newest, setNewest] = useState(true);
  const [openDeal, setOpenDeal] = useState(null);
  const [me, setMe] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(() => seed("collabz", { title: "", currency: "money", partner: "", mine: "", theirs: "",
                                     description: "", split_mode: "rating" }, ["currency"]));
  // A member card's "Collab" lands here with the partner already filled in.
  useEffect(() => onHandoff("collabz", (p) => {
    if (p.partner) setForm((f) => ({ ...f, partner: String(p.partner) }));
    if (p.title) setForm((f) => ({ ...f, title: String(p.title).slice(0, 160) }));
    // A file handed over by the Doors bar arrives already hosted: its address goes into
    // the slot, so nothing is uploaded twice.
    const files = {};
    for (const slot of ["audio", "video", "image"]) if (p[`${slot}_url`]) files[`${slot}_url`] = String(p[`${slot}_url`]);
    if (Object.keys(files).length) setWork((w) => ({ ...w, ...files }));
  }), []);
  const [work, setWork] = useState({});
  const [storage, setStorage] = useState(null);
  const [gates, setGates] = useState({});
  // The refusal body when the deal costs more ⚡ than they hold.
  const [short, setShort] = useState(null);
  // The skills the starter is bringing, and the server's price for them.
  const [skills, setSkills] = useState([]);
  // "My plan covers this collab's files". Ticked from the start on a paid plan, because that is the plan that helps the other person.
  const [plan, setPlan] = useState(null);
  const [coverPick, setCoverPick] = useState(null);
  const covers = coverPick ?? (!!plan && plan.tier !== "free");
  useEffect(() => { loadLimits().then(setPlan).catch(() => {}); }, []);
  const [cost, setCost] = useState(null);

  useEffect(() => {
    const q = skills.length ? `?skills=${encodeURIComponent(skills.join(","))}` : "";
    api(`/api/economy/postz/cost/${q}`).then(setCost).catch(() => setCost(null));
  }, [skills]);

  const { user } = useAuth();
  const load = useCallback(async () => {
    try {
      const d = await api("/api/economy/collab/");
      const list = asList(d?.deals ?? d);
      setDeals(list);
      celebratePartnerz(list, user?.username, "collab");
    } catch (e) {
      setMsg(e.message || "Couldn't load CollabZ.");
      setDeals([]);
    }
  }, []);

  useEffect(() => {
    api("/api/auth/me/").then((m) => setMe(m?.username || "")).catch(() => {});
    load();
  }, [load]);

  async function rateContributor(itemKey, username) {
    const raw = window.prompt(`Rate @${username}'s contribution 1–10`);
    const score = Number(raw);
    if (!raw || !Number.isFinite(score) || score < 1 || score > 10) return;
    try {
      await api("/api/economy/social/rate/", {
        method: "POST", body: { item: itemKey, action: "rate", score: Math.round(score) },
      });
      playSound("rating_given");
      setMsg(talk(P.collab_rated(username, Math.round(score))));
      load();
    } catch (e) { setMsg(e.message || "Couldn't rate that."); }
  }

  // "CollabZ needs distribution most" — a deal is where the finished master
  // usually lands, so the release is filled from it rather than retyped.
  async function distribute(id) {
    try {
      const r = await api(`/api/economy/collab/${id}/distribute/`, { method: "POST", body: {} });
      setMsg(r.ready
        ? `Release ready — "${r.title}" by ${r.artist_name}, filled in from this deal.`
        : `Release started. It still needs ${r.missing.join(", ")}.`);
      // The release lives in DistributeZ — open it there rather than leaving
      // a release nobody can find.
      goToSpot("distributez", "distributez-releases");
    } catch (e) { setMsg(e.message || "Couldn't start that release."); }
  }

  async function action(id, verb, body = {}) {
    setBusy(true); setMsg("");
    try {
      await api(`/api/economy/collab/${id}/${verb}/`, { method: "POST", body });
      await load();
    } catch (e) { setMsg(e.message || "That didn't go through."); }
    finally { setBusy(false); }
  }

  async function patchDeal(id, body) {
    setBusy(true); setMsg("");
    try {
      await api(`/api/economy/collab/${id}/`, { method: "PATCH", body });
      await load();
      return true;
    } catch (e) { setMsg(e.message || "Couldn't save that."); return false; }
    finally { setBusy(false); }
  }

  async function create() {
    setBusy(true); setMsg(""); setShort(null);
    try {
      const cents = (v) => Math.max(0, Math.round(Number(v || 0) * 100));
      // Host the recording before the deal is written, and let a refused
      // upload fail the whole thing — a deal whose work went missing is worse
      // than a deal that wasn't created.
      if (hasBlobs(work)) setMsg("Uploading the work…");
      const { work: hosted, storage: st } = await uploadWork(work);
      if (st) setStorage(st);
      await api("/api/economy/collab/", {
        method: "POST",
        body: {
          title: form.title.trim(),
          currency: form.currency,
          description: form.description.trim(),
          split_mode: form.split_mode,
          gates,
          cover_files: covers,
          // Uploaded above, so these are hosted URLs. They used to be blanked
          // whenever a blob was present — a recorded take was captured, shown
          // back, and then silently dropped on submit.
          ...primaryMedia(hosted),
          image_url: hosted.image_url || "",
          lyrics: hosted.lyrics || "",
          participants: [
            { username: me, worth_cents: cents(form.mine) },
            { username: form.partner.trim(), worth_cents: cents(form.theirs) },
          ],
          skills,
        },
      });
      setForm({ ...form, title: "", partner: "", mine: "", theirs: "", description: "" });
      setWork({}); setGates({}); setSkills([]);
      setMsg(talk(P.collab_drafted));
      // Only once the deal actually exists — a refused draft is not a collab.
      playSound("collab");
      load();
    } catch (e) {
      // A priced refusal stays on screen with the way out; a flash would not.
      if (isInsufficient(e)) { setShort(e); playSound("error"); return; }
      setMsg(e.message || "Couldn't create that deal."); playSound("error");
    }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <CreditsWaiting />
      <header className="flex items-center gap-4">
        <IconImg icon="collabz.png" alt="CollabZ" className="h-16 w-16 rounded-2xl shadow-neon" />
        <div>
          <h2 className="font-display text-3xl font-extrabold" style={{ color: "#facc15" }}>CollabZ</h2>
          <p className="text-sm text-white/60">
            PostZ is for show. This is where it becomes work — <Term k="escrow">escrowed</Term>, so a stranger can take the first deal.
          </p>
        </div>
      </header>

      {msg && <p className="rounded-lg bg-white/5 px-3 py-2 text-sm text-mcz-gold">{msg}</p>}

      <div data-tour="collabz-deals" className="space-y-3">
      {deals === null ? (
        <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p>
      ) : deals.length === 0 ? (
        <p className="text-sm text-white/60">
          No deals yet. Start one below — or open a track in PostZ and take it straight here.
        </p>
      ) : (
        <>
          <div role="tablist" aria-label="Deals" className="flex flex-wrap items-center gap-1.5">
            {[["all", "All"], ["active", "Active"], ["completed", "Completed"], ["draft", "Draft"]].map(([k, t]) => (
              <button key={k} role="tab" aria-selected={dealTab === k} onClick={() => setDealTab(k)}
                className={`rounded-full border px-4 py-1.5 text-[14px] ${dealTab === k ? "border-violet-400 bg-violet-500/20 text-violet-200" : "border-transparent text-white/65"}`}>{t}</button>
            ))}
            <button onClick={() => setNewest((v) => !v)} className="ml-auto text-[13px] text-white/65">Sort by: {newest ? "Newest" : "Oldest"}</button>
          </div>
          {(() => {
            const shown = deals.filter((d) => dealTab === "all" || dealGroup(d.status) === dealTab)
              .sort((a, b) => (newest ? -1 : 1) * String(a.created_at).localeCompare(String(b.created_at)));
            return shown.length === 0
              ? <p className="text-sm text-white/60">No {dealTab} deals.</p>
              : (
                <div className="space-y-3">
                  {shown.map((d) => (
                    <div key={d.id} className="space-y-3">
                      <DealCard deal={d} me={me} open={openDeal === d.id} onToggle={() => setOpenDeal(openDeal === d.id ? null : d.id)} />
                      {openDeal === d.id && (
                        <Deal deal={{ ...d, __me: me }} onAction={action} onRate={rateContributor}
                              onDistribute={distribute} onFlash={setMsg} onPatch={patchDeal} busy={busy} />
                      )}
                    </div>
                  ))}
                </div>
              );
          })()}
          <button onClick={() => goToSpot("collabz", "collabz-start")}
            className="flex w-full items-center gap-3 rounded-2xl bg-violet-600 px-4 py-3 text-left text-white">
            <span className="text-2xl leading-none">＋</span>
            <span className="min-w-0 flex-1"><span className="block text-[17px] font-bold">Start a New Deal</span>
              <span className="block text-[13px] text-white/80">Create a new collaboration and secure your split.</span></span>
            <span aria-hidden="true">›</span>
          </button>
        </>
      )}
      </div>

      <div className="neon-frame space-y-3 p-5" data-tour="collabz-start">
        <h3 className="font-semibold">Start a deal</h3>
        <p className="text-[11px] text-white/60">
          Each side names what their contribution is worth. Everyone pays an equal share of everyone
          else's worth, and the total is held until it's released — nobody hands money to a stranger
          on trust.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="neon-input sm:col-span-2" placeholder="What are we making?"
                 value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <select data-memo="own" aria-label="Escrow currency" className="neon-input" value={form.currency}
                  onChange={(e) => { remember("collabz.currency", e.target.value); setForm({ ...form, currency: e.target.value }); }}>
            <option value="money">Money {MONEY}</option>
            <option value="spinaz">SpinaZ {SPINAZ}</option>
          </select>
<UsualHint field="collabz.currency" value={form.currency} onUse={(v) => { remember("collabz.currency", v); setForm({ ...form, currency: v }); }} />
          <p className="text-[11px] text-white/60 sm:col-span-2">
            {form.currency === "spinaz"
              ? `Each payer's share is held in escrow in ${SPINAZ} SpinaZ, not cash. (Escrow: money held by the platform until the work is delivered and released.)`
              : `Each payer's share is held in escrow in real cash ${MONEY} from their balance.`}
            {" "}A payer can cancel for a refund of what they funded before the work is delivered, or while a dispute is open.
          </p>
          <input className="neon-input" placeholder="Their username" data-tour="collabz-partner"
                 value={form.partner} onChange={(e) => setForm({ ...form, partner: e.target.value })} />
          <CrewPicker current={form.partner} onPick={(u) => setForm({ ...form, partner: u })} />
          <input className="neon-input" inputMode="decimal" placeholder="Your contribution is worth"
                 value={form.mine} onChange={(e) => setForm({ ...form, mine: e.target.value })} />
          <input className="neon-input" inputMode="decimal" placeholder="Theirs is worth"
                 value={form.theirs} onChange={(e) => setForm({ ...form, theirs: e.target.value })} />
          <textarea className="neon-input sm:col-span-2" rows={2} placeholder="What's the brief?"
                    value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>

        {/* The work, in the same format PostZ uses. */}
        <MediaFields value={work} onChange={setWork} label="The work" />
        {storage && <p className="text-[10px] text-white/50">{storageNote(storage)}</p>}

        {/* Who can be on it — RequirementZ: the same ranges and minimum RankZ that search and BattleZ use. */}
        <RangeGates requirements value={gates} onChange={setGates} title="Who can be on this deal" />

        <label className="flex items-start gap-2 text-[11px] text-white/55">
          <input type="checkbox" className="mt-0.5"
                 checked={form.split_mode === "rating"}
                 onChange={(e) => setForm({ ...form, split_mode: e.target.checked ? "rating" : "worth" })} />
          <span>
            Split the pot by <span className="text-mcz-gold">contribution rating</span> instead of the
            agreed worth. At release it's re-cut by what people outside the deal judged each person
            did — and if too few of them rated, it pays the agreed worth instead. Nobody on the deal
            can rate it.
          </span>
        </label>
        {plan && (
          <label className="flex items-start gap-2 text-[11px] text-white/70" data-tour="collabz-cover">
            <input type="checkbox" className="mt-0.5" checked={covers} onChange={(e) => setCoverPick(e.target.checked)} />
            <span><b className="text-white">🤝 My plan covers this collab's files.</b> Everybody on it can send files up to {size(plan.upload_mb || 0)} each.
              {plan.tier === "free" ? " Premium and StatZ cover much bigger ones." : " That comes with your plan, whatever plan they're on."} It sets aside up
              to {size(coverMb(plan.storage_mb))} of your storage, and you can change or stop it on the deal.</span>
          </label>
        )}
        <SkillsUsed value={skills} onChange={setSkills} label="Skills you're bringing" />
        <button className="neon-btn-primary !w-auto px-6" onClick={create}
                disabled={busy || !form.partner.trim()
                          || (cost?.cost?.amount > 0 && !cost.affordable)}>
          {busy ? <Loader2 className="animate-spin" size={14} /> : <Plus size={14} />} Draft the deal
          {cost?.cost?.amount > 0 && (
            <span className="ml-1 text-mcz-ember">−{cost.cost.amount} {ENERGY}</span>
          )}
        </button>
        <p className="text-[11px] text-white/50">
          {/* This used to read "Drafting costs nothing" flatly, and naming a
              skill now makes that false. The money half is unchanged — ⚡ is
              what starting it costs you, escrow is still untouched until you
              fund. */}
          {cost?.cost?.amount > 0 ? (
            <>
              Drafting costs <span className="text-mcz-ember">−{cost.cost.amount} {ENERGY}</span>
              {" "}— the combined price of the skills you named:{" "}
              {cost.lines.filter((l) => l.cents > 0).map((l) => skillQuoteLine(l, labelForSkill(l.skill))).join(" + ")}.
              {!cost.affordable && (
                <span className="text-mcz-ember">
                  {" "}You have {cost.energy} — not enough, so this won't draft yet.
                </span>
              )}
              {" "}Money only moves when you fund your share, and it stays held until release.
            </>
          ) : (
            <>Drafting costs nothing. Money only moves when you fund your share, and it stays
              held until release.</>
          )}
        </p>
        {short && <Refused err={short} />}
      </div>
    </div>
  );
}
