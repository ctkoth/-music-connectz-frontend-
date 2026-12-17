// WishlistZ 🛒 — the music equipment, software and clothes a member wants. A ProfileZ child, private to its owner.
//
// It decides nothing. The kinds, the plan's number, every refusal, the shop links and the sentence saying what each tier
// buys are `/api/economy/wishlistz/` (wishlistz.py). Three things the screen keeps to:
//  * The price of every control is on it before the press: a wish is free and pays nothing, a reward made from it is free,
//    and bringing a got wish into gear is free (EquipmentZ) — said where each is.
//  * The tier buys WHERE to buy, never whether to want: your own link on a wish is free; Premium gets a row of shop
//    searches per wish. Free is told what Premium adds, once, with the way to it.
//  * Nothing buys anything. No shop lets another app check out without a card and login, so the screen says so instead
//    of implying a "buy for me" that does not exist.
import { useEffect, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { asDict, asList } from "../shape.js";
import { IconImg } from "../IconImg.jsx";
import { goToSpot } from "../goto.js";
import { StatzSample } from "../components/StatzSample.jsx";
import { handOff } from "../handoff.js";
import { answerBody, askLine, budgetLine, changeClass, dollars, importBody, parseDollars, priceBody, progressLine, projectionLine, safeHref, splitShops, wishBody, wishCount } from "../wishes.js";

const BLANK = { name: "", kind: "gear", price: "", link: "", note: "", budget_category: "", skill: "" };

function Row({ w, categories, onChanged, setErr }) {
  const [bring, setBring] = useState(false);
  const [gotOpen, setGotOpen] = useState(false);
  const [logIt, setLogIt] = useState(false);
  const [said, setSaid] = useState("");
  const [withPrice, setWithPrice] = useState(false);
  const [moreShops, setMoreShops] = useState(false);
  const [seen, setSeen] = useState({ price: "", shop: "" });
  const [target, setTarget] = useState(w.target_cents != null ? String(w.target_cents / 100) : "");
  const [seenSaid, setSeenSaid] = useState("");
  const shops = splitShops(w.where_to_buy, 6);
  const watch = w.watch || {};
  const logSeen = async () => {
    const b = priceBody(seen);
    if (b.error) { setErr(b.error); return; }
    setErr(""); setSeenSaid("");
    try {
      const r = await api(`/api/economy/wishlistz/${w.id}/price/`, { method: "POST", body: b.body });
      setSeenSaid(`${r.hit ? "At or under your target. " : ""}${r.budget ? `BudgetZ ${r.budget.affordable ? "says go ahead" : "says not yet"} at that price — ${budgetLine(r.budget)}` : ""}`);
      setSeen({ price: "", shop: seen.shop });
      onChanged();
    } catch (e) { setErr(e.message || "That didn't go through."); }
  };
  const saveTarget = () => {
    const p = parseDollars(target);
    if (p.error) { setErr(p.error); return; }
    run(() => api(`/api/economy/wishlistz/${w.id}/`, { method: "PATCH", body: { target_cents: p.cents } }));
  };
  const run = async (fn) => { setErr(""); try { await fn(); onChanged(); } catch (e) { setErr(e.message || "That didn't go through."); } };
  const href = safeHref(w.link);
  return (
    <li className={`re-card space-y-2 ${w.got ? "opacity-80" : ""}`}>
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="break-words font-bold">{w.name} {w.got && <span className="pill !border-emerald-300/40 !text-emerald-300">got it</span>}</p>
          <p className="text-[11px] text-white/50">{w.kind_label}{w.price_cents != null ? ` · ${dollars(w.price_cents)}` : ""}{w.note ? ` · ${w.note}` : ""}</p>
        </div>
        <button type="button" aria-label={`Delete ${w.name}`} className="text-white/30 hover:text-mcz-ember"
                onClick={() => window.confirm(`Delete "${w.name}" from your wishlist?`) && run(() => api(`/api/economy/wishlistz/${w.id}/`, { method: "DELETE" }))}>
          <Trash2 size={14} />
        </button>
      </div>

      {!w.got && w.price_cents != null && (
        <div className="space-y-1 rounded-xl border border-white/10 bg-black/20 p-2 text-[11px]" data-tour="wishlistz-budget">
          {w.budget ? (
            <p className={w.budget.affordable ? "text-emerald-300" : "text-mcz-gold"}>
              💰 BudgetZ {w.budget.affordable ? "says go ahead" : "says not yet"} — {budgetLine(w.budget)}
            </p>
          ) : <p className="text-white/50">💰 BudgetZ couldn't be read just now.</p>}
          <div className="flex flex-wrap items-center gap-2 text-white/55">
            <label className="flex items-center gap-1.5">Checked against
              <select className="neon-input !w-auto !py-0.5 text-[11px]" data-nomemo="true" value={w.budget_category_set ? w.budget_category : ""}
                      aria-label={`BudgetZ category for ${w.name}`}
                      onChange={(e) => run(() => api(`/api/economy/wishlistz/${w.id}/`, { method: "PATCH", body: { budget_category: e.target.value } }))}>
                <option value="">Automatic ({w.budget_category_set ? "…" : w.budget_category})</option>
                {asList(categories).map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <button type="button" className="re-link" onClick={() => goToSpot("budgetz", "")}>Open BudgetZ</button>
            <span>It only reads: nothing is spent or set aside.</span>
          </div>
        </div>
      )}

      {!w.got && asList(w.skill_ask).length > 0 && (
        <div className="rounded-xl border border-mcz-cyan/30 bg-black/20 p-2 text-[11px]" data-tour="wishlistz-skill-ask">
          <p className="font-semibold text-white/85">🎯 {askLine(w.skill_ask[0])}</p>
          <p className="text-white/55">{w.skill_ask[0].because}</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {w.skill_ask.map((s) => (
              <button key={s.skill} type="button" className="re-btn !w-auto px-3 py-1 text-[11px]"
                      onClick={() => run(() => api(`/api/economy/wishlistz/${w.id}/`, { method: "PATCH", body: answerBody(s.skill) }))}>
                Yes, {s.skill} · free
              </button>
            ))}
            <button type="button" className="re-btn !w-auto px-3 py-1 text-[11px]"
                    onClick={() => run(() => api(`/api/economy/wishlistz/${w.id}/`, { method: "PATCH", body: answerBody("") }))}>No, don't ask again</button>
          </div>
          <p className="mt-1 text-[10px] text-white/40">Yes shows what your {w.skill_ask[0].label} coach score might do if you get it. Nothing is charged and no rating moves.</p>
        </div>
      )}
      {!w.got && w.skill_auto && (
        <p className="text-[11px] text-white/65" data-tour="wishlistz-skill-auto-note">
          🤖 StatZ tied this to <b>{w.skill}</b> — {w.skill_auto.because}{" "}
          <button type="button" className="re-link" onClick={() => run(() => api(`/api/economy/wishlistz/${w.id}/`, { method: "PATCH", body: { skill: "" } }))}>Untie it</button>
        </p>
      )}

      {!w.got && (() => {
        const pj = projectionLine(w.projection);
        return pj && (
          <div className="rounded-xl border border-white/10 bg-black/20 p-2 text-[11px]" data-tour="wishlistz-projection">
            <p className="font-semibold text-white/80">🎤 {pj.head}</p>
            <p className={pj.value == null ? "text-slate-400" : changeClass(pj.value)}>{pj.text}</p>
            {asList(w.projection.pieces).length > 0 && (
              <p className="text-white/50">{asList(w.projection.pieces).map((x) => `${x.name} ${x.change > 0 ? "+" : ""}${x.change}`).join(" · ")}</p>
            )}
            <p className="text-[10px] text-white/40">{w.projection.note}</p>
          </div>
        );
      })()}

      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        {href && <a href={href} target="_blank" rel="nofollow noopener noreferrer" className="pill !border-mcz-cyan/50 !text-mcz-cyan">Your buy link ↗</a>}
        {shops.top.map((s) => (
          <a key={s.key} href={safeHref(s.url)} target="_blank" rel="nofollow noopener noreferrer" className="pill">{s.label} ↗</a>
        ))}
        {moreShops && shops.rest.map((s) => (
          <a key={s.key} href={safeHref(s.url)} target="_blank" rel="nofollow noopener noreferrer" className="pill">{s.label} ↗</a>
        ))}
        {shops.rest.length > 0 && (
          <button type="button" className="re-link" aria-expanded={moreShops} onClick={() => setMoreShops(!moreShops)}>
            {moreShops ? "Fewer shops" : `${shops.rest.length} more shops`}
          </button>
        )}
      </div>

      {!w.got && (
        <details className="rounded-xl border border-white/10 bg-black/20 p-2 text-[11px]" data-tour="wishlistz-prices">
          <summary className="cursor-pointer font-semibold text-white/80">
            🏷️ Prices you've seen{watch.last_cents != null ? ` · last ${dollars(watch.last_cents)}, lowest ${dollars(watch.lowest_cents)}` : ""}
            {watch.at_target ? " · at your target" : ""}
          </summary>
          <div className="mt-2 space-y-2">
            <p className="text-white/50">{watch.note}</p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5">I'd buy it at
                <input className="neon-input !w-24 !py-0.5" inputMode="decimal" placeholder="$" value={target} aria-label={`Target price for ${w.name}`} onChange={(e) => setTarget(e.target.value)} />
              </label>
              <button type="button" className="re-btn !w-auto px-3 py-1" disabled={target === (w.target_cents != null ? String(w.target_cents / 100) : "")} onClick={saveTarget}>Save target · free</button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input className="neon-input !w-24 !py-0.5" inputMode="decimal" placeholder="Price seen" value={seen.price} aria-label="Price you saw" onChange={(e) => setSeen({ ...seen, price: e.target.value })} />
              <input className="neon-input min-w-0 flex-1 !py-0.5" placeholder="Where (shop)" maxLength={40} value={seen.shop} aria-label="Shop where you saw it" onChange={(e) => setSeen({ ...seen, shop: e.target.value })} />
              <button type="button" className="re-btn !w-auto px-3 py-1" onClick={logSeen}>Log it · free</button>
            </div>
            {seenSaid && <p className="text-white/70">{seenSaid}</p>}
            {asList(watch.prices).length > 0 && (
              <ul className="space-y-0.5 text-white/65">
                {asList(watch.prices).map((p, i, all) => (
                  <li key={p.id}><span className={i + 1 < all.length ? changeClass(all[i + 1].price_cents - p.price_cents) : ""}>{dollars(p.price_cents)}</span>{p.shop ? ` · ${p.shop}` : ""} · {new Date(p.at).toLocaleDateString()}{" "}
                    <button type="button" className="re-link" aria-label="Remove this price"
                            onClick={() => run(() => api(`/api/economy/wishlistz/${w.id}/price/${p.id}/`, { method: "DELETE" }))}>remove</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </details>
      )}

      {w.reward ? (
        <p className="text-[11px] text-white/70">
          🎁 ReWardZ: {progressLine(w.reward)}{" "}
          <button type="button" className="re-link" onClick={() => goToSpot("rewardz", `rewardz-${w.reward.id}`)}>open</button>
        </p>
      ) : !w.got && (
        <button type="button" className="re-btn !w-auto px-3 py-1 text-[11px]"
                onClick={() => handOff("rewardz", "rewardz-new", { wish: w.id })}>
          🎁 Reward myself for it · free
        </button>
      )}

      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <button type="button" className="re-btn !w-auto px-3 py-1" aria-expanded={gotOpen}
                onClick={() => (w.got ? run(() => api(`/api/economy/wishlistz/${w.id}/`, { method: "PATCH", body: { got: false } })) : setGotOpen(!gotOpen))}>
          {w.got ? "Put it back on the list" : "I got it"}
        </button>
        {w.got && w.kind !== "merch" && (
          <button type="button" className="re-btn !w-auto px-3 py-1" onClick={() => setBring(!bring)} aria-expanded={bring}>🎸 Add to my gear</button>
        )}
      </div>
      {gotOpen && !w.got && (
        <div className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-3 text-[11px]">
          {w.price_cents != null && (
            <label className="flex items-center gap-2 text-white/75">
              <input type="checkbox" checked={logIt} onChange={(e) => setLogIt(e.target.checked)} />
              Also log {dollars(w.price_cents)} in BudgetZ as spent, in {w.budget_category} — only if you tick it
            </label>
          )}
          <button type="button" className="neon-btn-primary !w-auto px-3 py-1 text-xs"
                  onClick={() => run(async () => {
                    const r = await api(`/api/economy/wishlistz/${w.id}/`, { method: "PATCH", body: { got: true, log_spend: logIt } });
                    setSaid(r.budget_logged?.reason || ""); setGotOpen(false);
                  })}>
            Mark it got · free
          </button>
        </div>
      )}
      {said && <p className="text-[11px] text-emerald-300">{said}</p>}
      {bring && (
        <div className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-3 text-[11px]">
          <p className="text-white/60">Free. It joins your gear (EquipmentZ) with its name{w.link ? " and your buy link" : ""}; this wish stays here as the record.</p>
          {w.price_cents != null && (
            <label className="flex items-center gap-2 text-white/75">
              <input type="checkbox" checked={withPrice} onChange={(e) => setWithPrice(e.target.checked)} />
              Bring its price ({dollars(w.price_cents)}) over as what the piece is worth — it is shown with the piece, as your inventory setting allows.
            </label>
          )}
          <button type="button" className="neon-btn-primary !w-auto px-3 py-1 text-xs"
                  onClick={() => run(async () => { await api("/api/economy/equipmentz/import/", { method: "POST", body: importBody({ wish: w.id, kind: w.kind === "instrument" ? "instrument" : "other", with_price: withPrice }) }); goToSpot("equipmentz", ""); })}>
            Add to my gear · free
          </button>
        </div>
      )}
    </li>
  );
}

export default function WishlistZ() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [f, setF] = useState(BLANK);
  const [busy, setBusy] = useState(false);

  const [sug, setSug] = useState([]);
  useEffect(() => {
    // One request per pause in typing, and a stale answer is dropped: the question follows the name as it stands now.
    const name = f.name.trim();
    if (name.length < 3 || f.skill || f.skill_asked) { setSug([]); return undefined; }
    let live = true;
    const t = setTimeout(() => {
      api(`/api/economy/wishlistz/suggest-skill/?name=${encodeURIComponent(name)}&kind=${encodeURIComponent(f.kind)}`)
        .then((r) => { if (live) setSug(asList(asDict(r).suggestions)); }).catch(() => { if (live) setSug([]); });
    }, 300);
    return () => { live = false; clearTimeout(t); };
  }, [f.name, f.kind, f.skill, f.skill_asked]);

  const load = () => api("/api/economy/wishlistz/").then((r) => { setD(asDict(r)); setErr(""); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  async function add(e) {
    e.preventDefault();
    const made = wishBody(f);
    if (made.error) { setErr(made.error); return; }
    setBusy(true); setErr("");
    try { await api("/api/economy/wishlistz/", { method: "POST", body: made.body }); setF(BLANK); await load(); }
    catch (x) { setErr(x.message || "That didn't go through."); } finally { setBusy(false); }
  }

  const items = asList(d?.items);
  const active = items.filter((w) => !w.got);
  const got = items.filter((w) => w.got);
  const full = d && d.limit != null && d.used >= d.limit;
  const priceBad = f.price && parseDollars(f.price).error;
  return (
    <div className="space-y-5" data-tour="wishlistz">
      <header className="flex items-center gap-4">
        <IconImg icon="wishlistz.png" alt="" className="h-16 w-16 rounded-2xl object-cover shadow-neon" />
        <div className="min-w-0">
          <h2 className="font-display text-3xl font-extrabold text-mcz-cyan">WishlistZ</h2>
          <p className="text-sm text-white/60">Gear, stands, storage, software and clothes you want — checked against your budget before you buy.</p>
        </div>
      </header>

      {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
      {!d && !err && <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p>}

      {d && (
        <>
          <p className="text-[12px] text-white/55">{d.note} {d.budget_note}</p>

          {d.skill_auto_state && (
            <section data-tour="wishlistz-skill-auto" className="space-y-1 rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-[12px]">
              {!d.skill_auto_state.allowed ? (
                <>
                  <StatzSample what="Automatic skill ties" />
                  <p className="text-white/60">{d.skill_auto_state.locked}</p>
                </>
              ) : (
                <>
                  <button type="button" aria-pressed={d.skill_auto_state.on}
                          className={`rounded px-2 py-0.5 font-semibold ${d.skill_auto_state.on ? "bg-emerald-500 text-black" : "bg-white/10 text-white/70"}`}
                          onClick={async () => { try { await api("/api/economy/wishlistz/skill-auto/", { method: "POST", body: { on: !d.skill_auto_state.on } }); await load(); } catch (x) { setErr(x.message); } }}>
                    🤖 Tie wishes and gear to my skills: {d.skill_auto_state.on ? "on" : "off"}
                  </button>
                  <p className="text-white/55">{d.skill_auto_state.what}</p>
                </>
              )}
            </section>
          )}

          <form onSubmit={add} className="re-card space-y-2" data-tour="wishlistz-add">
            <div className="grid gap-2 sm:grid-cols-2">
              <input className="neon-input" placeholder="What do you want? (Shure SM7B…)" value={f.name} maxLength={80} onChange={(e) => setF({ ...f, name: e.target.value })} />
              <select className="neon-input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })} aria-label="Kind">
                {asList(d.kinds).map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
              </select>
              <input className="neon-input" inputMode="decimal" placeholder="Price in dollars (optional)" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} aria-invalid={!!priceBad} />
              <input className="neon-input" placeholder="Your own buy link (optional)" value={f.link} maxLength={500} onChange={(e) => setF({ ...f, link: e.target.value })} />
            </div>
            <select className="neon-input" data-nomemo="true" value={f.budget_category} aria-label="BudgetZ category to check it against"
                    onChange={(e) => setF({ ...f, budget_category: e.target.value })}>
              <option value="">BudgetZ category: automatic for its kind</option>
              {asList(d.categories).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            {asList(d.skills).length > 0 && (
              <select className="neon-input" data-nomemo="true" value={f.skill} aria-label="Which of your skills it is for"
                      onChange={(e) => setF({ ...f, skill: e.target.value })}>
                <option value="">Which skill is it for? (optional — shows what your coach score might do)</option>
                {asList(d.skills).map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            )}
            {sug.length > 0 && (
              <div className="rounded-xl border border-mcz-cyan/30 bg-black/20 p-2 text-[11px]" data-tour="wishlistz-skill-suggest">
                <p className="font-semibold text-white/85">🎯 {askLine(sug[0])}</p>
                <p className="text-white/55">{sug[0].because}</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  {sug.map((s) => (
                    <button key={s.skill} type="button" className="re-btn !w-auto px-3 py-1 text-[11px]" onClick={() => setF({ ...f, skill: s.skill })}>Yes, {s.skill}</button>
                  ))}
                  <button type="button" className="re-btn !w-auto px-3 py-1 text-[11px]" onClick={() => setF({ ...f, skill_asked: true })}>No</button>
                </div>
              </div>
            )}
            <input className="neon-input" placeholder="Note (optional)" value={f.note} maxLength={200} onChange={(e) => setF({ ...f, note: e.target.value })} />
            {priceBad && <p className="text-[11px] text-mcz-ember">{priceBad}</p>}
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-white/55">
              <button className="neon-btn-primary !w-auto px-4 py-2 text-xs disabled:opacity-40" disabled={busy || full || !f.name.trim()}>Add wish · free</button>
              <span>{wishCount(d.used, d.limit)}{d.next ? ` · ${d.next}` : ""}</span>
              {full && <span className="text-mcz-gold">Every wish stays; mark one as got or delete one to make room.</span>}
            </div>
          </form>

          {!d.buy.allowed && (
            <p className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-3 text-[12px] text-white/70" data-tour="wishlistz-buy-locked">
              🛒 {d.buy.locked}
              <button type="button" className="re-btn !w-auto px-3 py-1 text-[11px]" onClick={() => goToSpot("membershipz", "membershipz-plans")}>See Premium</button>
            </p>
          )}
          {d.buy.allowed && <p className="text-[11px] text-white/50">🛒 {d.buy.note}</p>}

          <section data-tour="wishlistz-list" className="space-y-2">
            {active.length === 0 && <p className="text-sm text-white/55">Nothing on your list yet. Add the first thing you want above.</p>}
            <ul className="space-y-2">{active.map((w) => <Row key={w.id} w={w} categories={d.categories} onChanged={load} setErr={setErr} />)}</ul>
          </section>

          {got.length > 0 && (
            <details className="space-y-2">
              <summary className="cursor-pointer text-sm text-white/70">Got it ({got.length})</summary>
              <ul className="mt-2 space-y-2">{got.map((w) => <Row key={w.id} w={w} categories={d.categories} onChanged={load} setErr={setErr} />)}</ul>
            </details>
          )}

          <div className="space-y-1 rounded-xl border border-white/10 bg-black/20 p-3 text-[12px] text-white/65" data-tour="wishlistz-auto">
            <p>🎁 <b>Earn it.</b> Turn a wish into a ReWardZ goal — finish tasks in Lilith and it's yours to treat yourself with.</p>
            <p className="text-white/50">{d.auto?.note}</p>
            <button type="button" className="re-link" onClick={() => goToSpot("rewardz", "rewardz-new")}>Open ReWardZ</button>
          </div>
        </>
      )}
    </div>
  );
}
