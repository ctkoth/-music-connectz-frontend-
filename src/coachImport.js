// "Import one of my posts" in a coach. Pure, so it runs under plain node.
//
// Every post already carries `destinations` — one door per coach, built by the server (`crosspost.py`), saying
// whether the post can be coached there, why not, and what to carry over. This only reads that list; it never
// decides whether a post is usable, because the server owns that (ownership, size cap, a recording still in
// storage). A SoundCloud import is a player with no file, so its door is "open", not "coach", and the row says so.

/** The door for this coach on a post, or undefined. */
export const doorFor = (post, appKey) => (post?.destinations || []).find((d) => d && d.app === appKey);

/** Rows for the picker: `ready` can be sent, `soundcloud` needs the member's own copy, `blocked` carries the reason. */
export function importRows(posts, appKey, query = "") {
  const q = String(query || "").trim().toLowerCase();
  const out = [];
  for (const post of Array.isArray(posts) ? posts : []) {
    const door = doorFor(post, appKey);
    if (!door) continue;
    if (q && ![post.title, post.genre].some((v) => String(v || "").toLowerCase().includes(q))) continue;
    let state = "blocked";
    let why = (door.needs && door.needs[0]) || "";
    if (door.action === "coach" && door.available) state = "ready";
    else if (door.action === "open" && door.own_copy) {
      state = "soundcloud";
      why = "A SoundCloud post is a player, not a file. Attach your own copy of the track instead.";
    }
    out.push({ post, door, state, why });
  }
  // Ready first, then the ones with a reason; stable inside each group.
  const rank = { ready: 0, soundcloud: 1, blocked: 2 };
  return out.map((r, i) => ({ r, i })).sort((a, b) => rank[a.r.state] - rank[b.r.state] || a.i - b.i).map((x) => x.r);
}

/** The same payload PostZ's "Coach it" door hands over (`PostDoors.openIn`), so the coach treats both alike. */
export const handoffOf = (door) => ({
  kind: "post", action: door.action, coach_kind: door.coach_kind || "", radar: !!door.radar,
  take_bytes: door.take_bytes || 0, max_bytes: door.max_bytes || 0,
  ...(door.carry || {}),
});
