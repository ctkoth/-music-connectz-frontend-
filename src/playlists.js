// The words and small rules of PlaylistZ, tested under plain node. What anybody may do is the server's (playlistz.py).

export const TABS = [["mine", "Mine"], ["saved", "Kept"], ["find", "Find"], ["appearances", "My work in other sets"]];
export const SORTS = [["new", "Newest"], ["rated", "Top rated"], ["kept", "Most kept"]];

export const VISIBILITIES = [
  ["public", "Public: anyone with the link"],
  ["restricted", "Members only"],
  ["private", "Just me and people I invite"],
];

export const PROVIDER_LABEL = {
  spotify: "Spotify", youtube: "YouTube", apple: "Apple Music", soundcloud: "SoundCloud", bandcamp: "Bandcamp", tidal: "TIDAL",
  deezer: "Deezer", audiomack: "Audiomack", amazon: "Amazon Music", pandora: "Pandora", audius: "Audius", mixcloud: "Mixcloud",
  bandlab: "BandLab", distrokid: "DistroKid", tiktok: "TikTok", instagram: "Instagram",
};

const plural = (n, one) => `${n.toLocaleString("en-US")} ${one}${n === 1 ? "" : "s"}`;
export const tracksLine = (n) => plural(n || 0, "track");
export const keptLine = (n) => (n > 0 ? `kept by ${plural(n, "member")}` : "");

/** ?pl=12 → 12. */
export function openFrom(search) {
  const v = new URLSearchParams(search || "").get("pl") || "";
  return /^\d{1,11}$/.test(v) ? Number(v) : null;
}

/** Lines pasted in → links to add. "My song | https://…" keeps the name; anything that isn't a link is handed back. */
export function linksFrom(text) {
  const links = [], bad = [], seen = new Set();
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/https?:\/\/\S+/i);
    if (!m) { bad.push(line); continue; }
    const url = m[0];
    if (seen.has(url)) continue;
    seen.add(url);
    const title = line.slice(0, m.index).replace(/[\s|:–—-]+$/, "").trim();
    links.push(title ? { url, title } : { url });
  }
  return { links, bad };
}

/** What a paste did, in one line. */
export function addedLine({ added, twice, refused }) {
  const out = [];
  if (added) out.push(`${plural(added, "track")} added.`);
  if (twice) out.push(`${twice} already in here, left as ${twice === 1 ? "it was" : "they were"}.`);
  if (refused.length) out.push(`${refused.length} didn't go in: ${refused[0]}`);
  return out.join(" ") || "Nothing was added.";
}

/** Whether a post has anything to hear, from the feed's own card. */
export const canHear = (p) => !!(p?.media?.audio || p?.media?.video || (p?.embeds || []).length
  || (p?.items || []).some((i) => i.type === "audio" || i.type === "video"));

/** Why a post can't be added by this member, or "". The server decides; this says it before the press. */
export const cantAdd = (p) => (p.mine || p.allow_in_playlists !== false ? "" : "Its author keeps it out of other people's playlists");

/** How many rows the player steps over, said beside Play. */
export function silentLine(items) {
  const n = (items || []).filter((i) => !(i.play || []).length).length;
  return n ? `${n === 1 ? "1 track opens" : `${n} tracks open`} on ${n === 1 ? "its" : "their"} own site and ${n === 1 ? "is" : "are"} skipped here.` : "";
}
