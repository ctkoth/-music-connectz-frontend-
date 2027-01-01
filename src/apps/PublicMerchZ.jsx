// What a visitor with no account gets at /merch: the same shelf, one thing (?i=12) or one member's shop (?by=name). Buying goes to
// sign-up, and the same thing is open on the other side. GET /api/economy/merch/public/ decides what is here.
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import { usd } from "../beatStore.js";
import JoinLink from "../components/JoinLink.jsx";
import { About, Browse } from "../components/merchz/Shop.jsx";
import { setLanding } from "../landing.js";
import { LOGO } from "../logo.js";
import { usePageTitle } from "../pageTitle.js";

const SHELF = "/api/economy/merch/public/";

export default function PublicMerchZ() {
  const { pathname, search } = useLocation(), nav = useNavigate(), p = new URLSearchParams(search);
  const id = /^\d+$/.test(p.get("i") || "") ? p.get("i") : "", by = /^[\w.-]{1,150}$/.test(p.get("by") || "") ? p.get("by") : "";
  const [d, setD] = useState(null), [err, setErr] = useState(""), it = id && d?.items[0];
  const load = () => { setErr(""); setD(null); api(`${SHELF}?id=${id}`, { auth: false }).then(setD).catch((e) => setErr(e.message)); };
  useEffect(() => { if (id) load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setLanding(`${pathname}${search}`); }, [pathname, search]);
  usePageTitle(it ? `${it.title} by ${it.seller}` : by ? `${by}'s shop` : "MerchZ: made by artists", "Clothes, art, sample packs and more, sold by the people who made them. On Music ConnectZ.");
  return (
    <main className="mx-auto min-h-screen max-w-3xl space-y-8 px-4 py-6">
      <header className="flex items-center gap-4 pr-28"><Link to="/" className="flex items-center gap-2"><img src={LOGO} alt="" className="h-9 w-9 rounded-xl" /><span className="font-display font-extrabold tracking-tight">Music ConnectZ</span></Link></header>
      {id ? <section className="space-y-5">
        {err && <p role="alert" className="text-sm text-mcz-ember">Couldn't open it. <button type="button" className="re-link" onClick={load}>Try again</button></p>}
        {!d && !err && <p className="text-white/60"><Loader2 className="mr-2 inline animate-spin" size={16} />Loading…</p>}
        {d && !it && <p className="text-white/80">This isn't on sale any more.</p>}
        {it && <><About it={it} /><p className="text-sm text-white/75">Sold by <Link className="re-link" to={`/u/${it.seller}`}>@{it.seller}</Link> · <Link className="re-link" to={`/merch?by=${it.seller}`}>More from this shop</Link></p>
          <JoinLink className="neon-btn-primary">Join free to buy it · {usd(it.total_cents)}</JoinLink>
          {it.delivery === "ship" && <p className="text-xs text-white/65">{d.rule}</p>}</>}
        <Link className="re-link text-sm" to="/merch">See the whole shop</Link>
      </section> : <>
        <section className="space-y-3"><h1 className="break-words font-display text-4xl font-extrabold leading-tight text-white sm:text-5xl">{by ? `@${by}'s shop` : "Made by artists, sold by them"}</h1>
          <p className="max-w-prose text-white/75">Downloads open the moment you pay. Anything shipped has your money held until it arrives.</p>
          <div className="flex flex-wrap items-center gap-4"><JoinLink className="neon-btn-primary !w-auto px-6">Join free</JoinLink><Link to="/login" className="re-link py-2">Sign in</Link></div></section>
        <Browse path={SHELF} auth={false} by={by} onBy={() => nav("/merch")} onOpen={(x) => { nav(`/merch?i=${x.id}`); window.scrollTo(0, 0); }} empty={<p className="text-sm text-white/75">Nothing on sale yet. Join free and yours can be the first.</p>} /></>}
      <footer className="flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[13px] text-white/60"><Link to="/guide" className="re-link">Everything on Music ConnectZ</Link><a href="/privacy.html" className="re-link">Privacy</a><a href="/terms.html" className="re-link">Terms</a></footer>
    </main>
  );
}
