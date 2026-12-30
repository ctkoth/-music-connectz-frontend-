// What plays next: the pure half of the app's player (nowPlaying.js holds the live one). A queue is a list of tracks and the
// ORDER they play in, so shuffle never loses the running order and can be switched off mid-song.

export const REPEATS = ["off", "all", "one"];

/** A playlist's rows as tracks, in order. A row can be several (an album) or none (a link nothing here can play). */
export function tracksOf(pl) {
  const from = { id: pl?.id, title: pl?.title || "Playlist" };
  return (pl?.items || []).flatMap((it) => (it.play || []).map((p, n, all) => ({
    ...p,
    key: `pl${from.id}:${it.id}:${n}`,
    row: it.id,
    item: it.post_id ? `post:${it.post_id}` : "",
    title: (all.length > 1 && p.title) || it.title || it.url || p.label || "Untitled",
    author: it.author || "",
    artist: it.artist || "",
    url: it.url || "",
    image: it.image || "",
    from,
  })));
}

const shuffled = (n, first, rnd) => {
  const rest = [...Array(n).keys()].filter((i) => i !== first);
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  return first == null ? rest : [first, ...rest];
};

/** A queue starting at track `at`. Shuffled with no `at`, it starts anywhere. */
export function makeQueue(tracks, at = null, { shuffle = false, repeat = "off" } = {}, rnd = Math.random) {
  if (!tracks.length) return null;
  const start = at == null ? (shuffle ? null : 0) : Math.max(0, Math.min(tracks.length - 1, at));
  const order = shuffle ? shuffled(tracks.length, start, rnd) : [...tracks.keys()];
  return { tracks, order, pos: shuffle ? 0 : start, shuffle, repeat, bad: [] };
}

export const current = (q) => (q ? q.tracks[q.order[q.pos]] : null);

/** The queue one track on, or null when it is over. `auto`: the track ended by itself, so "repeat one" plays it again. */
export function forward(q, auto = false) {
  if (!q) return null;
  if (auto && q.repeat === "one") return { ...q };
  const good = (p) => !q.bad.includes(q.order[p]);
  for (let p = q.pos + 1; p < q.order.length; p++) if (good(p)) return { ...q, pos: p };
  if (q.repeat === "off") return null;
  for (let p = 0; p <= q.pos; p++) if (good(p)) return { ...q, pos: p };
  return null;
}

export function back(q) {
  if (!q) return null;
  for (let p = q.pos - 1; p >= 0; p--) if (!q.bad.includes(q.order[p])) return { ...q, pos: p };
  return { ...q };
}

/** This one wouldn't play: remember it, so a queue of broken files stops instead of going round for ever. */
export const markBad = (q) => (q ? { ...q, bad: [...new Set([...q.bad, q.order[q.pos]])] } : null);

/** Shuffle on or off, staying on the song that is playing. */
export function setShuffle(q, on, rnd = Math.random) {
  if (!q || q.shuffle === on) return q;
  const now = q.order[q.pos];
  return on ? { ...q, shuffle: true, order: shuffled(q.tracks.length, now, rnd), pos: 0 }
    : { ...q, shuffle: false, order: [...q.tracks.keys()], pos: now };
}

export const nextRepeat = (r) => REPEATS[(REPEATS.indexOf(r) + 1) % REPEATS.length];
export const REPEAT_WORDS = { off: "Repeat is off", all: "Repeating the whole playlist", one: "Repeating this song" };

/** What comes after this one, for the "Up next" list: [{track, pos}]. */
export const upNext = (q) => (q ? q.order.map((i, pos) => ({ track: q.tracks[i], pos })).slice(q.pos + 1) : []);

/** How tall the provider's own player is in the bar. YouTube asks for at least 200px, and it stays in view while it plays. */
export const frameHeight = (t) => (t.aspect ? 200 : Math.max(80, Math.min(232, Number(t.height) || 166)));

/** The address the frame opens: the server's, plus what makes it start by itself where the provider allows it. */
export function frameSrc(t, origin) {
  let u;
  try { u = new URL(t.src); } catch { return t.src; }
  if (t.provider === "youtube") {
    for (const [k, v] of Object.entries({ enablejsapi: "1", autoplay: "1", playsinline: "1", rel: "0", origin })) u.searchParams.set(k, v);
  } else if (t.provider === "soundcloud") u.searchParams.set("auto_play", "true");
  return u.toString();
}
