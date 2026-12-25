// Song map: the shape of a finished song, the clip to post, and other ways to open it. songMap.js reads it (in the mastering worker) and
// cuts it; this only draws, plays and says it. Nothing leaves the device until the member sends a version to the coach.
import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Loader2, Play, Square, Upload } from "lucide-react";
import { decodeFile, run, saveBlob, slug, toAudioBuffer } from "../mastering/client.js";
import { handOff, onHandoff } from "../handoff.js";
import { shellHas } from "../standalone.js";
import { RHYME_COLORS } from "../lyricStyle.js";
import { songCard } from "../songCard.js";
import { barsOn, CLIP_SECONDS, clipAt, clipSpots, clock, factLine, isSilent, joinPieces, mapLines, nearestBar, openings, workingCopy } from "../songMap.js";
import { useAuth } from "../auth/AuthContext.jsx";
import CopyButton from "./CopyButton.jsx";

const HEAR = 40;          // seconds of another opening that are played
const COUNTS = 30;        // where Spotify starts counting a play
const COUNTS_URL = "https://support.spotify.com/us/artists/article/how-we-count-streams/";
const seconds = (text) => { const m = /^(\d{1,2}):([0-5]\d)$/.exec(String(text || "").trim()); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const color = (letter) => RHYME_COLORS[(letter.charCodeAt(0) - 65) % RHYME_COLORS.length];

/** The song from left to right: its parts on top, how strong each bar is below, the clip as a window, and the 30-second line. */
function Picture({ map, clip, onPick, head }) {
  const pct = (t) => `${(100 * Math.max(0, Math.min(map.secs, t))) / map.secs}%`;
  return (
    <div className="relative select-none overflow-hidden rounded-xl border border-white/10 bg-black/40">
      <div className="relative h-6">
        {map.parts.map((p, i) => (
          <button key={i} type="button" onClick={() => onPick(p.from)} title={`Part ${p.letter}, ${clock(p.from)} to ${clock(p.to)}${p.main ? ": the part that comes back" : ""}`}
            className="absolute inset-y-0 overflow-hidden border-r border-black/60 text-[11px] font-bold leading-6 text-black"
            style={{ left: pct(p.from), width: pct(p.to - p.from), background: color(p.letter), opacity: p.main ? 1 : 0.62 }}>{p.letter}{p.main ? "★" : ""}</button>
        ))}
      </div>
      <button type="button" aria-label="The song's strength, bar by bar. Tap to start the clip there." className="relative block h-24 w-full cursor-pointer"
        onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX) onPick(((e.clientX - r.left) / r.width) * map.secs); }}>
        {map.level.map((v, i) => {
          const from = map.bars[i], inside = from >= clip.from - 0.01 && from < clip.to - 0.01;
          return <span key={i} className={`absolute bottom-0 ${inside ? "bg-mcz-cyan" : "bg-white/30"}`} style={{ left: pct(from), width: `calc(${pct(map.barSecs)} - 1px)`, height: `${Math.round(v * 92)}%` }} />;
        })}
        <span className="absolute inset-y-0 border-x-2 border-mcz-cyan bg-mcz-cyan/10" style={{ left: pct(clip.from), width: pct(clip.to - clip.from) }} />
        {map.secs > COUNTS && <span className="absolute inset-y-0 w-0.5 bg-mcz-gold" style={{ left: pct(COUNTS) }}><span className="absolute left-1 top-0.5 rounded bg-black/70 px-1 text-[10px] text-mcz-gold">0:30</span></span>}
        <span ref={head} className="absolute inset-y-0 w-0.5 bg-white" style={{ display: "none" }} />
      </button>
    </div>
  );
}

export default function SongMap({ appKey = "songz" }) {
  const { user } = useAuth() || {};
  const [song, setSong] = useState(null);          // { name, channels, rate }
  const [read, setRead] = useState(null);          // { map, key }
  const [busy, setBusy] = useState(null);          // { p, what }
  const [err, setErr] = useState("");
  const [coach, setCoach] = useState(null);        // the moment the marketability coach named, in seconds
  const [at, setAt] = useState(0);
  const [len, setLen] = useState(15);
  const [fade, setFade] = useState(false);
  const [playing, setPlaying] = useState("");      // "", "clip", or an opening's key
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [cover, setCover] = useState(null);
  const [note, setNote] = useState("");
  const job = useRef(0), sound = useRef(null), head = useRef(null);

  const map = read?.map, clip = useMemo(() => (map ? clipAt(map, at, len) : null), [map, at, len]);
  const spots = useMemo(() => (map ? clipSpots(map, coach) : []), [map, coach]), ways = useMemo(() => (map ? openings(map) : []), [map]);

  const stop = () => { const s = sound.current; sound.current = null; if (s) { cancelAnimationFrame(s.raf); s.ctx.close().catch(() => {}); } if (head.current) head.current.style.display = "none"; setPlaying(""); };
  useEffect(() => () => { job.current++; const s = sound.current; if (s) { cancelAnimationFrame(s.raf); s.ctx.close().catch(() => {}); } }, []);

  const open = async (buffer, name, start = null) => {
    const id = ++job.current;
    stop(); setErr(""); setNote(""); setRead(null); setSong(null); setBusy({ p: 0.01, what: "Opening your song" });
    try {
      const d = await decodeFile(buffer, "Song map reads songs");
      if (id !== job.current) return;
      if (isSilent(d.channels)) { setErr("There is no sound in that file."); return; }
      const small = workingCopy(d.channels, d.sampleRate);
      const got = await run("songmap", { mono: small.mono, sampleRate: small.rate }, { transfer: [small.mono.buffer], onProgress: (p, what) => { if (id === job.current) setBusy({ p, what }); } });
      if (id !== job.current) return;
      if (!got.map) { setErr("That is too short to have parts. Song map needs about 30 seconds or more."); return; }
      const clean = String(name || "My song").replace(/\.[a-z0-9]{2,4}$/i, "");
      setSong({ name: clean, channels: d.channels, rate: d.sampleRate });
      setTitle(clean.slice(0, 80)); setArtist((a) => a || (user?.username ? `@${user.username}` : ""));
      setRead(got); setCoach(start); setAt(clipSpots(got.map, start)[0]?.at ?? got.map.bars[0]);
    } catch (e) { if (id === job.current) setErr(e.message); } finally { if (id === job.current) setBusy(null); }
  };
  const latest = useRef(open);
  latest.current = open;
  // "Cut this clip" on the marketing plan: the song itself when this tab still has it, and the coach's moment either way.
  useEffect(() => onHandoff("songmap", (p) => {
    const start = seconds(p?.start);
    if (p?.url) { fetch(p.url).then((r) => { if (!r.ok) throw new Error(); return r.arrayBuffer(); }).then((b) => latest.current(b, p.name, start)).catch(() => { setCoach(start); setErr("That recording couldn't be opened from here. Open the song's file instead."); }); return; }
    setCoach(start);
    if (start !== null) setNote(`Open the song and the clip starts at ${clock(start)}, the coach's pick.`);
  }), []);
  const onFile = async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) open(f, f.name, coach); };

  /** Play some audio, round and round for a clip, with the line moving over the picture. */
  const play = async (name, channels, { loop = false, from = null } = {}) => {
    stop();
    const ctx = new (window.AudioContext || window.webkitAudioContext)(), s = { ctx, raf: 0 };
    sound.current = s; setPlaying(name);
    await ctx.resume();
    if (sound.current !== s) return;
    const src = ctx.createBufferSource(), t0 = ctx.currentTime + 0.03;
    src.buffer = toAudioBuffer(ctx, channels, song.rate); src.loop = loop; src.connect(ctx.destination); src.start(t0);
    src.onended = () => { if (sound.current === s) stop(); };
    if (from === null) return;
    const move = () => { if (sound.current !== s || !head.current) return; const t = Math.max(0, ctx.currentTime - t0) % src.buffer.duration; head.current.style.display = "block"; head.current.style.left = `${(100 * (from + t)) / map.secs}%`; s.raf = requestAnimationFrame(move); };
    move();
  };
  const cutClip = () => joinPieces(song.channels, song.rate, [[clip.from, clip.to]], fade ? Math.min(1.5, (clip.to - clip.from) / 4) : 0.004);
  const hearClip = () => (playing === "clip" ? stop() : play("clip", cutClip(), { loop: true, from: clip.from }));
  const pickAt = (t) => { stop(); setAt(nearestBar(map, t)); setNote(""); };
  const short = (pieces) => { let left = HEAR; return pieces.map(([a, z]) => { const n = Math.min(z - a, left); left -= n; return [a, a + n]; }).filter(([a, z]) => z > a); };

  /** Make a file of some audio. The arrays are fresh, so they are given to the worker rather than copied. */
  const fileOf = async (channels, format) => {
    // An MP3 can only be made at these rates, and there is none to pick on this screen.
    const rate = format === "mp3" && ![32000, 44100, 48000].includes(song.rate) ? 44100 : undefined;
    const r = await run("export", { channels, sampleRate: song.rate, options: { format, kbps: 320, bitDepth: 16, ceilingDb: 0, rate } }, { transfer: channels.map((c) => c.buffer), onProgress: (p, what) => setBusy({ p, what }) });
    return new Blob([r.bytes], { type: format === "mp3" ? "audio/mpeg" : "audio/wav" });
  };
  const working = async (what, fn) => { stop(); setErr(""); setNote(""); setBusy({ p: 0.05, what }); try { await fn(); } catch (e) { setErr(e.message || "That didn't work. Try again."); } finally { setBusy(null); } };
  const saveClip = (format) => working("Cutting the clip", async () => { saveBlob(`${slug(song.name)}-clip-${clock(clip.from).replace(":", "m")}.${format}`, await fileOf(cutClip(), format)); setNote("Saved to your downloads."); });
  const saveWay = (w, format) => working("Making that version", async () => { saveBlob(`${slug(song.name)}-${w.key === "short" ? "shorter-intro" : "opens-on-it"}.${format}`, await fileOf(joinPieces(song.channels, song.rate, w.pieces), format)); setNote("Saved to your downloads."); });
  const toCoach = (w) => working("Making that version", async () => { const b = await fileOf(joinPieces(song.channels, song.rate, w.pieces), "mp3"); handOff(appKey, `${appKey}-take`, { kind: "clip", url: URL.createObjectURL(b), name: `${slug(song.name)}-new-opening.mp3` }); });
  const toVideo = () => working("Making the picture", async () => {
    const card = await songCard({ title: title.trim(), artist: artist.trim(), cover }), wav = await fileOf(cutClip(), "wav");
    handOff("videoz", "videoz-timeline", { aspect: "9:16", items: [{ url: URL.createObjectURL(card), name: title.trim() || song.name, kind: "image", seconds: Math.round((clip.to - clip.from) * 100) / 100 }, { url: URL.createObjectURL(wav), name: `${song.name} (clip)`, kind: "audio" }] });
  });

  const facts = map ? factLine(map, read.key) : "";
  const pill = (on) => `pill ${on ? "ring-1 ring-mcz-cyan !text-mcz-cyan" : ""}`;
  return (
    <div className="space-y-3 text-sm">
      <p className="text-xs text-white/65">Open a finished song and see its shape: what comes back, when it first arrives, and how it builds. Then cut the clip to post, or hear
        the song opened another way. Free, on this device, nothing is uploaded.</p>
      <label className={`re-btn !w-auto cursor-pointer px-4 ${busy ? "pointer-events-none opacity-50" : ""}`}>
        <Upload size={14} /> {song ? "Open another song" : "Open your song"}
        <input type="file" accept="audio/*,video/mp4,video/webm" className="hidden" disabled={!!busy} onChange={onFile} />
      </label>
      {busy && <div role="status" className="space-y-1"><p className="text-xs text-white/70"><Loader2 size={12} className="mr-1 inline animate-spin" />{busy.what}… {Math.round((busy.p || 0) * 100)}%</p>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-mcz-cyan" style={{ width: `${Math.round((busy.p || 0) * 100)}%` }} /></div></div>}
      {err && <p role="alert" className="text-sm text-mcz-gold">{err}</p>}
      {note && <p role="status" className="text-xs text-emerald-300">{note}</p>}

      {map && song && (
        <>
          <p className="truncate font-semibold">{song.name}</p>
          <Picture map={map} clip={clip} onPick={pickAt} head={head} />
          <p className="text-[11px] text-white/55">The same letter is the same part again, and ★ is the one that comes back. A rough map: it goes by sound, so a part played very differently can be missed.</p>
          <ul className="space-y-1 text-xs text-white/80">{mapLines(map).map((l) => <li key={l}>{l}</li>)}</ul>
          {map.secs > COUNTS && <p className="text-[11px] text-white/55">The gold line is 30 seconds, where <a className="underline" href={COUNTS_URL} target="_blank" rel="noreferrer">Spotify starts counting a play</a>.</p>}
          <div className="flex items-start gap-2 rounded-lg bg-white/5 p-2"><p className="min-w-0 flex-1 text-xs text-white">{facts}</p><CopyButton text={facts} /></div>

          <section className="space-y-2 rounded-xl border border-white/10 p-3" aria-label="Cut a clip">
            <h4 className="font-display text-base font-extrabold text-white">✂️ Cut the clip to post</h4>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Where it starts">
              {spots.map((s) => <button key={s.at} type="button" aria-pressed={clip.from === s.at} onClick={() => pickAt(s.at)} className={`${pill(clip.from === s.at)} !whitespace-normal text-left`}><b className="tabular-nums">{clock(s.at)}</b>&nbsp;{s.why}</button>)}
            </div>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="How long">
              {CLIP_SECONDS.filter((n) => n <= map.secs).map((n) => <button key={n} type="button" aria-pressed={len === n} onClick={() => { stop(); setLen(n); }} className={pill(len === n)}>{n} s</button>)}
              <button type="button" className="pill" onClick={() => pickAt(barsOn(map, clip.from, -1))} aria-label="Start one bar earlier">◀ a bar</button>
              <button type="button" className="pill" onClick={() => pickAt(barsOn(map, clip.from, 1))} aria-label="Start one bar later">a bar ▶</button>
            </div>
            <p className="text-xs text-white/70"><b className="tabular-nums text-white">{clock(clip.from)} to {clock(clip.to)}</b> · {(clip.to - clip.from).toFixed(1)} seconds{map.steady ? ` · ${clip.bars} whole bar${clip.bars === 1 ? "" : "s"}, so it goes round without a hitch` : ""}</p>
            <label className="flex items-center gap-2 text-xs text-white/70"><input type="checkbox" checked={fade} onChange={(e) => { stop(); setFade(e.target.checked); }} /> Fade the end (leave it off if the video will loop)</label>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="neon-btn-primary !w-auto px-4" disabled={!!busy} onClick={hearClip}>{playing === "clip" ? <><Square size={14} /> Stop</> : <><Play size={14} /> Hear it go round</>}</button>
              <button type="button" className="re-btn !w-auto px-3" disabled={!!busy} onClick={() => saveClip("wav")}><Download size={14} /> WAV · free</button>
              <button type="button" className="re-btn !w-auto px-3" disabled={!!busy} onClick={() => saveClip("mp3")}><Download size={14} /> MP3 · free</button>
            </div>
            {shellHas("videoz") && (
              <div className="space-y-2 border-t border-white/10 pt-2">
                <p className="text-xs text-white/70">Make it a vertical video: a picture with your song's name, and this clip under it.</p>
                <div className="flex flex-wrap gap-2">
                  <input className="neon-input min-w-0 flex-1 basis-40 !py-1.5 text-xs" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} aria-label="Song title on the video" placeholder="Song title" />
                  <input className="neon-input min-w-0 flex-1 basis-32 !py-1.5 text-xs" value={artist} maxLength={60} onChange={(e) => setArtist(e.target.value)} aria-label="Artist name on the video" placeholder="Artist" />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="pill max-w-full cursor-pointer truncate">{cover ? `🖼️ ${cover.name}` : "🖼️ Add your cover (optional)"}<input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { setCover(e.target.files?.[0] || null); e.target.value = ""; }} /></label>
                  {cover && <button type="button" className="re-link text-xs" onClick={() => setCover(null)}>No cover</button>}
                  <button type="button" className="re-btn !w-auto px-4" disabled={!!busy} onClick={toVideo}>Open it in VideoZ → · free</button>
                </div>
              </div>
            )}
          </section>

          {ways.length > 0 && (
            <section className="space-y-2 rounded-xl border border-white/10 p-3" aria-label="Other ways to open the song">
              <h4 className="font-display text-base font-extrabold text-white">🚪 Hear it opened another way</h4>
              <p className="text-xs text-white/65">Cut from your own recording, on the beat. Your song's file is not changed.</p>
              {ways.map((w) => (
                <div key={w.key} className="space-y-1.5 rounded-lg bg-white/[0.04] p-2.5">
                  <p className="font-semibold text-white">{w.name}</p>
                  <p className="text-xs text-white/70">{w.what}{w.arrives !== null && map.main && ` The part that comes back is first heard at ${clock(w.arrives)} instead of ${clock(map.main.times[0])}.`}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <button type="button" className="re-btn !w-auto px-3" disabled={!!busy} onClick={() => (playing === w.key ? stop() : play(w.key, joinPieces(song.channels, song.rate, short(w.pieces), 2)))}>{playing === w.key ? <><Square size={14} /> Stop</> : <><Play size={14} /> Hear the first {HEAR} s</>}</button>
                    <button type="button" className="re-link text-xs" disabled={!!busy} onClick={() => saveWay(w, "wav")}>Save it (WAV) · free</button>
                    <button type="button" className="re-link text-xs" disabled={!!busy} onClick={() => toCoach(w)}>Put it in the coach's recorder →</button>
                  </div>
                </div>
              ))}
              <p className="text-[11px] text-white/50">Whether it opens better is for ears to say. The coach's Opening score comes from a new listen, at the price on its Send button.</p>
            </section>
          )}
        </>
      )}
    </div>
  );
}
