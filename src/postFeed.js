// What the PostZ screen decides for itself, kept out of React so node can test it. Order, who may see what, the plan's
// numbers and every refusal are the server's.

const arr = (x) => (Array.isArray(x) ? x : []);

export const FEEDS = [["", "Everyone"], ["following", "Following"], ["saved", "Saved"]];

/** The feed's address. `next` is the server's own marker for the page after the one on screen. */
export function feedUrl({ sort = "hot", mood = "", feed = "", q = "", limit = 30 } = {}, next = null) {
  const p = new URLSearchParams({ sort, limit: String(limit) });
  if (mood) p.set("mood", mood);
  if (feed) p.set("feed", feed);
  if (q.trim()) p.set("q", q.trim());
  if (next) { p.set("w", next.w); p.set("offset", next.offset); }
  return `/api/economy/postz/?${p}`;
}

/** An older page below what is on screen, each post once (the order moves while somebody reads). */
export function addOlder(have, more) {
  const seen = new Set(arr(have).map((p) => p.id));
  return [...arr(have), ...arr(more).filter((p) => !seen.has(p.id))];
}

/** The 30-second refresh: the newest first page, then everything older the reader had already opened. */
export function refreshTop(have, top) {
  return addOlder(top, have);
}

/** "3m ago", "5h ago", "2d ago", then the date. It said "4320m ago" for a post from three days back. */
export function agoText(sec, now = Date.now()) {
  const s = Math.max(0, Math.floor(sec || 0));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d ago`;
  const d = new Date(now - s * 1000), same = d.getFullYear() === new Date(now).getFullYear();
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", ...(same ? {} : { year: "numeric" }) });
}

/** Comments with the answers to each under it, oldest answer first. An answer whose comment isn't here stands alone. */
export function threads(comments) {
  const list = arr(comments), here = new Set(list.map((c) => c.id)), under = new Map();
  for (const c of list) if (c.parent && here.has(c.parent)) under.set(c.parent, [c, ...(under.get(c.parent) || [])]);
  return list.filter((c) => !(c.parent && here.has(c.parent))).map((c) => ({ ...c, answers: under.get(c.id) || [] }));
}

/** What the composer holds, as the server takes it: for a post, a draft and a scheduled one alike. */
export function postBody(f, items, primary = {}) {
  const several = items.filter((i) => i.type === "image").length > 1;
  return {
    title: f.title.trim(), description: f.description.trim(), genre: f.genre, freestyle: !!f.freestyle, visibility: f.visibility,
    moods: f.moods || [], not_mine: !!f.notMine,
    ...(f.anonymous ? { anonymous: true } : {}),
    gates: f.visibility === "restricted" ? f.gates || {} : {},
    skills_used: f.skills || [],
    ...(f.derived ? { derived: { id: f.derived.id, kind: f.derived.kind, title: f.derived.title } } : {}),
    ...(f.poll ? { poll: f.poll } : {}),
    ...primary, items,
    ...(several ? { is_album: true } : {}),
  };
}

/** A kept draft back in the composer's own fields. */
export function fromDraft(d) {
  const p = d?.payload || {}, items = arr(p.items), of = (t) => items.find((i) => i.type === t);
  const work = {};
  for (const t of ["audio", "video"]) if (of(t)?.url || p.media_type === t) work[`${t}_url`] = of(t)?.url || p.media_url;
  if (of("text")?.lyrics) work.lyrics = of("text").lyrics;
  return {
    title: p.title || "", description: p.description || "", genre: p.genre || "", freestyle: !!p.freestyle,
    visibility: p.visibility || "public", moods: arr(p.moods), notMine: !!p.not_mine, anonymous: !!p.anonymous, gates: p.gates || {},
    skills: arr(p.skills_used), derived: p.derived || null,
    poll: p.poll ? { options: arr(p.poll.options), days: p.poll.days || 7 } : null, work,
    pictures: items.filter((i) => i.type === "image" && i.url).map((i, n) => ({ key: `d${d.id}-${n}`, type: "image", title: i.title || "", url: i.url })),
  };
}

const pad = (n) => String(n).padStart(2, "0");
/** A moment as a datetime-local box shows it, in this device's own time. */
export function toLocalInput(when) {
  const d = new Date(when);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** The next full hour at least an hour away: a time worth offering, not one that has nearly gone. */
export function firstTime(now = Date.now()) {
  const d = new Date(now + 3600000);
  if (d.getMinutes() || d.getSeconds() || d.getMilliseconds()) d.setHours(d.getHours() + 1, 0, 0, 0);
  return toLocalInput(d);
}

/** "Sat, Jan 9 at 6:00 PM". */
export function whenText(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} at ${d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
}
