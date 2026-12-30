import { useEffect, useRef } from "react";
import { api, tokenStore } from "../api.js";
import { frameHeight, frameSrc } from "../playQueue.js";
import { loadWidgetApi, watchPlayer } from "../soundcloudPlay.js";
import { nextTrack, notePlaying, skipBroken } from "../nowPlaying.js";
import { anonId } from "../track.js";

let yt = null;
/** YouTube's own player script, fetched the first time a YouTube track comes up and never before. */
function youtubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  yt ||= new Promise((ok, no) => {
    const before = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { before?.(); ok(window.YT); };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => { yt = null; no(new Error("no youtube script")); };
    document.head.appendChild(s);
  });
  return yt;
}

/** A track that lives somewhere else, in that provider's own player and at an address our server built. YouTube and SoundCloud
 *  say when a song ends, so the list goes on by itself; the others don't, and the bar says to press Next. */
export default function PlayerFrame({ track }) {
  const box = useRef(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    let gone = false, ctl = null, unwatch = null;
    const turn = () => ctl?.();
    window.addEventListener("mcz-player-toggle", turn);
    if (track.provider === "youtube") {
      youtubeApi().then((YT) => {
        if (gone) return;
        const p = new YT.Player(el, { events: {
          onStateChange: (e) => { if (gone) return; notePlaying(e.data === 1 || e.data === 3); if (e.data === 0) nextTrack(true); },
          onError: () => { if (!gone) skipBroken(); },
        } });
        ctl = () => (p.getPlayerState?.() === 1 ? p.pauseVideo() : p.playVideo?.());
      }).catch(() => {});
    } else if (track.provider === "soundcloud") {
      loadWidgetApi().then((SC) => {
        if (gone) return;
        const w = SC.Widget(el), on = SC.Widget.Events;
        w.bind(on.PLAY, () => !gone && notePlaying(true));
        w.bind(on.PAUSE, () => !gone && notePlaying(false));
        w.bind(on.FINISH, () => !gone && nextTrack(true));
        w.bind(on.ERROR, () => !gone && skipBroken());
        ctl = () => w.toggle();
      }).catch(() => {});
      // A SoundCloud player on somebody's post counts a listen for them here, as it does on the post itself.
      if (track.item && track.index != null && tokenStore.get()) {
        const id = track.item.split(":")[1];
        unwatch = watchPlayer(el, async (seconds) => {
          const r = await api(`/api/economy/postz/${id}/embed-play/`, { method: "POST", body: { index: track.index, seconds, anon_id: anonId() } });
          return !(r?.counted || r?.reason);
        });
      }
    }
    return () => { gone = true; window.removeEventListener("mcz-player-toggle", turn); unwatch?.(); notePlaying(false); };
  }, [track.key, track.turn]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <iframe ref={box} key={`${track.key}:${track.turn}`} title={`${track.label || track.provider}: ${track.title}`} src={frameSrc(track, window.location.origin)}
            className="w-full rounded-xl border-0 bg-black" style={{ height: frameHeight(track) }}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
  );
}
