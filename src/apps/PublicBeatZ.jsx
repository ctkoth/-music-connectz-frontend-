// What a visitor with no account gets at /beat: the previews. A producer shares one beat (?b=12) or their store (?by=name), and a
// stranger can listen before anybody asks them to join. It decides nothing: GET /api/economy/beatz/public/ does. Pressing a license
// goes to sign-up, and the same beat is open on the other side.
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import { priceLine, usd } from "../beatStore.js";
import { facts } from "../components/beatz/BeatCard.jsx";
import JoinLink from "../components/JoinLink.jsx";
import { setLanding } from "../landing.js";
import { LOGO } from "../logo.js";
import { usePageTitle } from "../pageTitle.js";
import { storedRef } from "../referral.js";

export default function PublicBeatZ() {
  const { pathname, search } = useLocation();
  const p = new URLSearchParams(search), one = /^\d+$/.test(p.get("b") || "") ? p.get("b") : "", by = /^[\w.-]{1,150}$/.test(p.get("by") || "") ? p.get("by") : "";
  const [beats, setBeats] = useState(null), [err, setErr] = useState(false), [q, setQ] = useState("");
  const ticket = useRef(0);
  const single = one && beats?.length === 1 ? beats[0] : null;
  usePageTitle(single ? `${single.title} by ${single.producer}: hear and license it` : by ? `Beats by ${by}` : "BeatZ: beats to license", "Hear beats and license them for your songs, with the limits written down. On Music ConnectZ.");
  const load = () => {
    const mine = ++ticket.current;
    setErr(false);
    const s = new URLSearchParams(one ? { id: one } : { ...(by ? { by } : {}), ...(q.trim() ? { q: q.trim() } : {}) }).toString();
    api(`/api/economy/beatz/public/${s ? `?${s}` : ""}`, { auth: false }).then((d) => { if (mine === ticket.current) setBeats(d.beats); }).catch(() => { if (mine === ticket.current) setErr(true); });
  };
  useEffect(() => { const t = setTimeout(load, beats === null ? 0 : 300); return () => clearTimeout(t); }, [one, by, q]); // eslint-disable-line react-hooks/exhaustive-deps
  // Whichever way they join or sign in from here, they come back to this beat rather than to the home screen.
  useEffect(() => { setLanding(`${pathname}${search}`); }, [pathname, search]);
  const ref = storedRef(), join = ref ? `/register?ref=${encodeURIComponent(ref)}` : "/register";
  return (
    <main className="mx-auto min-h-screen max-w-3xl space-y-8 px-4 py-6">
      <header className="flex items-center gap-4 pr-28">
        <Link to="/" className="flex items-center gap-2"><img src={LOGO} alt="" className="h-9 w-9 rounded-xl" /><span className="font-display font-extrabold tracking-tight">Music ConnectZ</span></Link>
      </header>
      <section className="space-y-3">
        <h1 className="break-words font-display text-4xl font-extrabold leading-tight text-white sm:text-5xl">{single ? single.title : by ? `Beats by @${by}` : "Beats for your next song"}</h1>
        <p className="max-w-prose text-white/75">{single ? <>By <Link className="re-link" to={`/u/${single.producer}`}>@{single.producer}</Link>. {facts(single)}.</> : "Hear them all, then license the one you want. Every license says what you may do with it, in numbers, and you keep the agreement."}</p>
        <div className="flex flex-wrap items-center gap-4"><JoinLink className="neon-btn-primary !w-auto px-6">Join free</JoinLink><Link to="/login" className="re-link py-2">Sign in</Link></div>
      </section>
      <section className="space-y-4" aria-label="Beats">
        {!one && <input type="search" className="neon-input max-w-md" maxLength={60} placeholder="Title, genre or tag" aria-label="Search beats" value={q} onChange={(e) => setQ(e.target.value)} />}
        {err && <p role="alert" className="text-sm text-mcz-ember">Couldn't load the beats. <button type="button" className="re-link" onClick={load}>Try again</button></p>}
        {beats === null && !err && <p className="text-white/60"><Loader2 className="mr-2 inline animate-spin" size={16} />Loading…</p>}
        {beats?.length === 0 && <p className="text-sm text-white/75">{one ? "This beat isn't on sale any more." : q ? "Nothing matches that." : "Nothing on sale here yet."} {(one || by) && <Link className="re-link" to="/beat">See every beat</Link>}</p>}
        <ul className="divide-y divide-white/15">
          {(beats || []).map((b) => (
            <li key={b.id} className="space-y-3 py-5 first:pt-0">
              {!single && <div><h2 className="font-display text-xl font-bold leading-tight"><Link to={`/beat?b=${b.id}`} className="hover:text-mcz-cyan">{b.title}</Link></h2>
                <p className="text-sm text-white/65">by <Link className="re-link" to={`/beat?by=${b.producer}`}>@{b.producer}</Link> · {facts(b)}</p></div>}
              <audio controls controlsList="nodownload" preload="none" src={b.audio_url} className="w-full" />
              {single && b.description && <p className="whitespace-pre-line text-sm text-white/80">{b.description}</p>}
              {single ? (
                <ul className="grid gap-4 pt-2 sm:grid-cols-2">
                  {b.options.map((o) => (
                    <li key={o.kind} className="space-y-1 border-t border-white/15 pt-3">
                      <p className="flex justify-between gap-3 font-semibold text-white"><span>{o.label}</span><span>{o.price_cents ? usd(o.price_cents) : "Free"}</span></p>
                      <ul className="list-disc space-y-0.5 pl-4 text-xs text-white/70">{o.lines.map((x) => <li key={x}>{x}</li>)}</ul>
                    </li>
                  ))}
                </ul>
              ) : null}
              <p className="text-sm text-white/75">{!single && <>{priceLine(b.options)}. </>}<Link className="re-link" to={join} onClick={() => setLanding(`/beat?b=${b.id}`)}>Join free to license it</Link></p>
            </li>
          ))}
        </ul>
        {one && <p className="text-sm"><Link className="re-link" to="/beat">See every beat</Link></p>}
      </section>
      <footer className="flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[13px] text-white/60">
        <Link to="/guide" className="re-link">Everything on Music ConnectZ</Link><a href="/privacy.html" className="re-link">Privacy</a><a href="/terms.html" className="re-link">Terms</a>
      </footer>
    </main>
  );
}
