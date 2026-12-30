// A shared playlist, readable with no account — where /pl/:id lands.
//
// This is the page a member actually sends people: one link that carries the
// whole set, whichever platform each track lives on. Sending someone to a
// Spotify link loses the four tracks that aren't on Spotify.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import JoinLink from "../components/JoinLink.jsx";
import TryLink from "../components/TryLink.jsx";
import { AlertCircle, Loader2 } from "lucide-react";
import { api } from "../api.js";
import { asList } from "../shape.js";
import PlaylistCover from "../components/PlaylistCover.jsx";
import PlaylistTracks, { PlayAll } from "../components/PlaylistTracks.jsx";
import NowPlayingBar from "../components/NowPlayingBar.jsx";
import { useNowPlaying, stopTrack } from "../nowPlaying.js";
import { LOGO } from "../logo.js";

export default function PublicPlaylist() {
  const { id } = useParams();
  const [pl, setPl] = useState(null);
  const [err, setErr] = useState("");
  const { track } = useNowPlaying();
  useEffect(() => stopTrack, []);          // its player is on this page, so it ends with it

  useEffect(() => {
    api(`/api/playlistz/${id}/`, { auth: false })
      .then(setPl)
      .catch((e) => setErr(e.message || "That playlist isn't available."));
  }, [id]);

  const items = asList(pl?.items);

  return (
    <div className={`mx-auto min-h-screen max-w-2xl px-4 py-8 ${track ? "pb-96" : ""}`}>
      <header className="mb-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <img src={LOGO} alt="Music ConnectZ" className="h-9 w-9 rounded-xl shadow-neon" />
          <span className="font-display text-lg font-extrabold tracking-tight">Music ConnectZ</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link to="/login" className="text-sm font-semibold text-white/70 hover:text-white">Sign in</Link>
          <JoinLink owner={pl?.owner} className="rounded-xl bg-mcz-ember px-4 py-2 text-sm font-bold text-white hover:brightness-110">Join free</JoinLink>
        </div>
      </header>

      {err && (
        <div className="neon-frame flex items-start gap-2 p-4 text-sm">
          <AlertCircle size={16} className="mt-0.5 shrink-0 text-mcz-ember" />
          <div><p className="text-white/80">{err}</p><Link to="/" className="text-mcz-ember">Go home</Link></div>
        </div>
      )}

      {!pl && !err && (
        <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p>
      )}

      {pl && (
        <div className="neon-frame space-y-4 p-5">
          <div>
            {(pl.cover_url || pl.art?.length > 0) && <PlaylistCover pl={pl} className="mb-3 !block h-40 w-40 !rounded-2xl" />}
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-white">{pl.title}</h1>
            <p className="text-sm text-white/60">
              by <Link to={`/u/${pl.owner}`} className="hover:text-mcz-ember">@{pl.owner}</Link>
              {" · "}{pl.count} track{pl.count === 1 ? "" : "s"}
              {pl.rating != null && <span className="text-mcz-ember"> · {pl.rating}/10</span>}
            </p>
            {pl.description && (
              <p className="mt-2 whitespace-pre-wrap text-[14px] leading-relaxed text-white/80">{pl.description}</p>
            )}
          </div>

          {items.length > 0 && <PlayAll pl={pl} />}
          <PlaylistTracks pl={pl} />

          <div className="rounded-xl border border-mcz-ember/30 bg-mcz-ember/10 p-4 text-center text-sm">
            <p className="mb-2 text-white/80">Rate this set, comment, and build your own — free.</p>
            <JoinLink owner={pl?.owner} invite className="inline-block rounded-xl bg-mcz-ember px-5 py-2 font-bold text-white hover:brightness-110">Create your account</JoinLink>
            <div className="mt-3"><TryLink owner={pl?.owner} className="inline-block rounded-xl border border-mcz-cyan/40 px-5 py-2 text-sm font-semibold text-mcz-cyan hover:bg-mcz-cyan/10" /></div>
          </div>
        </div>
      )}
      <NowPlayingBar dock={false} />
    </div>
  );
}
