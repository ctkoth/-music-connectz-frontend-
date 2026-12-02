// The hashtag choice a writer screen sends and shows: how many, and for which platform the post is going.
// The platforms and their numbers are the server's (`hashtag_platforms` on the writer's GET and on a coach's
// progress), so this file only works out what to say about them. Plain functions, so they test under node.

/** What goes on the wire. A blank count and no platform send nothing, so the writer's own default applies. */
export function hashtagBody(value, platform = "") {
  const body = {};
  if (value !== "" && value != null) body.hashtags = value;
  if (platform) body.hashtag_platform = platform;
  return body;
}

/** The server's entry for a platform key, or null when there is none (or no list was sent). */
export function platformFor(key, platforms) {
  if (!key || !Array.isArray(platforms)) return null;
  return platforms.find((p) => p && p.key === key) || null;
}

/** The most the count box takes: the platform's own limit when it has one, and never above the surface's ceiling. */
export function countMax(platform, ceiling) {
  const limit = platform?.limit;
  return typeof limit === "number" && limit > 0 ? Math.min(limit, ceiling) : ceiling;
}

/** What a blank count means, said beside the box before anything is written. */
export function countHint(value, platform) {
  if (value === 0) return "none";
  if (value !== "" && value != null) return "most relevant first";
  if (platform && typeof platform.default === "number") return `${platform.default} for ${platform.label}`;
  return "writer's choice";
}

/** The server's note on a written piece's hashtags (the limit a platform held the count to), or "" when there is none. */
export function hashtagNote(h) {
  return typeof h?.note === "string" ? h.note : "";
}
