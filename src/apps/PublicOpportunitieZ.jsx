// What a visitor with no account gets at /opportunitie: what is up, or the one that was shared (?o=12). GET opportunitiez/public/ decides.
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import JoinLink from "../components/JoinLink.jsx";
import { Facts, Pay } from "../components/opportunitiez/Card.jsx";
import { Skills } from "../components/lessonz/bits.jsx";
import { setLanding } from "../landing.js";
import { LOGO } from "../logo.js";
import { usePageTitle } from "../pageTitle.js";

export default function PublicOpportunitieZ() {
  const { pathname, search } = useLocation(), o = new URLSearchParams(search).get("o"), one = /^\d+$/.test(o || "") ? o : "";
  const [d, setD] = useState(null), [err, setErr] = useState(false), [q, setQ] = useState(""), [skill, setSkill] = useState(""), ticket = useRef(0);
  const load = () => {
    const mine = ++ticket.current, p = new URLSearchParams(one ? { id: one } : { ...(q.trim() ? { q: q.trim() } : {}), ...(skill ? { skill } : {}) }).toString();
    setErr(false);
    api(`/api/economy/opportunitiez/public/${p ? `?${p}` : ""}`, { auth: false }).then((r) => { if (mine === ticket.current) setD(r); }).catch(() => { if (mine === ticket.current) setErr(true); });
  };
  useEffect(() => { const t = setTimeout(load, d === null ? 0 : 300); return () => clearTimeout(t); }, [one, q, skill]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setLanding(`${pathname}${search}`); }, [pathname, search]);
  const single = one && d?.results.length === 1 ? d.results[0] : null;
  usePageTitle(single ? `${single.title}: ${single.pay_line}` : "Work for musicians and artists", "Paid work, royalty splits and trades posted by independent artists, with the pay said up front.");
  return (
    <main className="mx-auto min-h-screen max-w-3xl space-y-8 px-4 py-6">
      <header className="flex items-center gap-4 pr-28"><Link to="/" className="flex items-center gap-2"><img src={LOGO} alt="" className="h-9 w-9 rounded-xl" /><span className="font-display font-extrabold tracking-tight">Music ConnectZ</span></Link></header>
      <section className="space-y-3">
        <h1 className="break-words font-display text-4xl font-extrabold leading-tight sm:text-5xl">{single ? single.title : "Work that says what it pays"}</h1>
        {single ? <><p><Pay o={single} big /></p><p className="break-words text-white/75"><Facts o={single} /></p><p className="text-white/75">From <Link className="re-link" to={`/u/${single.by}`}>@{single.by}</Link></p>{single.about && <p className="max-w-prose whitespace-pre-line break-words text-white/85">{single.about}</p>}</>
          : <p className="max-w-prose text-white/75">Singers, drummers, producers, designers. Answer one with your best work, or post what your song needs.</p>}
        <div className="flex flex-wrap items-center gap-4"><JoinLink className="neon-btn-primary !w-auto px-6">{single ? "Join free and answer" : "Join free"}</JoinLink><Link to="/login" className="re-link py-2">Sign in</Link></div>
      </section>
      <section className="space-y-4" aria-label="Postings">
        {!one && d && <><input type="search" className="neon-input max-w-md" maxLength={80} placeholder="Song, sound or city" aria-label="Search postings" value={q} onChange={(e) => setQ(e.target.value)} /><Skills skills={d.skills} value={skill} onPick={setSkill} /></>}
        {err && <p role="alert" className="text-sm text-mcz-ember">Couldn't load the postings. <button type="button" className="re-link" onClick={load}>Try again</button></p>}
        {!d && !err && <p className="text-white/60"><Loader2 className="mr-2 inline animate-spin" size={16} />Loading…</p>}
        {d?.results.length === 0 && <p className="text-white/75">{one ? "That one isn't up any more." : q || skill ? "Nothing matches that." : "Nothing is up right now."}</p>}
        {!one && <ul className="divide-y divide-white/15">{d?.results.map((x) => <li key={x.id} className="space-y-1 py-4"><p className="flex flex-wrap items-baseline justify-between gap-x-4"><Link to={x.path} className="min-w-0 break-words font-display text-lg font-bold hover:text-mcz-cyan">{x.title}</Link><Pay o={x} /></p><p className="break-words text-sm text-white/70"><Facts o={x} /></p></li>)}</ul>}
        {one && <p className="text-sm"><Link className="re-link" to="/opportunitie">See everything that's up</Link></p>}
      </section>
      <footer className="flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[13px] text-white/60"><Link to="/guide" className="re-link">Everything on Music ConnectZ</Link><a href="/privacy.html" className="re-link">Privacy</a><a href="/terms.html" className="re-link">Terms</a></footer>
    </main>
  );
}
