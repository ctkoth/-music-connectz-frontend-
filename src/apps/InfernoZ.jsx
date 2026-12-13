import { useCallback, useEffect, useRef, useState } from "react";
import { Heart, Loader2, X } from "lucide-react";
import { api } from "../api.js";
import { asList } from "../shape.js";
import { IconImg } from "../IconImg.jsx";
import { goToSpot } from "../goto.js";
import { handOff } from "../handoff.js";
import { decide, intentLabels, likesLine, stamp, tilt } from "../inferno.js";

// InfernoZ: swipe right to say yes, left to pass. Adults who passed the ID check, and only people who turned it on and are
// looking for the same thing. Who is shown, matching and every refusal are the server's (inferno.py). Free, pays nothing,
// and a like stays silent until it is mutual (said before the first swipe).
export default function InfernoZ() {
  const [st, setSt] = useState(null);
  const [cards, setCards] = useState([]);
  const [matches, setMatches] = useState([]);
  const [match, setMatch] = useState(null);
  const [pickIntents, setPickIntents] = useState([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const loadDeck = useCallback(() => api("/api/economy/inferno/deck/").then((d) => setCards(asList(d?.cards))).catch((e) => setMsg(e.message)), []);
  const load = useCallback(async () => {
    try {
      const s = await api("/api/economy/inferno/");
      setSt(s); setPickIntents(s.state?.intents || []);
      if (s.state?.on && !s.adult_only) {
        loadDeck();
        api("/api/economy/inferno/matches/").then((m) => setMatches(asList(m?.matches))).catch(() => {});
      }
    } catch (e) { setMsg(e.message); }
  }, [loadDeck]);
  useEffect(() => { load(); }, [load]);

  async function save(on) {
    setBusy(true); setMsg("");
    try { await api("/api/economy/inferno/", { method: "POST", body: { on, intents: pickIntents } }); await load(); }
    catch (e) { setMsg(e.message); } finally { setBusy(false); }
  }
  async function answer(card, like) {
    setCards((c) => c.filter((x) => x.username !== card.username));
    try {
      const r = await api("/api/economy/inferno/swipe/", { method: "POST", body: { username: card.username, like } });
      if (r.matched) { setMatch(r.match); setMatches((m) => [r.match, ...m.filter((x) => x.id !== r.match.id)]); }
      setSt((s) => (s && like ? { ...s, likes_left: Math.max(0, (s.likes_left ?? 1) - 1) } : s));
      if (cards.length <= 3) loadDeck();
    } catch (e) { setMsg(e.message); loadDeck(); }
  }

  const intents = asList(st?.intents);
  const sayHi = (m) => handOff("messagez", "messagez-compose", { people: [m.username] });

  return (
    <div className="space-y-4" data-tour="infernoz">
      <header className="flex items-center gap-4">
        <IconImg icon="infernoz.png" alt="InfernoZ" className="h-16 w-16 rounded-2xl shadow-neon" />
        <div className="min-w-0">
          <h2 className="font-display text-3xl font-extrabold" style={{ color: "#fb923c" }}>InfernoZ</h2>
          <p className="text-sm text-white/60">{st?.note || "Where sparks look for kindling. Swipe right to feed the flame, left to let it drift."}</p>
        </div>
      </header>
      {msg && <p className="text-sm text-mcz-gold">{msg}</p>}
      {!st ? <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p>
        : st.adult_only ? (
          <div className="neon-frame space-y-3 p-4">
            <p className="text-sm">{st.adult_reason}</p>
            <button className="neon-btn-primary !w-auto px-5" onClick={() => goToSpot(st.verify_in.tab, st.verify_in.target)}>Verify I'm 18+ in ProfileZ →</button>
          </div>
        ) : (
          <>
            <div className="neon-frame space-y-2 p-3" data-tour="infernoz-settings">
              <p className="text-sm font-semibold">What are you looking for?</p>
              <div className="flex flex-wrap gap-1.5">
                {intents.map((i) => (
                  <button key={i.key} type="button" aria-pressed={pickIntents.includes(i.key)} title={i.about}
                          onClick={() => setPickIntents((l) => (l.includes(i.key) ? l.filter((k) => k !== i.key) : [...l, i.key]))}
                          className={`pill ${pickIntents.includes(i.key) ? "ring-1 ring-mcz-cyan text-mcz-cyan" : ""}`}>{i.emoji} {i.label}</button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {st.state.on
                  ? <>
                      <button className="neon-btn-ghost !w-auto px-3 py-1.5 text-xs" disabled={busy || pickIntents.length === 0} onClick={() => save(true)}>Update</button>
                      <button className="neon-btn-ghost !w-auto px-3 py-1.5 text-xs" disabled={busy} onClick={() => save(false)}>Turn off and leave every deck</button>
                    </>
                  : <button className="neon-btn-primary !w-auto px-4 py-2 text-sm" disabled={busy || pickIntents.length === 0} onClick={() => save(true)}>Turn InfernoZ on <span className="ml-2 text-emerald-300">Free</span></button>}
                <span className="text-[11px] text-white/50">{likesLine(st.likes_left, st.daily_likes)}</span>
              </div>
            </div>
            {st.state.on && (
              <>
                <Deck cards={cards} intents={intents} onAnswer={answer} />
                {matches.length > 0 && (
                  <section className="space-y-1">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-white/50">Your matches</h3>
                    <div className="neon-frame divide-y divide-white/5">
                      {matches.map((m) => (
                        <button key={m.id} type="button" onClick={() => sayHi(m)} className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-white/5">
                          <span className="text-sm font-semibold">@{m.username} <span className="text-[11px] font-normal text-white/50">{intentLabels(m.intents, intents).map((i) => i.emoji).join(" ")}</span></span>
                          <span className="text-[11px] text-mcz-cyan">Say hi →</span>
                        </button>
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}
          </>
        )}
      {match && (
        <div role="dialog" aria-label="It's a match" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="neon-frame w-full max-w-sm space-y-3 bg-mcz-dark p-5 text-center">
            <p className="text-3xl">🔥</p>
            <p className="text-lg font-extrabold">It's a match with @{match.username}</p>
            <div className="flex justify-center gap-2">
              <button className="neon-btn-primary !w-auto px-4 py-2 text-sm" onClick={() => { const m = match; setMatch(null); sayHi(m); }}>Say hi</button>
              <button className="neon-btn-ghost !w-auto px-4 py-2 text-sm" onClick={() => setMatch(null)}>Keep swiping</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Deck({ cards, intents, onAnswer }) {
  const top = cards[0];
  const [dx, setDx] = useState(0);
  const start = useRef(null);
  const send = (like) => { setDx(0); onAnswer(top, like); };
  useEffect(() => {
    const key = (e) => { if (!top || ["INPUT", "TEXTAREA", "SELECT"].includes(e.target?.tagName)) return; if (e.key === "ArrowRight") send(true); if (e.key === "ArrowLeft") send(false); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  if (!top) return <p className="neon-frame p-6 text-center text-sm text-white/55">No one new right now. Check back later; you only see members looking for what you are.</p>;
  const down = (e) => { start.current = e.clientX; e.currentTarget.setPointerCapture?.(e.pointerId); };
  const move = (e) => { if (start.current != null) setDx(e.clientX - start.current); };
  const up = () => { const d = decide(dx); start.current = null; if (d) send(d === "like"); else setDx(0); };
  return (
    <div className="space-y-3" data-tour="infernoz-deck">
      <div className="relative mx-auto h-[26rem] w-full max-w-sm select-none" style={{ touchAction: "pan-y" }}>
        {cards[1] && <div className="neon-frame absolute inset-0 scale-95 opacity-60" aria-hidden />}
        <div className="neon-frame absolute inset-0 flex cursor-grab flex-col overflow-hidden bg-mcz-dark active:cursor-grabbing"
             style={{ transform: `translateX(${dx}px) rotate(${tilt(dx)}deg)`, transition: start.current == null ? "transform .2s" : "none" }}
             onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          {top.avatar ? <img src={top.avatar} alt="" draggable={false} className="h-56 w-full object-cover" />
            : <div className="flex h-56 items-center justify-center bg-white/5 text-6xl font-bold uppercase text-white/30">{top.username[0]}</div>}
          <span className="absolute left-3 top-3 rounded border-2 border-emerald-300 px-2 py-0.5 text-sm font-extrabold text-emerald-300" style={{ opacity: dx > 0 ? stamp(dx) : 0 }}>YES</span>
          <span className="absolute right-3 top-3 rounded border-2 border-mcz-ember px-2 py-0.5 text-sm font-extrabold text-mcz-ember" style={{ opacity: dx < 0 ? stamp(dx) : 0 }}>PASS</span>
          <div className="space-y-1 p-3">
            <p className="text-lg font-bold">{top.name || `@${top.username}`} <span className="text-xs font-normal text-white/50">@{top.username}</span></p>
            <p className="text-xs">{intentLabels(top.intents, intents).map((i) => `${i.emoji} ${i.label}`).join(" · ")}</p>
            {top.personas.length > 0 && <p className="text-[11px] text-white/55">{top.personas.join(" · ")}</p>}
            {top.bio && <p className="line-clamp-3 text-sm text-white/80">{top.bio}</p>}
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-6">
        <button type="button" aria-label="Pass" className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-mcz-ember text-mcz-ember" onClick={() => send(false)}><X size={26} /></button>
        <button type="button" aria-label="Like" className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-emerald-300 text-emerald-300" onClick={() => send(true)}><Heart size={26} /></button>
      </div>
      <p className="text-center text-[11px] text-white/45">Swipe right or press ♥ to say yes, left or ✕ to pass. Arrow keys work too. A pass is silent; a like stays silent until it is mutual. Free.</p>
    </div>
  );
}
