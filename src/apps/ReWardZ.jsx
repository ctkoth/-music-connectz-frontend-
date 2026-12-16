// ReWardZ 🎁 — a treat you promise yourself for finishing tasks. A Lilith child.
//
// It decides nothing and pays nothing. The goal, the count, the plan's number, who chooses the goal (you on Free, Lilith
// proposes on Premium, Lilith makes it on StatZ) and every refusal are `/api/economy/rewardz/` (rewardz.py).
//  * The price and the gain are on every control before it is pressed: making a reward is free; it pays no 🍥, ⚡ or ⭐;
//    the prize is yours. Said once at the top and again on the buttons.
//  * Progress is counts ("3 of 10 tasks"), never a score — the bar carries the number beside it and is hidden from
//    readers that cannot see colour, so nothing depends on seeing it.
//  * An earned reward says whether BudgetZ has the month for it (a read: nothing is spent or set aside) and opens the
//    shops (Premium). It cannot buy: no shop lets another app check out without a card and login.
import { useEffect, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { asDict, asList } from "../shape.js";
import { IconImg } from "../IconImg.jsx";
import { goToSpot } from "../goto.js";
import { onHandoff } from "../handoff.js";
import { StatzSample } from "../components/StatzSample.jsx";
import { budgetLine, dollars, fill, progressLine, rewardBody, safeHref } from "../wishes.js";

const BLANK = { title: "", goal: 10, wish: "", note: "", only_verified: false };

function Bar({ r }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10" aria-hidden>
        <div className={`h-full rounded-full ${r.state === "building" ? "bg-mcz-cyan" : "bg-emerald-400"}`} style={{ width: `${Math.round(fill(r) * 100)}%` }} />
      </div>
      <span className="whitespace-nowrap text-[11px] text-white/70">{r.state === "claimed" ? "done" : `${Math.min(r.done, r.goal)}/${r.goal}`}</span>
    </div>
  );
}

function Card({ r, onChanged, setErr }) {
  const [got, setGot] = useState(true);
  const run = async (fn) => { setErr(""); try { const out = await fn(); onChanged(); return out; } catch (e) { setErr(e.message || "That didn't go through."); return null; } };
  const w = r.wish;
  const href = safeHref(w?.link);
  return (
    <li id={`rewardz-${r.id}`} data-tour={`rewardz-${r.id}`} className="re-card space-y-2">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="break-words font-bold">{r.title} {r.source === "auto" && <span className="pill !text-[10px]">🤖 Lilith made this</span>}</p>
          <p className="text-[11px] text-white/55">{progressLine(r)}{r.only_verified ? " · only tasks Lilith verified" : ""}</p>
          {r.note && <p className="text-[11px] text-white/45">{r.note}</p>}
        </div>
        {r.state !== "claimed" && (
          <button type="button" aria-label={`Delete ${r.title}`} className="text-white/30 hover:text-mcz-ember"
                  onClick={() => window.confirm(`Delete "${r.title}"? Nothing is lost but the count.`) && run(() => api(`/api/economy/rewardz/${r.id}/`, { method: "DELETE" }))}><Trash2 size={14} /></button>
        )}
      </div>
      <Bar r={r} />

      {r.state === "earned" && (
        <div className="space-y-2 rounded-xl border border-emerald-300/30 bg-emerald-400/5 p-3 text-[12px]">
          <p className="font-semibold text-emerald-300">🎉 You earned it.</p>
          {w?.price_cents != null && <p className="text-white/70">{dollars(w.price_cents)}{r.budget ? ` — BudgetZ: ${budgetLine(r.budget)}` : ""}</p>}
          {r.budget && <button type="button" className="re-link" onClick={() => goToSpot("budgetz", "")}>Open BudgetZ</button>}
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {href && <a href={href} target="_blank" rel="nofollow noopener noreferrer" className="pill !border-mcz-cyan/50 !text-mcz-cyan">Your buy link ↗</a>}
            {asList(w?.where_to_buy).map((s) => <a key={s.key} href={safeHref(s.url)} target="_blank" rel="nofollow noopener noreferrer" className="pill">{s.label} ↗</a>)}
          </div>
          {w && (
            <label className="flex items-center gap-2 text-white/70">
              <input type="checkbox" checked={got} onChange={(e) => setGot(e.target.checked)} /> Also mark “{w.name}” as got on WishlistZ
            </label>
          )}
          <button type="button" className="neon-btn-primary !w-auto px-4 py-1.5 text-xs"
                  onClick={() => run(() => api(`/api/economy/rewardz/${r.id}/claim/`, { method: "POST", body: { got: !!w && got } }))}>
            Claim it · free
          </button>
        </div>
      )}
      {r.state === "claimed" && w && (
        <button type="button" className="re-btn !w-auto px-3 py-1 text-[11px]" onClick={() => goToSpot("equipmentz", "")}>🎸 Add it to my gear · free</button>
      )}
    </li>
  );
}

export default function ReWardZ() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [f, setF] = useState(BLANK);
  const [busy, setBusy] = useState(false);
  const [seeAuto, setSeeAuto] = useState(false);

  const load = () => api("/api/economy/rewardz/").then((r) => { setD(asDict(r)); setErr(""); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  // A wish sent here from WishlistZ ("Reward myself for it") arrives as the prize.
  useEffect(() => onHandoff("rewardz", (p) => p?.wish && setF((cur) => ({ ...cur, wish: String(p.wish) }))), []);

  const suggestedFor = (wishId) => asList(d?.suggest?.items).find((s) => String(s.wish.id) === String(wishId));

  async function make(body) {
    setBusy(true); setErr("");
    try { await api("/api/economy/rewardz/", { method: "POST", body }); setF(BLANK); await load(); }
    catch (x) { setErr(x.message || "That didn't go through."); } finally { setBusy(false); }
  }
  async function submit(e) {
    e.preventDefault();
    const made = rewardBody(f);
    if (made.error) { setErr(made.error); return; }
    await make(made.body);
  }
  async function flipAuto() {
    setErr("");
    try { await api("/api/economy/rewardz/auto/", { method: "POST", body: { on: !d.auto.on } }); await load(); } catch (x) { setErr(x.message); }
  }

  const rewards = asList(d?.rewards);
  const live = rewards.filter((r) => r.state !== "claimed");
  const claimed = rewards.filter((r) => r.state === "claimed");
  const full = d && d.limit != null && d.used >= d.limit;
  const hint = suggestedFor(f.wish);
  return (
    <div className="space-y-5" data-tour="rewardz">
      <header className="flex items-center gap-4">
        <IconImg icon="rewardz.png" alt="" className="h-16 w-16 rounded-2xl object-cover shadow-neon" />
        <div className="min-w-0">
          <h2 className="font-display text-3xl font-extrabold text-mcz-cyan">ReWardZ</h2>
          <p className="text-sm text-white/60">Finish tasks in Lilith, earn a treat you chose.</p>
        </div>
      </header>

      {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
      {!d && !err && <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p>}

      {d && (
        <>
          <p className="text-[12px] text-white/60">{d.note} <span className="text-white/45">{d.count_note}</span></p>
          {asList(d.newly_earned).length > 0 && <p className="text-sm font-semibold text-emerald-300">🎉 Earned just now: {d.newly_earned.map((x) => x.title).join(", ")}</p>}

          <form id="rewardz-new" data-tour="rewardz-new" onSubmit={submit} className="re-card space-y-2">
            <p className="text-sm font-bold">Make a reward</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <select className="neon-input" value={f.wish} aria-label="Prize from your wishlist" data-nomemo="true" onChange={(e) => setF({ ...f, wish: e.target.value })}>
                <option value="">A prize I'll name…</option>
                {asList(d.wishes).map((w) => <option key={w.id} value={w.id}>{w.name}{w.price_cents != null ? ` — ${dollars(w.price_cents)}` : ""}</option>)}
              </select>
              <input className="neon-input" placeholder={f.wish ? "Title (the wish's name if blank)" : "What do you get? (a new pedal, a day off…)"} maxLength={80} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
              <label className="flex items-center gap-2 text-[12px] text-white/70">
                Finish
                <input className="neon-input !w-20" type="number" min={1} max={d.goal_max} value={f.goal} onChange={(e) => setF({ ...f, goal: e.target.value })} aria-label="Tasks to finish" />
                tasks
              </label>
              <label className="flex items-center gap-2 text-[11px] text-white/60" title={d.verified_note}>
                <input type="checkbox" checked={f.only_verified} onChange={(e) => setF({ ...f, only_verified: e.target.checked })} /> Only count tasks Lilith verified
              </label>
            </div>
            {hint && (
              <p className="text-[11px] text-white/60">
                💭 Suggested: {hint.goal} tasks — {hint.why}{" "}
                <button type="button" className="re-link" onClick={() => setF({ ...f, goal: hint.goal })}>Use {hint.goal}</button>
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-white/55">
              <button className="neon-btn-primary !w-auto px-4 py-2 text-xs disabled:opacity-40" disabled={busy || full}>Make it · free</button>
              <span>{d.cost}</span>
              <span>{d.limit == null ? `${d.used} open` : `${d.used} of ${d.limit} open`}{d.next ? ` · ${d.next}` : ""}</span>
              {full && <span className="text-mcz-gold">Every reward stays; claim or delete one to make room.</span>}
            </div>
          </form>

          <section data-tour="rewardz-suggest" className="space-y-2">
            {!d.suggest.allowed ? (
              <p className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-3 text-[12px] text-white/70">
                💭 {d.suggest.locked}
                <button type="button" className="re-btn !w-auto px-3 py-1 text-[11px]" onClick={() => goToSpot("membershipz", "membershipz-plans")}>See Premium</button>
              </p>
            ) : asList(d.suggest.items).length > 0 && (
              <div className="re-card space-y-2">
                <p className="text-sm font-bold">💭 Lilith suggests</p>
                <p className="text-[11px] text-white/50">{d.suggest.rule}</p>
                <ul className="space-y-1.5">
                  {d.suggest.items.map((s) => (
                    <li key={s.wish.id} className="flex flex-wrap items-center gap-2 text-[12px]">
                      <span className="min-w-0 flex-1"><b>{s.wish.name}</b> — {s.goal} tasks. <span className="text-white/55">{s.why}</span></span>
                      <button type="button" className="re-btn !w-auto px-3 py-1 text-[11px]" disabled={busy || full}
                              onClick={() => make({ wish: s.wish.id, goal: s.goal })}>Add · free</button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section data-tour="rewardz-auto" className="space-y-1 rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-[12px]">
            {!d.auto.allowed ? (
              <>
                <StatzSample what="Automatic rewards" />
                <p className="text-white/60">{d.auto.locked}</p>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" aria-pressed={d.auto.on} onClick={flipAuto}
                          className={`rounded px-2 py-0.5 font-semibold ${d.auto.on ? "bg-emerald-500 text-black" : "bg-white/10 text-white/70"}`}>
                    🤖 Lilith makes rewards for my wishes: {d.auto.on ? "on" : "off"}
                  </button>
                  <button type="button" className="re-link" onClick={() => setSeeAuto(!seeAuto)}>{seeAuto ? "Hide" : "What does it do?"}</button>
                </div>
                {seeAuto && <p className="text-white/55">{d.auto.what}</p>}
                {asList(d.auto.added).map((a) => <p key={a.id} className="text-white/75">🤖 Made <b>{a.title}</b> — {a.why}</p>)}
              </>
            )}
          </section>

          <section data-tour="rewardz-list" className="space-y-2">
            {live.length === 0 && <p className="text-sm text-white/55">No open rewards. Make one above, or from a wish on your WishlistZ.</p>}
            <ul className="space-y-2">{live.map((r) => <Card key={r.id} r={r} onChanged={load} setErr={setErr} />)}</ul>
            {claimed.length > 0 && (
              <details>
                <summary className="cursor-pointer text-sm text-white/70">Claimed ({claimed.length})</summary>
                <ul className="mt-2 space-y-2">{claimed.map((r) => <Card key={r.id} r={r} onChanged={load} setErr={setErr} />)}</ul>
              </details>
            )}
          </section>

          <div className="flex flex-wrap gap-3 text-[12px]">
            <button type="button" className="re-link" onClick={() => goToSpot("lilith", "")}>Do the tasks in Lilith</button>
            <button type="button" className="re-link" onClick={() => goToSpot("wishlistz", "wishlistz-list")}>Open WishlistZ</button>
          </div>
        </>
      )}
    </div>
  );
}
