// What a visitor with no account gets at /book, the address people share. It used to be the sign-in form, so a link
// posted as "book summaries" opened on a page that never mentioned books.
//
// It decides nothing: the shelves, what each plan hears, the daily prompts and the caveat are GET /api/economy/bookz/public/.
// It never plays a summary, and says an account is needed before a book is pressed. A pressed book travels through sign-up
// (landing.js) and is open on the other side (?open=).
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import { filterBooks } from "../bookPlayer.js";
import BookCover from "../components/BookCover.jsx";
import JoinLink from "../components/JoinLink.jsx";
import { IconImg } from "../IconImg.jsx";
import { setLanding } from "../landing.js";
import { usePageTitle } from "../pageTitle.js";
import { storedRef } from "../referral.js";

const TIER = { free: "Free", premium: "Premium", statz: "StatZ" };

function Fact({ title, children }) {
  return (
    <div className="border-t border-white/15 pt-3">
      <h3 className="font-display text-lg font-extrabold text-white">{title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-white/70">{children}</p>
    </div>
  );
}

export default function PublicBookZ() {
  usePageTitle("BookZ: book summaries, read to you", "Audio summaries of books by title or genre. Written by AI, read aloud by your own device. Free to join.");
  const { pathname, search } = useLocation();
  const [d, setD] = useState(null);
  const [err, setErr] = useState(false);
  const [genre, setGenre] = useState("");
  const [q, setQ] = useState("");
  const load = () => { setErr(false); api("/api/economy/bookz/public/", { auth: false }).then(setD).catch(() => setErr(true)); };
  useEffect(load, []);
  // Whichever way they join or sign in from here, they come back to BookZ rather than to the home screen.
  useEffect(() => { setLanding(`${pathname}${search}`); }, [pathname, search]);

  const hits = useMemo(() => (d ? filterBooks(d.books, genre, q) : []), [d, genre, q]);
  const ref = storedRef();
  const join = ref ? `/register?ref=${encodeURIComponent(ref)}` : "/register";
  const shelves = (d?.genres || []).map((g) => [g, hits.filter((b) => b.genre === g)]).filter(([, b]) => b.length);

  return (
    <main className="mx-auto min-h-screen max-w-5xl space-y-12 px-4 py-6">
      {/* Room on the right for the language picker and guide button that float over every logged-out page. */}
      <header className="flex items-center gap-4 pr-28">
        <Link to="/" className="flex items-center gap-2">
          <img src="/logo-160.png" alt="" className="h-9 w-9 rounded-xl" />
          <span className="font-display font-extrabold tracking-tight">Music ConnectZ</span>
        </Link>
      </header>

      <section className="grid items-center gap-6 sm:grid-cols-[260px_minmax(0,1fr)] sm:gap-10">
        <IconImg icon="bookz.jpg" alt="BookZ" className="w-44 rounded-3xl shadow-neon sm:w-full" />
        <div className="space-y-4">
          <h1 className="font-display text-4xl font-extrabold leading-tight text-white sm:text-5xl">Book summaries, read to you</h1>
          <p className="max-w-prose text-white/75">Pick a book by title or genre and hear what it says in minutes. BookZ is part of Music ConnectZ and free to join.</p>
          <div className="flex flex-wrap items-center gap-4">
            <JoinLink className="neon-btn-primary !w-auto px-6">Join free</JoinLink>
            <Link to="/login" className="re-link py-2">Sign in</Link>
          </div>
        </div>
      </section>

      {d && (
        <section className="space-y-5" aria-labelledby="bz-get">
          <h2 id="bz-get" className="font-display text-2xl font-extrabold text-white">What you get</h2>
          <ul className="grid grid-cols-3 gap-2 sm:gap-4">
            {d.lengths.map((l) => (
              <li key={l.minutes} className="rounded-xl border-2 border-white/15 p-3 sm:p-4">
                <p className="font-display text-2xl font-extrabold text-mcz-cyan sm:text-3xl">{l.minutes} min</p>
                <p className="text-[13px] text-white/75">{l.open ? "Free plan" : `With ${TIER[l.tier]}`}</p>
              </li>
            ))}
          </ul>
          <div className="grid gap-5 sm:grid-cols-2">
            <Fact title="Every book, on every plan">Your plan sets how long a summary can run, never which books you can open.</Fact>
            <Fact title="In a voice you pick">Choose how it's worded in VoiceZ. Your own phone or computer reads it aloud, so listening is free and has no limit.</Fact>
            <Fact title="What it costs">A summary somebody already asked for is free. A new one uses one AI prompt, and the free plan has {d.free_daily_prompts} a day. If it can't be written, nothing is charged.</Fact>
            <Fact title="A book for every skill">Pick your persona, from rapper to weightlifter, and see a book for each of its skills. Or pick a faith, a political outlook or a college course.</Fact>
            <Fact title="Your own library">Save a book, then read the summary or have it read to you later. It keeps your place.</Fact>
            <Fact title="Your slang, your emoji">Summaries follow your VoiceZ switches for slang and emoji. Explicit wording is there too, for members 18 and over.</Fact>
            <Fact title="Hands free">Pause, skip, change the speed or set a sleep timer.</Fact>
          </div>
          <p className="max-w-prose text-[13px] text-white/60">{d.caveat}</p>
        </section>
      )}

      <section className="space-y-5" aria-labelledby="bz-list">
        <div>
          <h2 id="bz-list" className="font-display text-2xl font-extrabold text-white">The books</h2>
          {d && <p className="mt-1 text-sm text-white/70">{d.books.length} on the shelves, and members can search for others by title. Listening needs a free account: tap a book to join, and it opens when you're in.</p>}
        </div>
        {err && <p role="alert" className="text-sm text-mcz-ember">Couldn't load the books. <button type="button" className="re-link" onClick={load}>Try again</button></p>}
        {!d && !err && <p className="flex items-center gap-2 text-white/60"><Loader2 className="animate-spin" size={16} /> Loading the shelves…</p>}
        {d && (
          <>
            <input className="neon-input max-w-md" type="search" maxLength={120} aria-label="Find a title or author on the shelves" placeholder="Title or author"
                   value={q} onChange={(e) => setQ(e.target.value)} />
            <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Genre">
              {["", ...d.genres].map((g) => (
                <button key={g || "all"} type="button" aria-pressed={genre === g} onClick={() => setGenre(g)}
                        className={`min-h-[40px] shrink-0 rounded-full border px-4 text-sm transition ${genre === g ? "border-mcz-cyan bg-mcz-cyan/15 text-white" : "border-white/20 text-white/75 hover:border-white/50"}`}>{g || "All"}</button>
              ))}
            </div>
            {!shelves.length && <p className="text-sm text-white/70">Not on the shelves. Members can search for books beyond these.</p>}
            {shelves.map(([g, books]) => (
              <section key={g}>
                <h3 className="font-display text-lg font-extrabold text-white">{g}</h3>
                <ul className={genre || q.trim() ? "mt-2 grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-4" : "mt-2 flex snap-x gap-3 overflow-x-auto pb-2"}>
                  {books.map((b) => (
                    <li key={b.key} className={genre || q.trim() ? "" : "w-28 shrink-0 snap-start sm:w-32"}>
                      <Link to={join} onClick={() => setLanding(`${pathname}?open=${encodeURIComponent(b.key)}`)} className="block">
                        <BookCover book={b} />
                        <span className="mt-1.5 line-clamp-2 block text-[13px] font-semibold leading-tight text-white">{b.title}</span>
                        <span className="block truncate text-[12px] text-white/60">{b.author}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </section>

      <footer className="flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[13px] text-white/60">
        <span>Covers and book search from <a className="re-link" href="https://openlibrary.org" target="_blank" rel="noreferrer">Open Library</a>.</span>
        <Link to="/guide" className="re-link">Everything on Music ConnectZ</Link>
        <a href="/privacy.html" className="re-link">Privacy</a>
        <a href="/terms.html" className="re-link">Terms</a>
      </footer>
    </main>
  );
}
